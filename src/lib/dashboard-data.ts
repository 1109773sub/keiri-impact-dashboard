import type { Pool, RowDataPacket } from "mysql2/promise";
import { getDbConfigSource, getFetchLimit, getImpactTableName, getPool, getSchemaName } from "@/lib/db";
import { getSampleDashboardData } from "@/lib/sample-data";
import type { DashboardData, RequestItem, RequestStatus } from "@/types/dashboard";

const INTAKE_TABLE = "request_intake_accounting";
// 進捗管理テーブル: request_progress（request_progress_accounting は使わない）
const PROGRESS_TABLE = "request_progress";

type DataRow = RowDataPacket & Record<string, unknown>;

type ImpactData = {
  beforeHours: number | null;
  afterHours: number | null;
  monthlyCount: number | null;
  updatedBy: string | null;
};

const AI_TOOL_KEYWORDS = ["chatgpt", "claude", "gpt", "copilot", "gemini", "bard", "perplexity"];

function isAiTool(tool: string): boolean {
  const lower = tool.toLowerCase();
  return AI_TOOL_KEYWORDS.some((kw) => lower.includes(kw)) || /\bai\b/.test(lower);
}

function quoteIdentifier(identifier: string): string {
  return `\`${identifier.replace(/`/g, "``")}\``;
}

function toHalfWidth(value: string): string {
  return value.replace(/[０-９．]/g, (char) => {
    if (char === "．") {
      return ".";
    }
    return String.fromCharCode(char.charCodeAt(0) - 0xfee0);
  });
}

function textValue(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function numberValue(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function round2(value: number): number {
  return Number(value.toFixed(2));
}

function normalizeDate(value: string | null): string {
  if (!value) {
    return "";
  }
  const compact = value.replace(/\D/g, "");
  if (/^\d{8}$/.test(compact)) {
    return `${compact.slice(0, 4)}-${compact.slice(4, 6)}-${compact.slice(6, 8)}`;
  }
  // ISO datetime → date only
  if (value.includes(" ") || value.includes("T")) {
    return value.slice(0, 10);
  }
  return value;
}

function parseHours(text: string | null): number | null {
  if (!text) {
    return null;
  }
  const normalized = toHalfWidth(text)
    .replace(/[時間]/g, "")
    .replace(/[〜～−ー]/g, "~")
    .replace(/\s+/g, "");
  const matches = normalized.match(/\d+(?:\.\d+)?/g);

  if (!matches || matches.length === 0) {
    return null;
  }

  const numbers = matches
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value));

  if (numbers.length === 0) {
    return null;
  }

  if (numbers.length === 1) {
    return round2(numbers[0]);
  }

  return round2((numbers[0] + numbers[1]) / 2);
}

function parseMonthlyCountToken(text: string | null): number | null {
  if (!text) {
    return null;
  }
  const normalized = toHalfWidth(text).replace(/\s+/g, "");
  const countMatch = normalized.match(/(\d+(?:\.\d+)?)回(?:以上)?/);

  if (countMatch) {
    return round2(Number(countMatch[1]));
  }

  if (normalized.includes("毎日") || normalized.includes("日次") || normalized.includes("平日")) {
    return 22;
  }
  if (normalized.includes("毎週") || normalized.includes("週次")) {
    return 4.3;
  }
  if (normalized.includes("隔週")) {
    return 2.1;
  }
  if (normalized.includes("毎月") || normalized.includes("月次")) {
    return 1;
  }
  if (normalized.includes("四半期")) {
    return round2(1 / 3);
  }
  if (normalized.includes("半期")) {
    return round2(1 / 6);
  }
  if (normalized.includes("年") || normalized.includes("年次")) {
    return round2(1 / 12);
  }
  if (normalized.includes("随時") || normalized.includes("都度") || normalized.includes("不定期")) {
    return 2;
  }

  return null;
}

function estimateMonthlyCount(freq1: string | null, freq2: string | null): number {
  const second = parseMonthlyCountToken(freq2);
  if (second !== null) {
    return second;
  }
  const first = parseMonthlyCountToken(freq1);
  if (first !== null) {
    return first;
  }
  return 1;
}

