import type { RankingItem } from "@/types/dashboard";

type RankingBarsProps = {
  title: string;
  description?: string;
  unit: string;
  items: RankingItem[];
  accent?: "emerald" | "orange" | "cyan";
  subLabel?: string;
};

const accentClass = {
  emerald: "from-emerald-500 to-teal-500",
  orange: "from-orange-500 to-amber-500",
  cyan: "from-sky-500 to-cyan-500",
};

export function RankingBars({
  title,
  description,
  unit,
  items,
  accent = "emerald",
  subLabel,
}: RankingBarsProps) {
  const max = items[0]?.value ?? 1;

  return (
    <section className="dashboard-entry rounded-2xl border border-slate-200/80 bg-white/75 p-5 shadow-sm backdrop-blur-sm">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-1 text-xs leading-relaxed text-slate-500">{description}</p>}
      <div className="mt-4 space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-slate-500">表示できるデータがありません。</p>
        ) : (
          items.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-end justify-between gap-3 text-sm">
                <p className="truncate font-medium text-slate-700">{item.label}</p>
                <p className="shrink-0 font-semibold text-slate-900">
                  {item.value}
                  {unit}
                </p>
              </div>
              <div className="h-2 rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${accentClass[accent]}`}
                  style={{ width: `${Math.max((item.value / max) * 100, 8)}%` }}
                />
              </div>
              {subLabel && item.subValue !== undefined ? (
                <p className="text-xs text-slate-500">
                  {subLabel}: {item.subValue.toLocaleString("ja-JP")}h
                </p>
              ) : null}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
