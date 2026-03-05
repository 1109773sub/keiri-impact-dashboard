import { NextRequest, NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { getPool, getSchemaName } from "@/lib/db";

const PROGRESS_TABLE = "request_progress";
const INTAKE_TABLE = "request_intake_accounting";

// 更新を許可するフィールドのホワイトリスト
const ALLOWED_FIELDS = [
  "担当者",
  "進捗状況",
  "優先順位",
  "開始日",
  "完了日",
  "見込み所要時間",
  "方針",
  "機能分類",
  "リソース",
  "メモ",
] as const;

type AllowedField = (typeof ALLOWED_FIELDS)[number];

export async function POST(request: NextRequest) {
  const pool = await getPool();
  if (!pool) {
    return NextResponse.json({ error: "DB接続がありません" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "リクエストボディが不正です" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "リクエストボディが不正です" }, { status: 400 });
  }

  const id = (body as Record<string, unknown>).id;
  if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "id が不正です" }, { status: 400 });
  }

  // 許可フィールドのみ抽出
  const updates: Partial<Record<AllowedField, string | null>> = {};
  for (const field of ALLOWED_FIELDS) {
    const value = (body as Record<string, unknown>)[field];
    if (value !== undefined) {
      updates[field] = value === null || value === "" ? null : String(value);
    }
  }

  const schema = getSchemaName();
  const conn = await pool.getConnection();

  try {
    // 既存行の確認
    const [existing] = await conn.query<RowDataPacket[]>(
      `SELECT 1 FROM \`${schema}\`.\`${PROGRESS_TABLE}\` WHERE CAST(\`ID\` AS UNSIGNED) = ? LIMIT 1`,
      [id],
    );

    if (existing.length > 0) {
      // UPDATE: 進捗フィールドのみ更新
      if (Object.keys(updates).length === 0) {
        return NextResponse.json({ ok: true });
      }
      const setClauses = (Object.keys(updates) as AllowedField[])
        .map((f) => `\`${f}\` = ?`)
        .join(", ");
      const values = [...Object.values(updates), id];
      await conn.query(
        `UPDATE \`${schema}\`.\`${PROGRESS_TABLE}\` SET ${setClauses} WHERE CAST(\`ID\` AS UNSIGNED) = ?`,
        values,
      );
    } else {
      // INSERT: intake から基本情報をコピーして進捗フィールドも挿入
      const [intakeRows] = await conn.query<RowDataPacket[]>(
        `SELECT \`ID\`, \`日付\`, \`送信者\`, \`作業概要\`, \`内容\`,
                \`使用ツール１\`, \`使用ツール２\`, \`使用ツール３\`,
                \`作業頻度１\`, \`作業頻度２\`, \`所要時間\`, \`備考\`
         FROM \`${schema}\`.\`${INTAKE_TABLE}\` WHERE \`ID\` = ? LIMIT 1`,
        [id],
      );
      if (intakeRows.length === 0) {
        return NextResponse.json({ error: "指定されたIDの依頼が存在しません" }, { status: 404 });
      }

      const intake = intakeRows[0];
      const intakeFieldNames = [
        "ID", "日付", "送信者", "作業概要", "内容",
        "使用ツール１", "使用ツール２", "使用ツール３",
        "作業頻度１", "作業頻度２", "所要時間", "備考",
      ];
      const intakeValues = intakeFieldNames.map((f) => {
        const v = intake[f];
        return v === undefined ? null : String(v ?? "");
      });

      const progressFieldNames = Object.keys(updates) as AllowedField[];
      const progressValues = progressFieldNames.map((f) => updates[f] ?? null);

      const allFields = [...intakeFieldNames, ...progressFieldNames];
      const allValues = [...intakeValues, ...progressValues];
      const columnList = allFields.map((f) => `\`${f}\``).join(", ");
      const placeholders = allFields.map(() => "?").join(", ");

      await conn.query(
        `INSERT INTO \`${schema}\`.\`${PROGRESS_TABLE}\` (${columnList}) VALUES (${placeholders})`,
        allValues,
      );
    }

    return NextResponse.json({ ok: true });
  } finally {
    conn.release();
  }
}
