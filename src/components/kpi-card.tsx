type KpiCardProps = {
  title: string;
  value: string;
  caption: string;
  tone?: "blue" | "sky" | "indigo" | "slate" | "mint" | "amber" | "violet";
};

export function KpiCard({ title, value, caption }: KpiCardProps) {
  return (
    <article className="dashboard-entry rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold tracking-[0.1em] text-zinc-400">{title}</p>
      <p className="mt-3 text-3xl font-bold leading-none text-zinc-900">{value}</p>
      <p className="mt-2 text-xs text-zinc-400">{caption}</p>
    </article>
  );
}
