import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Unable to display this section",
  description = "A view state error was triggered in this prototype preview. Retry to restore the sample dataset.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-[#823344] bg-[#211218] px-6 py-10 text-center"
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#823344] bg-[#2c151d] text-[#fca5b1]">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[#f1f3f9]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#e5bfc5]">{description}</p>
      {onRetry ? (
        <Button onClick={onRetry} variant="secondary" className="mt-5">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try Again
        </Button>
      ) : null}
    </div>
  );
}
