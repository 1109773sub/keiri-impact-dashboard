import type { DashboardData, RequestItem } from "@/types/dashboard";

function round2(value: number): number {
  return Number(value.toFixed(2));
}

const SAMPLE_REQUESTS: RequestItem[] = [
  {
    id: 108,
    date: "2025-11-20",
    requester: "風間 陽恵",
    summary: "残高精査向け相手先抽出の自動化",
    detail: "仕訳日記帳から特定取引先のみ抽出する処理を自動化。残高精査が必要な相手先のみをデータベースから抽出できるようにしたい。",
    tools: ["Excel", "Python", "NX"],
    beforeHoursPerRun: 1.25,
    afterHoursPerRun: 0.3,
    monthlyCount: 5,
    monthlyWorkHours: 6.25,
    monthlyAfterHours: 1.5,
    taskWeightScore: null,
    monthlySavedHours: 4.75,
    status: "完了",
    progressRate: 100,
    priority: "中",
    assignee: "井上 真奈美",
    improvementOwner: "井上 真奈美",
    policy: "journalテーブルから対象相手先のみ抽出するPythonスクリプトを作成。NXからのエクスポートデータを自動整形してExcelへ出力。",
    functionCategory: "データ取得\nデータ加工\nEXCEL操作",
    estimatedHours: "3時間",
    memo: null,
    remarks: "過去〜現在分を抽出・ピボットで一覧化できることが目標。",
    progressNote: "2025/12/02 聞き取り実施 → 2025/12/15 実装完了",
    startDate: null,
    completionDate: null,
    resources: null,
    rawAfterHours: null,
    rawMonthlyCount: null,
  },
  {
    id: 109,
    date: "2025-11-20",
    requester: "稲葉 大二朗",
    summary: "Grp間請求取込みの一括変換",
    detail: "FM6で作成した請求書を特定の条件で絞り、DBFでエクスポートしてExcelに貼り付けている。FM6を使わない代替手段を検討したい。",
    tools: ["FM6", "Excel", "Python"],
    beforeHoursPerRun: 2,
    afterHoursPerRun: 0.6,
    monthlyCount: 1,
    monthlyWorkHours: 2,
    monthlyAfterHours: 0.6,
    taskWeightScore: null,
    monthlySavedHours: 1.4,
    status: "対応中",
    progressRate: 50,
    priority: "高",
    assignee: "田中 諒",
    improvementOwner: "田中 諒",
    policy: "①ID18のデータ成形結果を再利用 ②Excelで読み込むツールを作成",
    functionCategory: "EXCEL操作\nDB作成",
    estimatedHours: "3時間",
    memo: "ID18の対応完了後にこちらも完了予定",
    remarks: "Concur移行後は各経理担当が申請するため、将来的には検討不要になる可能性あり。",
    progressNote: "2025/12/01 聞き取り実施",
    startDate: null,
    completionDate: null,
    resources: null,
    rawAfterHours: null,
    rawMonthlyCount: null,
  },
  {
    id: 110,
    date: "2025-11-19",
    requester: "柏木 茂美",
    summary: "請求書発行データのテンプレート生成",
    detail: "特定のFMTに整形されたExcelをFMのスクリプトで読み込み請求書を発行している。ChatGPTを活用してテンプレート化を検討。",
    tools: ["Excel", "ChatGPT"],
    beforeHoursPerRun: 1,
    afterHoursPerRun: 0.3,
    monthlyCount: 4,
    monthlyWorkHours: 4,
    monthlyAfterHours: 1.2,
    taskWeightScore: null,
    monthlySavedHours: 2.8,
    status: "完了",
    progressRate: 100,
    priority: "中",
    assignee: "井上 真奈美",
    improvementOwner: "井上 真奈美",
    policy: "ChatGPTでFMT整形ロジックを自動化。テンプレートExcelを生成するマクロを作成し前処理を短縮。",
    functionCategory: "データ加工\nEXCEL操作",
    estimatedHours: "2時間",
    memo: null,
    remarks: null,
    progressNote: "2025/12/01 聞き取り実施 → 2025/12/20 完了",
    startDate: null,
    completionDate: null,
    resources: null,
    rawAfterHours: null,
    rawMonthlyCount: null,
  },
  {
    id: 111,
    date: "2025-11-19",
    requester: "風間 陽恵",
    summary: "Concur関連の転記テンプレート化",
    detail: "定型の申請データの転記処理をテンプレート化して手戻りを削減したい。",
    tools: ["Excel"],
    beforeHoursPerRun: 0.75,
    afterHoursPerRun: null,
    monthlyCount: 3,
    monthlyWorkHours: 2.25,
    monthlyAfterHours: null,
    taskWeightScore: null,
    monthlySavedHours: null,
    status: "未対応",
    progressRate: 0,
    priority: "低",
    assignee: null,
    improvementOwner: null,
    policy: null,
    functionCategory: "EXCEL操作",
    estimatedHours: null,
    memo: null,
    remarks: null,
    progressNote: null,
    startDate: null,
    completionDate: null,
    resources: null,
    rawAfterHours: null,
    rawMonthlyCount: null,
  },
];

