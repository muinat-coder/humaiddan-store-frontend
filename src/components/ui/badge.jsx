import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-primary-500 text-white",
        accent: "bg-accent-100 text-accent-800",
        secondary: "bg-secondary-50 text-secondary-500",
        success: "bg-success-50 text-success-700",
        warning: "bg-warning-50 text-warning-700",
        error: "bg-error-50 text-error-700",
        neutral: "bg-gray-200 text-gray-700",
        white: "bg-white text-primary-500 shadow-sm",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export function Badge({ className, variant, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
