import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type QuickAction = {
  label: string;
  body: string;
  href: string;
};

export default function ProviderOverviewQuickActions({
  actions,
}: {
  actions: QuickAction[];
}) {
  return (
    <Card>
      <CardHeader>
        <Badge
          variant="outline"
          className="w-fit border-primary/25 bg-primary/5"
        >
          Quick actions
        </Badge>
        <CardTitle className="text-2xl">Fastest useful moves</CardTitle>
        <CardDescription className="leading-7">
          Stay close to the operational pages you will test next.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {actions.map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-border/70 bg-background/70 px-4 py-3"
          >
            <p className="font-medium">{item.label}</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {item.body}
            </p>
            <Button
              asChild
              variant="ghost"
              className="mt-2 h-auto px-0 text-primary hover:text-primary"
            >
              <Link href={item.href}>Open</Link>
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