const AI_TOOL_KEYWORDS = ["chatgpt", "claude", "gpt", "copilot", "gemini", "bard", "perplexity"];

function isAiTool(tool: string): boolean {
  const lower = tool.toLowerCase();
  return AI_TOOL_KEYWORDS.some((kw) => lower.includes(kw)) || /\bai\b/.test(lower);
}

function assignTaskWeight(items: RequestItem[]): RequestItem[] {
  const maxMonthlyWorkHours = items.reduce((max, item) => Math.max(max, item.monthlyWorkHours ?? 0), 0);

  return items.map((item) => ({
    ...item,
    taskWeightScore:
      item.monthlyWorkHours === null || maxMonthlyWorkHours === 0
        ? null
        : round2(Math.min((item.monthlyWorkHours / maxMonthlyWorkHours) * 100, 100)),
  }));
}

function buildSummary(items: RequestItem[]) {
  const totalRequests = items.length;
  const completedRequests = items.filter((item) => item.status === "完了").length;
  const inProgressRequests = items.filter((item) => item.status === "対応中").length;
  const measuredRequests = items.filter((item) => item.monthlySavedHours !== null).length;
  const aiUtilizationRequests = items.filter((item) => item.tools.some(isAiTool)).length;
  const totalMonthlySavedHours = round2(items.reduce((acc, item) => acc + (item.monthlySavedHours ?? 0), 0));
  const totalMonthlyWorkHours = round2(items.reduce((acc, item) => acc + (item.monthlyWorkHours ?? 0), 0));
  const weightValues = items
    .map((item) => item.taskWeightScore)
    .filter((score): score is number => score !== null);
  const averageTaskWeightScore =
    weightValues.length === 0 ? 0 : round2(weightValues.reduce((acc, score) => acc + score, 0) / weightValues.length);
  const highLoadRequests = items.filter((item) => (item.taskWeightScore ?? 0) >= 70).length;

  return {
    totalRequests,
    completedRequests,
    inProgressRequests,
    measuredRequests,
    highLoadRequests,
    aiUtilizationRequests,
    totalMonthlySavedHours,
    totalMonthlyWorkHours,
    averageMonthlySavedHours:
      measuredRequests === 0
        ? 0
        : round2(totalMonthlySavedHours / measuredRequests),
    averageTaskWeightScore,
  };
}

function buildRequesterRanking(items: RequestItem[]) {
  const map = new Map<string, { count: number; saved: number }>();

  for (const item of items) {
    const current = map.get(item.requester) ?? { count: 0, saved: 0 };
    current.count += 1;
    current.saved += item.monthlySavedHours ?? 0;
    map.set(item.requester, current);
  }

  return [...map.entries()]
    .map(([label, value]) => ({
      label,
      value: value.count,
      subValue: round2(value.saved),
    }))
    .sort((a, b) => b.value - a.value);
}

function buildImproverRanking(items: RequestItem[]) {
  // 完了タスクのみ集計。subValue = 完了タスクの改善前工数/月 合計
  const map = new Map<string, { count: number; workHours: number }>();

  for (const item of items) {
    if (item.status !== "完了") continue;
    const label = item.improvementOwner ?? item.assignee ?? "未割当";
    const current = map.get(label) ?? { count: 0, workHours: 0 };
    current.count += 1;
    current.workHours += item.monthlyWorkHours ?? 0;
    map.set(label, current);
  }

  return [...map.entries()]
    .filter(([label]) => label !== "未割当")
    .map(([label, value]) => ({
      label,
      value: value.count,
      subValue: round2(value.workHours),
    }))
    .sort((a, b) => b.value - a.value);
}

function buildToolRanking(items: RequestItem[]) {
  const map = new Map<string, number>();

  for (const item of items) {
    for (const tool of item.tools) {
      map.set(tool, (map.get(tool) ?? 0) + 1);
    }
  }

  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

export function getSampleDashboardData(sourceMessage: string): DashboardData {
  const weightedItems = assignTaskWeight(SAMPLE_REQUESTS);

  return {
    source: "sample",
    sourceMessage,
    generatedAt: new Date().toISOString(),
    summary: buildSummary(weightedItems),
    requesterRanking: buildRequesterRanking(weightedItems),
    improverRanking: buildImproverRanking(weightedItems),
    toolRanking: buildToolRanking(weightedItems),
    recentRequests: weightedItems,
  };
}
