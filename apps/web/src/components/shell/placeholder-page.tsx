import { Card, CardContent, Skeleton } from "@marketwaka/ui";

interface PlaceholderPageProps {
  title: string;
  description: string;
  emptyState: string;
}

export function PlaceholderPage({ title, description, emptyState }: PlaceholderPageProps) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-muted-foreground">{description}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full sm:col-span-2" />
      </div>
      <Card>
        <CardContent>
          <p>{emptyState}</p>
        </CardContent>
      </Card>
    </section>
  );
}
