import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          "flex min-h-11 w-full rounded-lg border border-[#55628c] bg-[#171a26] px-3.5 py-2 text-sm text-[#f1f3f9] placeholder:text-[#8e98b5] transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:border-[#a594ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a594ff] disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[#f4687a]",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
