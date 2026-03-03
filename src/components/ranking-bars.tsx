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
  blue:  "from-zinc-700 to-zinc-900",
  sky:   "from-zinc-500 to-zinc-700",
  slate: "from-zinc-400 to-zinc-600",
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
    <section className="dashboard-entry rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
      {description && <p className="mt-1 text-xs leading-relaxed text-zinc-400">{description}</p>}
      <div className="mt-4 space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-zinc-400">表示できるデータがありません。</p>
        ) : (
          items.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-end justify-between gap-3 text-sm">
                <p className="truncate font-medium text-zinc-700">{item.label}</p>
                <p className="shrink-0 font-semibold text-zinc-900">
                  {item.value}{unit}
                </p>
              </div>
              <div className="h-1.5 rounded-full bg-zinc-100">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${accentClass[accent]}`}
                  style={{ width: `${Math.max((item.value / max) * 100, 6)}%` }}
                />
              </div>
              {subLabel && item.subValue !== undefined ? (
                <p className="text-xs text-zinc-400">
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
