import type { RequestItem } from "@/types/dashboard";

type CategoryStat = {
  name: string;
  completed: number;
  inProgress: number;
  pending: number;
};

function buildCategoryStats(items: RequestItem[]): CategoryStat[] {
  const map = new Map<string, CategoryStat>();

  for (const item of items) {
    if (!item.functionCategory) continue;
    const cats = item.functionCategory
      .split(/[\n,／/]/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const cat of cats) {
      const stat = map.get(cat) ?? { name: cat, completed: 0, inProgress: 0, pending: 0 };
      if (item.status === "完了") stat.completed++;
      else if (item.status === "対応中") stat.inProgress++;
      else stat.pending++;
      map.set(cat, stat);
    }
  }

  return [...map.values()]
    .sort((a, b) => {
      const totalA = a.completed + a.inProgress + a.pending;
      const totalB = b.completed + b.inProgress + b.pending;
      return totalB - totalA;
    });
}

export function SolutionCatalog({ items }: { items: RequestItem[] }) {
  const stats = buildCategoryStats(items);

  if (stats.length === 0) return null;

  const maxTotal = Math.max(...stats.map((s) => s.completed + s.inProgress + s.pending));

  return (
    <section className="dashboard-entry rounded-2xl border border-slate-200/80 bg-white/85 p-5 shadow-sm backdrop-blur-sm">
      <h2 className="text-lg font-semibold text-slate-900">解決手法マップ</h2>
      <p className="mt-0.5 text-xs text-slate-500">
        機能分類ごとの改善状況です。完了率が高い領域ほどノウハウが蓄積されています。
      </p>

      {/* 凡例 */}
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />完了
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-orange-400" />対応中
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />未対応
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {stats.map((stat) => {
          const total = stat.completed + stat.inProgress + stat.pending;
          const completedPct = (stat.completed / total) * 100;
          const inProgressPct = (stat.inProgress / total) * 100;
          const barWidthPct = (total / maxTotal) * 100;

          return (
            <div key={stat.name}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-slate-700">{stat.name}</span>
                <div className="flex shrink-0 gap-2 text-xs text-slate-500">
                  {stat.completed > 0 && (
                    <span className="font-semibold text-emerald-600">完了 {stat.completed}</span>
                  )}
                  {stat.inProgress > 0 && (
                    <span className="font-semibold text-orange-500">対応中 {stat.inProgress}</span>
                  )}
                  {stat.pending > 0 && (
                    <span className="text-slate-400">未 {stat.pending}</span>
                  )}
                </div>
              </div>
              {/* 件数に比例した幅 + ステータス内訳の色 */}
              <div className="mt-1 h-2.5 rounded-full bg-slate-100" style={{ width: `${Math.max(barWidthPct, 12)}%` }}>
                <div className="flex h-full overflow-hidden rounded-full">
                  <div
                    className="bg-emerald-500 transition-all"
                    style={{ width: `${completedPct}%` }}
                  />
                  <div
                    className="bg-orange-400 transition-all"
                    style={{ width: `${inProgressPct}%` }}
                  />
                  <div className="flex-1 bg-slate-200" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