// Excel シリアル値（数値のみの文字列）を有効な日付かどうか判定
function isValidDateString(value: string | null): boolean {
  if (!value) return false;
  // "完了" など非日付テキストを除外
  if (/[^\d\s\-\/\.:TZ]/.test(value)) return false;
  // 純粋な数値 = Excelシリアル → 有効な開始日として扱う
  if (/^\d+$/.test(value.trim())) return true;
  // ISO datetime or date string
  const d = new Date(value);
  return !isNaN(d.getTime());
}

// 進捗状況・完了日・開始日からステータスを判定
function normalizeStatus(
  progress: string | null,
  completedDate: string | null,
  startDate: string | null,
): RequestStatus {
  // 完了: 進捗状況に"完了"を含む OR 完了日が"完了"テキスト OR 完了日が有効な日付
  if (
    (progress && progress.includes("完了")) ||
    (completedDate && completedDate.includes("完了")) ||
    isValidDateString(completedDate)
  ) {
    return "完了";
  }

  // 対応中: 進捗状況が"対応中"または"進行"を含む
  if (progress && (progress === "対応中" || progress.includes("進行"))) {
    return "対応中";
  }

  // 対応中: 開始日が有効な値として設定されている
  if (isValidDateString(startDate)) {
    return "対応中";
  }

  // 保留
  if (progress === "保留") {
    return "保留";
  }

  return "未対応";
}

function normalizeProgressRate(status: RequestStatus): number {
  if (status === "完了") return 100;
  if (status === "対応中") {
    // 完了日（予定）が設定されていれば進行中として50%
    return 50;
  }
  return 0;
}

// 担当者フィールドのサニタイズ（"完了"などの入力ミスを除外）
function sanitizeAssignee(value: string | null): string | null {
  if (!value) return null;
  // 明らかに担当者名でない値を除外
  const nonNameValues = new Set(["完了", "対応中", "未対応", "保留", "-", "0"]);
  return nonNameValues.has(value.trim()) ? null : value.trim();
}

function compactTools(values: Array<string | null>): string[] {
  const seen = new Set<string>();
  for (const value of values) {
    if (value && value !== "0") {
      seen.add(value);
    }
  }
  return [...seen];
}

function normalizeWeightScore(monthlyWorkHours: number | null, maxMonthlyWorkHours: number): number | null {
  if (monthlyWorkHours === null || maxMonthlyWorkHours <= 0) {
    return null;
  }
  return round2(Math.min((monthlyWorkHours / maxMonthlyWorkHours) * 100, 100));
}

async function tableExists(pool: Pool, schema: string, table: string): Promise<boolean> {
  const [rows] = await pool.query<DataRow[]>(
    `SELECT COUNT(*) AS table_count FROM information_schema.tables WHERE table_schema = ? AND table_name = ?`,
    [schema, table],
  );
  return Number(rows[0]?.table_count ?? 0) > 0;
}

async function listColumns(pool: Pool, schema: string, table: string): Promise<Set<string>> {
  const [rows] = await pool.query<DataRow[]>(
    `SELECT COLUMN_NAME AS column_name FROM information_schema.columns WHERE table_schema = ? AND table_name = ?`,
    [schema, table],
  );
  return new Set(rows.map((row) => String(row.column_name)));
}

function pickColumn(columns: Set<string>, candidates: string[]): string | null {
  return candidates.find((candidate) => columns.has(candidate)) ?? null;
}

async function fetchProgressRows(pool: Pool, schema: string): Promise<DataRow[]> {
  const limit = getFetchLimit();
  const sq = quoteIdentifier(schema);
  const query = `
    SELECT
      i.\`ID\`,
      i.\`日付\`,
      i.\`送信者\`,
      i.\`作業概要\`,
      i.\`内容\`,
      i.\`使用ツール１\`,
      i.\`使用ツール２\`,
      i.\`使用ツール３\`,
      i.\`作業頻度１\`,
      i.\`作業頻度２\`,
      i.\`所要時間\`,
      i.\`備考\`,
      p.\`担当者\`,
      p.\`進捗状況\`,
      p.\`優先順位\`,
      p.\`開始日\`,
      p.\`完了日\`,
      p.\`見込み所要時間\`,
      p.\`方針\`,
      p.\`機能分類\`,
      p.\`メモ\`,
      p.\`リソース\`,
      p.\`改善後時間\`,
      p.\`月間回数\`
    FROM ${sq}.${quoteIdentifier(INTAKE_TABLE)} i
    LEFT JOIN ${sq}.${quoteIdentifier(PROGRESS_TABLE)} p
      ON CAST(p.\`ID\` AS UNSIGNED) = i.\`ID\`
    ORDER BY i.\`ID\` DESC
    LIMIT ?
  `;
  const [rows] = await pool.query<DataRow[]>(query, [limit]);
  return rows;
}

