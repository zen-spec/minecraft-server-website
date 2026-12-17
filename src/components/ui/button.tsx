import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a594ff] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-[#6552e8] text-white hover:bg-[#7563f2] active:bg-[#5644d4] shadow-sm",
        secondary:
          "bg-[#171a26] text-[#f1f3f9] border border-[#55628c] hover:bg-[#1f2435] hover:border-[#7483b5] active:bg-[#252b40]",
        outline:
          "bg-transparent text-[#f1f3f9] border border-[#55628c] hover:bg-[#171a26] hover:border-[#8595c9]",
        ghost:
          "bg-transparent text-[#adb6cf] hover:bg-[#171a26] hover:text-[#f1f3f9]",
        destructive:
          "bg-[#b83244] text-white hover:bg-[#cf3b4f] active:bg-[#9e2737]",
      },
      size: {
        default: "min-h-11 px-4 py-2.5",
        sm: "min-h-10 px-3.5 py-2 text-xs",
        lg: "min-h-12 px-6 py-3 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
