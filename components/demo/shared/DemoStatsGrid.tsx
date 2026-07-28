type DemoStat = {
  id: string;
  label: string;
  value: string;
};

export default function DemoStatsGrid({ stats }: { stats: DemoStat[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.id}
          className="rounded-xl border border-border/70 bg-card/60 p-4"
        >
          <p className="text-sm text-muted-foreground">{stat.label}</p>
          <p className="mt-2 text-2xl font-semibold">{stat.value}</p>
        </div>
      ))}
    </div>
  );
}