async function fetchImpactMap(pool: Pool, schema: string): Promise<Map<number, ImpactData>> {
  const map = new Map<number, ImpactData>();
  const table = getImpactTableName();

  if (!(await tableExists(pool, schema, table))) {
    return map;
  }

  const columns = await listColumns(pool, schema, table);
  const idColumn = pickColumn(columns, ["request_id", "intake_id", "ID"]);

  if (!idColumn) {
    return map;
  }

  const beforeColumn = pickColumn(columns, ["before_hours", "改善前時間", "before_hour"]);
  const afterColumn = pickColumn(columns, ["after_hours", "改善後時間", "改善後所要時間"]);
  const monthlyColumn = pickColumn(columns, ["monthly_count", "月間回数", "frequency_per_month"]);
  const updatedByColumn = pickColumn(columns, ["updated_by", "改善実施者", "改善担当者", "担当者"]);

  const selectParts = [`${quoteIdentifier(idColumn)} AS intake_id`];
  selectParts.push(beforeColumn ? `${quoteIdentifier(beforeColumn)} AS before_hours` : "NULL AS before_hours");
  selectParts.push(afterColumn ? `${quoteIdentifier(afterColumn)} AS after_hours` : "NULL AS after_hours");
  selectParts.push(monthlyColumn ? `${quoteIdentifier(monthlyColumn)} AS monthly_count` : "NULL AS monthly_count");
  selectParts.push(updatedByColumn ? `${quoteIdentifier(updatedByColumn)} AS updated_by` : "NULL AS updated_by");

  const impactQuery = `SELECT ${selectParts.join(", ")} FROM ${quoteIdentifier(schema)}.${quoteIdentifier(table)}`;
  const [rows] = await pool.query<DataRow[]>(impactQuery);

  for (const row of rows) {
    const id = numberValue(row.intake_id);
    if (id === null) {
      continue;
    }
    map.set(id, {
      beforeHours: numberValue(row.before_hours),
      afterHours: numberValue(row.after_hours),
      monthlyCount: numberValue(row.monthly_count),
      updatedBy: textValue(row.updated_by),
    });
  }

  return map;
}

function buildRequestItem(row: DataRow, impact?: ImpactData): RequestItem | null {
  const id = numberValue(row.ID);
  if (id === null) {
    return null;
  }

  const freq1 = textValue(row["作業頻度１"]);
  const freq2 = textValue(row["作業頻度２"]);
  const estimatedMonthlyCount = estimateMonthlyCount(freq1, freq2);

  // 改善前時間は request_intake_accounting.所要時間 から直接パース
  const beforeHoursPerRun = parseHours(textValue(row["所要時間"]));
  // 改善後時間・月間回数は request_progress から取得
  const progressAfterHours = numberValue(row["改善後時間"]);
  const progressMonthlyCount = numberValue(row["月間回数"]);
  const afterHoursPerRun = progressAfterHours ?? impact?.afterHours ?? null;
  const monthlyCount =
    (progressMonthlyCount !== null && progressMonthlyCount > 0)
      ? progressMonthlyCount
      : (impact?.monthlyCount && impact.monthlyCount > 0 ? impact.monthlyCount : estimatedMonthlyCount);
  const monthlyWorkHours = beforeHoursPerRun !== null ? round2(Math.max(beforeHoursPerRun * monthlyCount, 0)) : null;
  const monthlyAfterHours = afterHoursPerRun !== null ? round2(Math.max(afterHoursPerRun * monthlyCount, 0)) : null;
  const monthlySavedHours =
    beforeHoursPerRun !== null && afterHoursPerRun !== null
      ? round2(Math.max((beforeHoursPerRun - afterHoursPerRun) * monthlyCount, 0))
      : null;

  const progressText = textValue(row["進捗状況"]);
  const completedDate = textValue(row["完了日"]);
  const startDate = textValue(row["開始日"]);
  const rawStartDate = startDate;
  const rawCompletionDate = completedDate;
  const status = normalizeStatus(progressText, completedDate, startDate);
  const progressRate = normalizeProgressRate(status);

  const rawAssignee = sanitizeAssignee(textValue(row["担当者"]));
  const improvementOwner = impact?.updatedBy ?? (status === "完了" ? rawAssignee : null);

  return {
    id,
    date: normalizeDate(textValue(row["日付"])),
    requester: textValue(row["送信者"]) ?? "不明",
    summary: textValue(row["作業概要"]) ?? "(概要未入力)",
    detail: textValue(row["内容"]) ?? "",
    tools: compactTools([
      textValue(row["使用ツール１"]),
      textValue(row["使用ツール２"]),
      textValue(row["使用ツール３"]),
    ]),
    beforeHoursPerRun,
    afterHoursPerRun,
    monthlyCount,
    monthlyWorkHours,
    monthlyAfterHours,
    taskWeightScore: null,
    monthlySavedHours,
    status,
    progressRate,
    priority: textValue(row["優先順位"]),
    assignee: rawAssignee,
    improvementOwner,
    policy: textValue(row["方針"]),
    functionCategory: textValue(row["機能分類"]),
    estimatedHours: textValue(row["見込み所要時間"]),
    memo: textValue(row["メモ"]),
    remarks: textValue(row["備考"]),
    progressNote: textValue(row["進捗状況"]),
    startDate: rawStartDate,
    completionDate: rawCompletionDate,
    resources: textValue(row["リソース"]),
    rawAfterHours: progressAfterHours,
    rawMonthlyCount: progressMonthlyCount,
  };
}

