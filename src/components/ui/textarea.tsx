import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-[120px] w-full rounded-lg border border-[#55628c] bg-[#171a26] px-3.5 py-2.5 text-sm text-[#f1f3f9] placeholder:text-[#8e98b5] transition-colors focus-visible:border-[#a594ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a594ff] disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[#f4687a]",
        className
      )}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
