import type { RankingItem } from "@/types/dashboard";

type RankingBarsProps = {
  title: string;
  description?: string;
  unit: string;
  items: RankingItem[];
  accent?: "blue" | "sky" | "slate";
  subLabel?: string;
};

const accentClass = {
  blue:  "from-blue-500 to-blue-600",
  sky:   "from-sky-400 to-blue-500",
  slate: "from-slate-400 to-slate-500",
};

export function RankingBars({
  title,
  description,
  unit,
  items,
  accent = "blue",
  subLabel,
}: RankingBarsProps) {
  const max = items[0]?.value ?? 1;

  return (
    <section className="dashboard-entry rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-slate-800">{title}</h2>
      {description && <p className="mt-1 text-xs leading-relaxed text-slate-400">{description}</p>}
      <div className="mt-4 space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-slate-400">表示できるデータがありません。</p>
        ) : (
          items.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-end justify-between gap-3 text-sm">
                <p className="truncate font-medium text-slate-700">{item.label}</p>
                <p className="shrink-0 font-semibold text-slate-800">
                  {item.value}{unit}
                </p>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${accentClass[accent]}`}
                  style={{ width: `${Math.max((item.value / max) * 100, 6)}%` }}
                />
              </div>
              {subLabel && item.subValue !== undefined ? (
                <p className="text-xs text-slate-400">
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
