import type { RequestItem } from "@/types/dashboard";

type MonthStat = {
  month: string;
  label: string;
  total: number;
  aiCount: number;
  completed: number;
};

const AI_TOOL_KEYWORDS = ["chatgpt", "claude", "gpt", "copilot", "gemini", "bard", "perplexity"];
function isAiTool(tool: string): boolean {
  const lower = tool.toLowerCase();
  return AI_TOOL_KEYWORDS.some((kw) => lower.includes(kw)) || /\bai\b/.test(lower);
}

function buildMonthlyStats(items: RequestItem[]): MonthStat[] {
  const map = new Map<string, MonthStat>();

  for (const item of items) {
    if (!item.date || item.date.length < 7) continue;
    const month = item.date.slice(0, 7); // "2025-11"
    const [year, mon] = month.split("-");
    const label = `${year.slice(2)}/${mon}`; // "25/11"

    const stat = map.get(month) ?? { month, label, total: 0, aiCount: 0, completed: 0 };
    stat.total++;
    if (item.tools.some(isAiTool)) stat.aiCount++;
    if (item.status === "完了") stat.completed++;
    map.set(month, stat);
  }

  return [...map.values()].sort((a, b) => a.month.localeCompare(b.month));
}

const BAR_HEIGHT = 96; // px

export function MonthlyTrend({ items }: { items: RequestItem[] }) {
  const stats = buildMonthlyStats(items);
  if (stats.length === 0) return null;

  const maxTotal = Math.max(...stats.map((s) => s.total), 1);
  const totalAll = stats.reduce((s, m) => s + m.total, 0);
  const totalAi = stats.reduce((s, m) => s + m.aiCount, 0);
  const aiRatePct = totalAll > 0 ? Math.round((totalAi / totalAll) * 100) : 0;

  return (
    <section className="dashboard-entry rounded-2xl border border-slate-200/80 bg-white/85 p-5 shadow-sm backdrop-blur-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">月別受付トレンド</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            月ごとの改善提案受付件数と AI 活用比率の推移です。
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
          AI活用 {aiRatePct}%
        </span>
      </div>

      {/* バーチャート */}
      <div className="mt-5 flex items-end gap-2" style={{ height: `${BAR_HEIGHT + 32}px` }}>
        {stats.map((stat) => {
          const totalH = Math.round((stat.total / maxTotal) * BAR_HEIGHT);
          const aiH = Math.round((stat.aiCount / maxTotal) * BAR_HEIGHT);
          const completedH = Math.round((stat.completed / maxTotal) * BAR_HEIGHT);

          return (
            <div key={stat.month} className="group flex flex-1 flex-col items-center gap-1">
              {/* 件数ラベル */}
              <span className="text-xs font-semibold text-slate-600">{stat.total}</span>

              {/* バー本体 */}
              <div
                className="relative w-full rounded-t-md bg-slate-200"
                style={{ height: `${totalH}px` }}
              >
                {/* 完了件数（emerald） */}
                {completedH > 0 && (
                  <div
                    className="absolute bottom-0 left-0 w-full rounded-b-md bg-emerald-400"
                    style={{ height: `${completedH}px` }}
                  />
                )}
                {/* AI活用件数（violet、completedの上に重ねるのではなく、右半分に表示） */}
                {aiH > 0 && (
                  <div
                    className="absolute bottom-0 right-0 w-1/2 rounded-br-md bg-violet-400 opacity-80"
                    style={{ height: `${aiH}px` }}
                  />
                )}
                {/* ホバーで詳細 */}
                <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-800 px-2 py-1 text-xs text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100">
                  計{stat.total}件 / AI{stat.aiCount}件 / 完了{stat.completed}件
                </div>
              </div>

              {/* 月ラベル */}
              <span className="text-xs text-slate-500">{stat.label}</span>
            </div>
          );
        })}
      </div>

      {/* 凡例 */}
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-slate-200" />受付総数
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-emerald-400" />完了
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-violet-400 opacity-80" />AI活用
        </span>
      </div>

      {/* 月別小サマリ */}
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.month} className="text-center">
            <p className="text-xs text-slate-400">{stat.label}</p>
            <p className="text-sm font-bold text-slate-800">{stat.total}件</p>
            {stat.aiCount > 0 && (
              <p className="text-xs text-violet-600">AI {stat.aiCount}件</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
