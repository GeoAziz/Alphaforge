import { Info } from "lucide-react";

export function PreviewUnavailable({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card/40 p-6 text-center">
      <Info aria-hidden="true" className="h-5 w-5 text-muted-foreground" />
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="max-w-xl text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
