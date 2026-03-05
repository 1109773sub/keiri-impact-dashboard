import { NextRequest, NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { getPool, getSchemaName } from "@/lib/db";
import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";

const PROGRESS_TABLE = "request_progress_accounting";
const INTAKE_TABLE = "request_intake_accounting";
const LAMBDA_ARN =
  process.env.KEIRI_LAMBDA_ARN ??
  "arn:aws:lambda:ap-northeast-1:669894032956:function:keiri_dashboard_data";

// フォームフィールド名 → DBカラム名 のマッピング（文字列フィールド）
const STRING_FIELD_MAP: Record<string, string> = {
  担当者: "対応者",
  進捗状況: "対応状況",
  優先順位: "優先度",
  開始日: "対応開始日",
  見込み所要時間: "見込み所要時間",
  方針: "方針",
  機能分類: "機能分類",
  リソース: "リソース",
  メモ: "メモ",
};

// DATE型フィールド（空文字はnullに変換）
const DATE_FIELD_MAP: Record<string, string> = {
  完了日: "完了日",
};

// 数値フィールド（parseFloat、NaN はnull）
const NUMERIC_FIELD_MAP: Record<string, string> = {
  before_hours: "before_hours",
  after_hours: "after_hours",
  monthly_count: "monthly_count",
};

function buildPayload(bodyObj: Record<string, unknown>, id: number) {
  const updateColumns: string[] = [];
  const updateValues: unknown[] = [];

  for (const [formField, dbColumn] of Object.entries(STRING_FIELD_MAP)) {
    if (formField in bodyObj) {
      const value = bodyObj[formField];
      updateColumns.push(dbColumn);
      updateValues.push(value === null || value === "" ? null : String(value));
    }
  }
  for (const [formField, dbColumn] of Object.entries(DATE_FIELD_MAP)) {
    if (formField in bodyObj) {
      const value = bodyObj[formField];
      updateColumns.push(dbColumn);
      updateValues.push(value === null || value === "" ? null : String(value));
    }
  }
  for (const [formField, dbColumn] of Object.entries(NUMERIC_FIELD_MAP)) {
    if (formField in bodyObj) {
      const value = bodyObj[formField];
      if (value === null || value === "" || value === undefined) {
        updateColumns.push(dbColumn);
        updateValues.push(null);
      } else {
        const num = parseFloat(String(value));
        updateColumns.push(dbColumn);
        updateValues.push(isNaN(num) ? null : num);
      }
    }
  }

  return { id, updateColumns, updateValues };
}

/** Amplify SSR Lambda 環境かどうかを判定 */
function isAmplifyEnv(): boolean {
  return !!process.env.AWS_LAMBDA_FUNCTION_NAME;
}

/** keiri_dashboard_data Lambda 経由で書き込み */
async function writeViaLambda(bodyObj: Record<string, unknown>): Promise<NextResponse> {
  const client = new LambdaClient({ region: "ap-northeast-1" });
  const payload = JSON.stringify({ operation: "write", payload: bodyObj });
  const command = new InvokeCommand({
    FunctionName: LAMBDA_ARN,
    InvocationType: "RequestResponse",
    Payload: Buffer.from(payload),
  });
  try {
    const result = await client.send(command);
    const responsePayload = result.Payload ? Buffer.from(result.Payload).toString("utf-8") : "{}";
    const parsed = JSON.parse(responsePayload) as { ok?: boolean; error?: string };
    if (parsed.error) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lambda呼び出しに失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "リクエストボディが不正です" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "リクエストボディが不正です" }, { status: 400 });
  }

  const bodyObj = body as Record<string, unknown>;
  const id = bodyObj.id;
  if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "id が不正です" }, { status: 400 });
  }

  // Amplify 環境では VPC MySQL に直接アクセスできないため Lambda 経由で書き込み
  if (isAmplifyEnv()) {
    return writeViaLambda(bodyObj);
  }

  // ローカル開発環境: 直接 MySQL に書き込み
  const pool = await getPool();
  if (!pool) {
    return NextResponse.json({ error: "DB接続がありません" }, { status: 503 });
  }

  const { updateColumns, updateValues } = buildPayload(bodyObj, id as number);
  const schema = getSchemaName();

  let conn;
  try {
    conn = await pool.getConnection();
  } catch (err) {
    const message = err instanceof Error ? err.message : "DB接続に失敗しました";
    return NextResponse.json({ error: message }, { status: 503 });
  }

  try {
    // 既存行の確認（IDはbigint PK、直接比較）
    const [existing] = await conn.query<RowDataPacket[]>(
      `SELECT 1 FROM \`${schema}\`.\`${PROGRESS_TABLE}\` WHERE \`ID\` = ? LIMIT 1`,
      [id],
    );

    if (existing.length > 0) {
      // UPDATE
      if (updateColumns.length === 0) {
        return NextResponse.json({ ok: true });
      }
      const setClauses = updateColumns.map((col) => `\`${col}\` = ?`).join(", ");
      await conn.query(
        `UPDATE \`${schema}\`.\`${PROGRESS_TABLE}\` SET ${setClauses} WHERE \`ID\` = ?`,
        [...updateValues, id],
      );
    } else {
      // INSERT: request_intake_accounting から NOT NULL フィールド（ID, 日付, 送信者）をコピー
      const [intakeRows] = await conn.query<RowDataPacket[]>(
        `SELECT \`ID\`, \`日付\`, \`送信者\` FROM \`${schema}\`.\`${INTAKE_TABLE}\` WHERE \`ID\` = ? LIMIT 1`,
        [id],
      );
      if (intakeRows.length === 0) {
        return NextResponse.json({ error: "指定されたIDの依頼が存在しません" }, { status: 404 });
      }

      const intake = intakeRows[0];
      const insertColumns = ["ID", "日付", "送信者", ...updateColumns];
      const insertValues = [intake["ID"], intake["日付"], intake["送信者"], ...updateValues];

      const columnList = insertColumns.map((col) => `\`${col}\``).join(", ");
      const placeholders = insertColumns.map(() => "?").join(", ");

      await conn.query(
        `INSERT INTO \`${schema}\`.\`${PROGRESS_TABLE}\` (${columnList}) VALUES (${placeholders})`,
        insertValues,
      );
    }

    return NextResponse.json({ ok: true });
  } finally {
    conn.release();
  }
}
