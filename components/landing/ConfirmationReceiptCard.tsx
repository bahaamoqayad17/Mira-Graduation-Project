interface ConfirmationReceiptCardProps {
  service: string;
  price: string;
  schedule: string;
  location: string;
  paid: string;
  title?: string;
  className?: string;
}

export default function ConfirmationReceiptCard({
  service,
  price,
  schedule,
  location,
  paid,
  title = "Booking Confirmed",
  className = "",
}: ConfirmationReceiptCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-border/60 bg-card/85 backdrop-blur-sm px-4 py-3 ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-8 opacity-90 blur-2xl"
        style={{
          background:
            "radial-gradient(circle at 22% 18%, hsl(var(--cyan) / 0.24), transparent 55%), radial-gradient(circle at 82% 12%, hsl(var(--purple) / 0.2), transparent 58%), radial-gradient(circle at 55% 85%, hsl(var(--magenta) / 0.14), transparent 60%)",
        }}
      />

      <div className="relative">
        <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-2">
          {title}
        </p>
        <p className="text-sm font-medium text-foreground">
          {service} - {price}
        </p>
        <p className="text-xs text-muted-foreground mt-1">{schedule}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{location}</p>
        <p className="text-xs text-foreground mt-1.5 font-medium">
          Paid - {paid}
        </p>
      </div>
    </div>
  );
}
