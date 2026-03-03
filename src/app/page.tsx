import { KpiCard } from "@/components/kpi-card";
import { RankingBars } from "@/components/ranking-bars";
import { RecentRequestsTable } from "@/components/recent-requests-table";
import { CompletedHighlights } from "@/components/completed-highlights";
import { SolutionCatalog } from "@/components/solution-catalog";
import { MonthlyTrend } from "@/components/monthly-trend";
import { getDashboardData } from "@/lib/dashboard-data";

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
      <header className="dashboard-entry rounded-3xl border border-slate-200/80 bg-white/85 p-6 shadow-sm backdrop-blur-sm md:p-8">
        <p className="text-xs font-semibold tracking-[0.12em] text-teal-700">KEIRI IMPACT DASHBOARD</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
          業務改善 ナレッジダッシュボード
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 md:text-base">
          経理部門の業務改善事例・使用ツール・AI活用の成果を全員で共有するプラットフォームです。
          他メンバーのアプローチから着想を得て、自分の改善アイデアにつなげてください。
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-2xl bg-teal-50/70 px-4 py-3">
            <span className="mt-0.5 text-lg">💡</span>
            <div>
              <p className="text-xs font-semibold text-teal-800">ナレッジ共有</p>
              <p className="mt-0.5 text-xs text-teal-700 leading-relaxed">
                改善メソッドや工夫を蓄積し、部門全体の学びに変える
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl bg-violet-50/70 px-4 py-3">
            <span className="mt-0.5 text-lg">✦</span>
            <div>
              <p className="text-xs font-semibold text-violet-800">AI活用の可視化</p>
              <p className="mt-0.5 text-xs text-violet-700 leading-relaxed">
                ChatGPT・Copilot等の活用件数と削減効果を定量的に把握する
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl bg-amber-50/70 px-4 py-3">
            <span className="mt-0.5 text-lg">📊</span>
            <div>
              <p className="text-xs font-semibold text-amber-800">成果の見える化</p>
              <p className="mt-0.5 text-xs text-amber-700 leading-relaxed">
                工数削減・業務負荷の定量データで改善インパクトを共有する
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
          <span className={`rounded-full px-3 py-1 font-medium ${data.source === "database" ? "bg-teal-100 text-teal-700" : "bg-amber-100 text-amber-700"}`}>
            {data.source === "database" ? "本番DB接続" : "サンプル表示"}
          </span>
          <span className="rounded-full bg-violet-100 px-3 py-1 font-medium text-violet-700">
            AI活用: {aiRate}%（{formatNumber(data.summary.aiUtilizationRequests)}件）
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1">効果計測済み: {measuredRate}%</span>
          <span className="rounded-full bg-slate-100 px-3 py-1">更新: {formatDateTime(data.generatedAt)}</span>
        </div>
      </header>

      <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          tone="mint"
          title="改善事例数"
          value={`${formatNumber(data.summary.totalRequests)}件`}
          caption="社内から寄せられた改善提案の総数"
        />
        <KpiCard
          tone="mint"
          title="解決済み事例"
          value={`${formatNumber(data.summary.completedRequests)}件`}
          caption={`対応中 ${formatNumber(data.summary.inProgressRequests)}件`}
        />
        <KpiCard
          tone="violet"
          title="AI活用事例"
          value={`${formatNumber(data.summary.aiUtilizationRequests)}件`}
          caption={`全体の ${aiRate}% でAIツールを活用`}
        />
        <KpiCard
          tone="amber"
          title="月次削減時間"
          value={`${formatNumber(data.summary.totalMonthlySavedHours)}h`}
          caption={`計測済み事例の平均 ${formatNumber(data.summary.averageMonthlySavedHours)}h/件`}
        />
        <KpiCard
          tone="slate"
          title="対象業務 月間工数"
          value={`${formatNumber(data.summary.totalMonthlyWorkHours)}h`}
          caption="改善前工数×頻度（削減ポテンシャルの基準）"
        />
      </section>

      {/* ① 完了事例ピックアップ */}
      <CompletedHighlights items={data.recentRequests} />

      {/* ② 解決手法マップ  ④ 月別受付トレンド */}
      <section className="mt-6 grid gap-4 xl:grid-cols-2">
        <SolutionCatalog items={data.recentRequests} />
        <MonthlyTrend items={data.recentRequests} />
      </section>

      <section className="mt-6 grid gap-4 xl:grid-cols-2">
        <RankingBars
          title="改善提案者 活動一覧"
          description="改善ニーズを提案したメンバーの活動実績です。提案から始まる改善サイクルを把握できます。"
          unit="件"
          items={data.requesterRanking}
          accent="emerald"
          subLabel="削減時間/月"
        />
        <RankingBars
          title="改善実施者 成果一覧"
          description="完了タスクを担当したメンバーの実績です。件数と解消した業務工数で貢献を確認できます。"
          unit="件"
          items={data.improverRanking}
          accent="cyan"
          subLabel="解消した業務工数/月"
        />
      </section>

      <section className="mt-6">
        <RecentRequestsTable items={data.recentRequests} />
      </section>
    </div>
  );
}
