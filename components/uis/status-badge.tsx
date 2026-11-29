import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/utils/cn";

const statusBadgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold leading-tight whitespace-nowrap",
  {
    variants: {
      tone: {
        success: "bg-[#D1FAE5] text-[#047857]",
        warning: "bg-[#FEF3C7] text-[#92400E]",
        danger: "bg-[#FEE2E2] text-[#B91C1C]",
        info: "bg-[#E0F2FE] text-[#0369A1]",
        neutral: "bg-[#F1F5F9] text-[#0F172A]",
        gold: "bg-brand-gold text-brand-ink",
        brand: "bg-brand-royal text-white",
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
