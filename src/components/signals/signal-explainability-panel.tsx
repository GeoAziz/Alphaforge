import { Brain } from "lucide-react";
import { PreviewUnavailable } from "@/components/subscriber/preview-unavailable";
import { cn } from "@/lib/utils";

interface SignalExplainabilityPanelProps {
  signalId: string;
  className?: string;
}

export function SignalExplainabilityPanel({ className = "" }: SignalExplainabilityPanelProps) {
  return (
    <section className={cn("space-y-4", className)}>
      <header className="flex items-center gap-2">
        <Brain aria-hidden="true" className="h-5 w-5 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Signal explanation</h2>
      </header>
      <PreviewUnavailable
        title="Explanation unavailable"
        description="No model, sentiment, feature-importance, backtest, or reasoning data has been loaded or verified."
      />
    </section>
  );
}
