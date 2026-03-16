import { KpiCard } from "@/components/kpi-card";
import { RankingBars } from "@/components/ranking-bars";
import { RecentRequestsTable } from "@/components/recent-requests-table";
import { CompletedHighlights } from "@/components/completed-highlights";
import { SolutionCatalog } from "@/components/solution-catalog";
import { MonthlyTrend } from "@/components/monthly-trend";
import { getDashboardData } from "@/lib/dashboard-data";
import LogoutButton from "@/components/LogoutButton";

export const dynamic = "force-dynamic";

function formatNumber(value: number): string {
  return value.toLocaleString("ja-JP", { maximumFractionDigits: 2 });
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("ja-JP", {
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function Home() {
  const data = await getDashboardData();
  const measuredRate =
    data.summary.totalRequests === 0
      ? 0
      : Math.round((data.summary.measuredRequests / data.summary.totalRequests) * 100);
  const aiRate =
    data.summary.totalRequests === 0
      ? 0
      : Math.round((data.summary.aiUtilizationRequests / data.summary.totalRequests) * 100);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-8 md:py-10">

      {/* ヘッダー */}
      <header className="dashboard-entry rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold tracking-[0.14em] text-blue-600">KEIRI IMPACT DASHBOARD</p>
          <LogoutButton />
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
          業務改善 ナレッジダッシュボード
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-500">
          経理部門の業務改善事例・AI活用状況・時間削減の成果を全員で共有するプラットフォームです。
          他メンバーのアプローチから着想を得て、自分の改善アイデアにつなげてください。
        </p>

        {/* 3つの価値ピラー */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
            <span className="mt-0.5 text-base">💡</span>
            <div>
              <p className="text-xs font-semibold text-blue-800">ナレッジ共有</p>
              <p className="mt-0.5 text-xs leading-relaxed text-blue-600">
                改善メソッドや工夫を蓄積し、部門全体の学びに変える
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3">
            <span className="mt-0.5 text-base">✦</span>
            <div>
              <p className="text-xs font-semibold text-indigo-800">AI活用の可視化</p>
              <p className="mt-0.5 text-xs leading-relaxed text-indigo-600">
                ChatGPT・Copilot等の活用件数と削減効果を定量的に把握する
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="mt-0.5 text-base">📊</span>
            <div>
              <p className="text-xs font-semibold text-slate-700">成果の見える化</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                時間削減・業務負荷の定量データで改善インパクトを共有する
              </p>
            </div>
          </div>
        </div>

        {/* メタ情報バッジ */}
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className={`rounded-md px-2.5 py-1 font-medium ${
            data.source === "database"
              ? "bg-blue-600 text-white"
              : "bg-amber-100 text-amber-700"
          }`}>
            {data.source === "database" ? "本番DB接続" : "サンプル表示"}
          </span>
          <span className="rounded-md bg-indigo-100 px-2.5 py-1 font-medium text-indigo-700">
            AI活用: {aiRate}%（{formatNumber(data.summary.aiUtilizationRequests)}件）
          </span>
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-500">
            効果計測済み: {measuredRate}%
          </span>
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-400">
            更新: {formatDateTime(data.generatedAt)}
          </span>
        </div>
      </header>

      {/* KPIカード */}
      <section className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          tone="blue"
          title="改善事例数"
          value={`${formatNumber(data.summary.totalRequests)}件`}
          caption="社内から寄せられた改善提案の総数"
        />
        <KpiCard
          tone="blue"
          title="解決済み事例"
          value={`${formatNumber(data.summary.completedRequests)}件`}
          caption={`対応中 ${formatNumber(data.summary.inProgressRequests)}件`}
        />
        <KpiCard
          tone="indigo"
          title="AI活用事例"
          value={`${formatNumber(data.summary.aiUtilizationRequests)}件`}
          caption={`全体の ${aiRate}% でAIツールを活用`}
        />
        <KpiCard
          tone="sky"
          title="月次削減時間"
          value={`${formatNumber(data.summary.totalMonthlySavedHours)}h`}
          caption={`計測済み事例の平均 ${formatNumber(data.summary.averageMonthlySavedHours)}h/件`}
        />
        <KpiCard
          tone="slate"
          title="対象業務 月間時間"
          value={`${formatNumber(data.summary.totalMonthlyWorkHours)}h`}
          caption="改善前の時間×頻度（削減ポテンシャルの基準）"
        />
      </section>

      {/* ① 完了事例ピックアップ */}
      <CompletedHighlights items={data.recentRequests} />

      {/* ② 解決手法マップ  ④ 月別受付トレンド */}
      <section className="mt-5 grid gap-4 xl:grid-cols-2">
        <SolutionCatalog items={data.recentRequests} />
        <MonthlyTrend items={data.recentRequests} />
      </section>

      {/* 改善提案者・改善実施者 */}
      <section className="mt-5 grid gap-4 xl:grid-cols-2">
        <RankingBars
          title="改善提案者 活動一覧"
          description="改善ニーズを提案したメンバーの活動実績です。"
          unit="件"
          items={data.requesterRanking}
          accent="blue"
          subLabel="削減時間/月"
        />
        <RankingBars
          title="改善実施者 成果一覧"
          description="完了タスクを担当したメンバーの実績と解消した業務時間です。"
          unit="件"
          items={data.improverRanking}
          accent="sky"
          subLabel="解消した業務時間/月"
        />
      </section>

      {/* 業務改善事例テーブル */}
      <section className="mt-5">
        <RecentRequestsTable items={data.recentRequests} />
      </section>
    </div>
  );
}
