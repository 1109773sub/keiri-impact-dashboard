type KpiCardProps = {
  title: string;
  value: string;
  caption: string;
  tone?: "mint" | "amber" | "slate" | "violet";
};

const toneClass: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  mint: "from-emerald-500/12 to-teal-500/5 border-emerald-500/20",
  amber: "from-orange-500/15 to-amber-400/5 border-orange-500/20",
  slate: "from-slate-500/12 to-slate-400/5 border-slate-500/20",
  violet: "from-violet-500/12 to-purple-400/5 border-violet-500/20",
};

export function KpiCard({ title, value, caption, tone = "slate" }: KpiCardProps) {
  return (
    <article
      className={`dashboard-entry rounded-2xl border bg-gradient-to-br p-5 shadow-sm ${toneClass[tone]}`}
    >
      <p className="text-xs font-semibold tracking-[0.08em] text-slate-600">{title}</p>
      <p className="mt-3 text-3xl font-bold leading-none text-slate-900">{value}</p>
      <p className="mt-2 text-sm text-slate-600">{caption}</p>
    </article>
  );
}
