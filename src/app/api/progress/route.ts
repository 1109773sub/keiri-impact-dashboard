import { NextRequest, NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { getPool, getSchemaName } from "@/lib/db";
import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";
import { writeAccessLog } from "@/lib/dynamodb";

// 進捗管理テーブル: request_progress（request_progress_accounting は使わない）
const PROGRESS_TABLE = "request_progress";
const INTAKE_TABLE = "request_intake_accounting";
const LAMBDA_ARN =
  process.env.KEIRI_LAMBDA_ARN ??
  "arn:aws:lambda:ap-northeast-1:669894032956:function:keiri_dashboard_data";

// フォームフィールド名 → request_progress カラム名 のマッピング
// request_progress はフォームと同じ列名を使うため、ほとんど 1:1 対応
const STRING_FIELD_MAP: Record<string, string> = {
  担当者: "担当者",
  進捗状況: "進捗状況",
  優先順位: "優先順位",
  開始日: "開始日",
  見込み所要時間: "見込み所要時間",
  方針: "方針",
  機能分類: "機能分類",
  リソース: "リソース",
  メモ: "メモ",
};

const DATE_FIELD_MAP: Record<string, string> = {
  完了日: "完了日",
};

const NUMERIC_FIELD_MAP: Record<string, string> = {
  after_hours: "改善後時間",
  monthly_count: "月間回数",
};

function buildPayload(bodyObj: Record<string, unknown>) {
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

  return { updateColumns, updateValues };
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
    // Lambda は { statusCode, body, headers } 形式で返すので body を展開して解析
    const outer = JSON.parse(responsePayload) as { statusCode?: number; body?: string; ok?: boolean; error?: string };
    const parsed = outer.body ? (JSON.parse(outer.body) as { ok?: boolean; error?: string }) : outer;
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

  const { updateColumns, updateValues } = buildPayload(bodyObj);
  const schema = getSchemaName();

  let conn;
  try {
    conn = await pool.getConnection();
  } catch (err) {
    const message = err instanceof Error ? err.message : "DB接続に失敗しました";
    return NextResponse.json({ error: message }, { status: 503 });
  }

  try {
    // request_progress.ID は longtext なので CAST して比較
    const [existing] = await conn.query<RowDataPacket[]>(
      `SELECT 1 FROM \`${schema}\`.\`${PROGRESS_TABLE}\` WHERE CAST(\`ID\` AS UNSIGNED) = ? LIMIT 1`,
      [id],
    );

    if (existing.length > 0) {
      // UPDATE
      if (updateColumns.length === 0) {
        return NextResponse.json({ ok: true });
      }
      const setClauses = updateColumns.map((col) => `\`${col}\` = ?`).join(", ");
      await conn.query(
        `UPDATE \`${schema}\`.\`${PROGRESS_TABLE}\` SET ${setClauses} WHERE CAST(\`ID\` AS UNSIGNED) = ?`,
        [...updateValues, id],
      );
    } else {
      // INSERT: request_intake_accounting から ID, 日付, 送信者 をコピー
      const [intakeRows] = await conn.query<RowDataPacket[]>(
        `SELECT \`ID\`, \`日付\`, \`送信者\` FROM \`${schema}\`.\`${INTAKE_TABLE}\` WHERE \`ID\` = ? LIMIT 1`,
        [id],
      );
      if (intakeRows.length === 0) {
        return NextResponse.json({ error: "指定されたIDの依頼が存在しません" }, { status: 404 });
      }

      const intake = intakeRows[0];
      const insertColumns = ["ID", "日付", "送信者", ...updateColumns];
      const insertValues = [String(intake["ID"]), intake["日付"], intake["送信者"], ...updateValues];

      const columnList = insertColumns.map((col) => `\`${col}\``).join(", ");
      const placeholders = insertColumns.map(() => "?").join(", ");

      await conn.query(
        `INSERT INTO \`${schema}\`.\`${PROGRESS_TABLE}\` (${columnList}) VALUES (${placeholders})`,
        insertValues,
      );
    }

    // ログ記録（失敗しても無視）
    writeAccessLog({ event_type: "progress_update", detail: { id } }).catch(() => {});

    return NextResponse.json({ ok: true });
  } finally {
    conn.release();
  }
}
