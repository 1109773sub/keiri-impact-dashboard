type KpiCardProps = {
  title: string;
  value: string;
  caption: string;
  tone?: "blue" | "sky" | "indigo" | "slate" | "mint" | "amber" | "violet";
};

const toneClass: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  blue:   "from-blue-500/10 to-blue-400/5 border-blue-400/25",
  sky:    "from-sky-500/10 to-sky-400/5 border-sky-400/25",
  indigo: "from-indigo-500/10 to-indigo-400/5 border-indigo-400/25",
  slate:  "from-slate-400/10 to-slate-300/5 border-slate-300/30",
  // 旧トーン（後方互換）
  mint:   "from-blue-500/10 to-blue-400/5 border-blue-400/25",
  amber:  "from-sky-500/10 to-sky-400/5 border-sky-400/25",
  violet: "from-indigo-500/10 to-indigo-400/5 border-indigo-400/25",
};

const valueToneClass: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  blue:   "text-blue-700",
  sky:    "text-sky-700",
  indigo: "text-indigo-700",
  slate:  "text-slate-800",
  mint:   "text-blue-700",
  amber:  "text-sky-700",
  violet: "text-indigo-700",
};

export function KpiCard({ title, value, caption, tone = "slate" }: KpiCardProps) {
  return (
    <article
      className={`dashboard-entry rounded-2xl border bg-gradient-to-br p-5 shadow-sm ${toneClass[tone]}`}
    >
      <p className="text-xs font-semibold tracking-[0.08em] text-slate-500">{title}</p>
      <p className={`mt-3 text-3xl font-bold leading-none ${valueToneClass[tone]}`}>{value}</p>
      <p className="mt-2 text-xs text-slate-500">{caption}</p>
    </article>
  );
}
