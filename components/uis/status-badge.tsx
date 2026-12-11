import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/utils/cn";

const statusBadgeVariants = cva(
  "inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold leading-tight whitespace-nowrap",
  {
    variants: {
      tone: {
        success:
          "bg-[#D1FAE5] text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-300",
        warning:
          "bg-[#FFCE55] text-[#775400] dark:bg-amber-950/60 dark:text-amber-300",
        danger:
          "bg-[#FEE2E2] text-[#B91C1C] dark:bg-rose-950/60 dark:text-rose-300",
        info: "bg-[#E0F2FE] text-[#0369A1] dark:bg-sky-950/60 dark:text-sky-300",
        neutral:
          "bg-[#F1F5F9] text-[#0F172A] dark:bg-slate-800 dark:text-slate-200",
        gold: "bg-brand-gold text-brand-ink",
        draft: "bg-[#FFCE55] text-[#6B4A00] dark:bg-amber-950/60 dark:text-amber-300",
        brand: "bg-brand-royal text-white dark:bg-blue-600",
      },
    },
    defaultVariants: {
      tone: "info",
    },
  },
);

export interface StatusBadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof statusBadgeVariants> {}

export function StatusBadge({
  className,
  tone,
  children,
  ...props
}: StatusBadgeProps) {
  return (
    <span className={cn(statusBadgeVariants({ tone }), className)} {...props}>
      {children}
    </span>
  );
}