function buildDashboardData(requests: RequestItem[], sourceMessage: string): DashboardData {
  const maxMonthlyWorkHours = requests.reduce(
    (max, request) => Math.max(max, request.monthlyWorkHours ?? 0),
    0,
  );
  const weightedRequests = requests.map((request) => ({
    ...request,
    taskWeightScore: normalizeWeightScore(request.monthlyWorkHours, maxMonthlyWorkHours),
  }));

  const totalRequests = weightedRequests.length;
  const completedRequests = weightedRequests.filter((request) => request.status === "完了").length;
  const inProgressRequests = weightedRequests.filter((request) => request.status === "対応中").length;
  const measuredRequests = weightedRequests.filter((request) => request.monthlySavedHours !== null).length;
  const aiUtilizationRequests = weightedRequests.filter((request) => request.tools.some(isAiTool)).length;
  const totalMonthlySavedHours = round2(
    weightedRequests.reduce((acc, request) => acc + (request.monthlySavedHours ?? 0), 0),
  );
  const totalMonthlyWorkHours = round2(
    weightedRequests.reduce((acc, request) => acc + (request.monthlyWorkHours ?? 0), 0),
  );

  const requesterMap = new Map<string, { count: number; saved: number }>();
  // 改善実施者は完了タスクのみ集計。subValue = 完了タスクの改善前工数/月 合計
  const assigneeMap = new Map<string, { count: number; workHours: number }>();

  for (const request of weightedRequests) {
    const requesterStat = requesterMap.get(request.requester) ?? { count: 0, saved: 0 };
    requesterStat.count += 1;
    requesterStat.saved += request.monthlySavedHours ?? 0;
    requesterMap.set(request.requester, requesterStat);

    // 完了タスクのみ改善実施者として集計
    if (request.status === "完了") {
      const assigneeLabel = request.assignee ?? "未割当";
      const assigneeStat = assigneeMap.get(assigneeLabel) ?? { count: 0, workHours: 0 };
      assigneeStat.count += 1;
      assigneeStat.workHours += request.monthlyWorkHours ?? 0;
      assigneeMap.set(assigneeLabel, assigneeStat);
    }
  }

  const taskWeightValues = weightedRequests
    .map((request) => request.taskWeightScore)
    .filter((score): score is number => score !== null);
  const averageTaskWeightScore =
    taskWeightValues.length === 0
      ? 0
      : round2(taskWeightValues.reduce((acc, score) => acc + score, 0) / taskWeightValues.length);
  const highLoadRequests = weightedRequests.filter((request) => (request.taskWeightScore ?? 0) >= 70).length;

  return {
    source: "database",
    sourceMessage,
    generatedAt: new Date().toISOString(),
    summary: {
      totalRequests,
      completedRequests,
      inProgressRequests,
      measuredRequests,
      highLoadRequests,
      aiUtilizationRequests,
      totalMonthlySavedHours,
      totalMonthlyWorkHours,
      averageMonthlySavedHours:
        measuredRequests === 0 ? 0 : round2(totalMonthlySavedHours / measuredRequests),
      averageTaskWeightScore,
    },
    requesterRanking: [...requesterMap.entries()]
      .map(([label, stat]) => ({
        label,
        value: stat.count,
        subValue: round2(stat.saved),
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10),
    improverRanking: [...assigneeMap.entries()]
      .filter(([label]) => label !== "未割当")
      .map(([label, stat]) => ({
        label,
        value: stat.count,
        subValue: round2(stat.workHours),
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10),
    toolRanking: [],
    recentRequests: weightedRequests,
  };
}

async function getDashboardDataViaLambda(): Promise<DashboardData | null> {
  // Amplify SSRランタイムでは環境変数が届かないためARNを既定値として持つ。
  // ただしローカル開発では直接DB接続を優先し、Lambda呼び出しは行わない。
  const explicitFunctionName =
    process.env.KEIRI_DATA_LAMBDA_ARN ||
    process.env.KEIRI_DATA_LAMBDA_NAME;
  const isLambdaRuntime = Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT);
  const functionName =
    explicitFunctionName ||
    (isLambdaRuntime
      ? "arn:aws:lambda:ap-northeast-1:669894032956:function:keiri_dashboard_data"
      : "");
  if (!functionName) return null;

  try {
    const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "ap-northeast-1";
    const dynamicImport = new Function("m", "return import(m)") as (m: string) => Promise<unknown>;
    const lambdaMod = (await dynamicImport("@aws-sdk/client-lambda")) as {
      LambdaClient: new (cfg: { region: string }) => { send: (cmd: unknown) => Promise<{ Payload?: Uint8Array; FunctionError?: string }> };
      InvokeCommand: new (cfg: { FunctionName: string; InvocationType: string }) => unknown;
    };
    const client = new lambdaMod.LambdaClient({ region });
    const cmd = new lambdaMod.InvokeCommand({ FunctionName: functionName, InvocationType: "RequestResponse" });
    const res = await client.send(cmd);

    if (res.FunctionError) {
      throw new Error(`Lambda error: ${res.FunctionError}`);
    }

    const body = res.Payload ? JSON.parse(Buffer.from(res.Payload).toString()) : null;
    if (!body || body.statusCode !== 200) return null;
    return JSON.parse(body.body) as DashboardData;
  } catch (error) {
    console.error("getDashboardDataViaLambda failed", error);
    return null;
  }
}

export async function getDashboardData(): Promise<DashboardData> {
  // VPC内Lambda経由でデータ取得（Amplify SSR LambdaからはMySQL VPCに直接到達できないため）
  const lambdaData = await getDashboardDataViaLambda();
  if (lambdaData) return lambdaData;

  try {
    const pool = await getPool();
    if (!pool) {
      const source = getDbConfigSource();
      return getSampleDashboardData(
        `DB接続情報が未設定のためサンプル表示です。DB_* もしくは USE_SSM=true + SSM_PARAM_NAME（既定: /amplify/mysql_haap）を設定してください。(config source: ${source})`,
      );
    }

    const schema = getSchemaName();

    if (!(await tableExists(pool, schema, INTAKE_TABLE))) {
      return getSampleDashboardData(
        `\`${schema}.${INTAKE_TABLE}\` が存在しないためサンプル表示です。`,
      );
    }

    const [progressRows, impactMap] = await Promise.all([
      fetchProgressRows(pool, schema),
      fetchImpactMap(pool, schema),
    ]);

    const requests = progressRows
      .map((row) => {
        const id = numberValue(row.ID);
        return buildRequestItem(row, id !== null ? impactMap.get(id) : undefined);
      })
      .filter((item): item is RequestItem => item !== null);

    if (requests.length === 0) {
      return getSampleDashboardData(
        `\`${schema}.${INTAKE_TABLE}\` にデータが存在しないためサンプル表示です。`,
      );
    }

    return buildDashboardData(
      requests,
      `データソース: ${schema}.${INTAKE_TABLE} LEFT JOIN ${schema}.${PROGRESS_TABLE}（効果測定は ${schema}.${getImpactTableName()} が存在すれば自動反映）`,
    );
  } catch (error) {
    const reason = error instanceof Error ? error.message : "不明なエラー";
    console.error("Failed to fetch dashboard data", error);

    return getSampleDashboardData(`DB取得でエラーが発生したためサンプル表示です: ${reason}`);
  }
}
