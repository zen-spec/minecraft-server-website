import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      tone: {
        slate: "border-[#3a425e] bg-[#171a26] text-[#c3cbe0]",
        violet: "border-[#5446b8] bg-[#1c183b] text-[#c5baff]",
        blue: "border-[#2f5d8f] bg-[#132236] text-[#8bc9ff]",
        emerald: "border-[#246952] bg-[#112620] text-[#6ee7b7]",
        amber: "border-[#785923] bg-[#241c10] text-[#fcd374]",
        rose: "border-[#823344] bg-[#291319] text-[#fca5b1]",
      },
    },
    defaultVariants: {
      tone: "slate",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone, className }))} {...props} />;
}
