import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-primary-500 text-white hover:bg-primary-900",
        accent: "bg-accent-500 text-primary-950 hover:bg-accent-400",
        secondary: "bg-secondary-500 text-white hover:bg-primary-500",
        outline:
          "border border-primary-500 bg-transparent text-primary-500 hover:bg-primary-500 hover:text-white",
        outlineWhite:
          "border border-[#D5DAE3] bg-white text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.04)] hover:border-[#0D1A3D] hover:bg-[#F4F6FA] hover:text-[#0D1A3D]",
        outlineLight:
          "border border-white/70 bg-transparent text-white hover:bg-white hover:text-primary-500",
        ghost: "bg-transparent text-primary-500 hover:bg-primary-500/[0.06]",
        subtle: "bg-gray-200 text-gray-900 hover:bg-gray-300",
      },
      size: {
        default: "h-11 px-6",
        sm: "h-9 px-4 text-[10px]",
        lg: "h-13 px-8",
        icon: "h-10 w-10 p-0",
      },
      shape: {
        sharp: "rounded-none",
        rounded: "rounded-lg",
        pill: "rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      shape: "sharp",
    },
  }
);

const Button = React.forwardRef(
  ({ className, variant, size, shape, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, shape, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
