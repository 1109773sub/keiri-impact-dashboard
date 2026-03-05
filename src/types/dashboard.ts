export type DashboardSource = "database" | "sample";

export type RequestStatus = "未対応" | "対応中" | "完了" | "保留" | "不明";

export type RequestItem = {
  id: number;
  date: string;
  requester: string;
  summary: string;
  detail: string;
  tools: string[];
  beforeHoursPerRun: number | null;
  afterHoursPerRun: number | null;
  monthlyCount: number;
  monthlyWorkHours: number | null;
  taskWeightScore: number | null;
  monthlySavedHours: number | null;
  status: RequestStatus;
  progressRate: number | null;
  priority: string | null;
  assignee: string | null;
  improvementOwner: string | null;
  // 詳細表示用フィールド
  policy: string | null;
  functionCategory: string | null;
  estimatedHours: string | null;
  memo: string | null;
  remarks: string | null;
  progressNote: string | null;
  // 編集用フィールド（DB生値）
  startDate: string | null;
  completionDate: string | null;
  resources: string | null;
  // フォーム初期値用（request_progress_accounting の生値）
  rawBeforeHours: number | null;
  rawAfterHours: number | null;
  rawMonthlyCount: number | null;
};

export type RankingItem = {
  label: string;
  value: number;
  subValue?: number;
};

export type DashboardSummary = {
  totalRequests: number;
  completedRequests: number;
  inProgressRequests: number;
  measuredRequests: number;
  highLoadRequests: number;
  aiUtilizationRequests: number;
  totalMonthlySavedHours: number;
  totalMonthlyWorkHours: number;
  averageMonthlySavedHours: number;
  averageTaskWeightScore: number;
};

export type DashboardData = {
  source: DashboardSource;
  sourceMessage: string;
  generatedAt: string;
  summary: DashboardSummary;
  requesterRanking: RankingItem[];
  improverRanking: RankingItem[];
  toolRanking: RankingItem[];
  recentRequests: RequestItem[];
};
