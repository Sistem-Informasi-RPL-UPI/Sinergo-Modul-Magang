import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export interface StatMetricCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  iconTone?: "softBlue" | "solidBlue" | "softGold";
  isLoading?: boolean;
  className?: string;
}

export function StatMetricCard({
  label,
  value,
  icon,
  iconTone = "softBlue",
  isLoading = false,
  className,
}: StatMetricCardProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3.5 rounded-[20px] border border-brand-border/70 bg-white px-5 py-[18px] shadow-card transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
          iconTone === "solidBlue" && "bg-brand-royal text-white dark:bg-blue-600",
          iconTone === "softGold" &&
            "bg-[#FEF9C3] text-[#92400E] dark:bg-amber-950/60 dark:text-amber-300",
          iconTone === "softBlue" &&
            "bg-brand-soft text-brand-royal dark:bg-blue-950/60 dark:text-blue-400",
        )}
      >
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        {isLoading ? (
          <div className="space-y-1.5" role="status" aria-label={`Memuat ${label}`}>
            <div className="h-6 w-14 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
            <div className="h-3.5 w-24 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
        ) : (
          <>
            <p className="font-heading text-[22px] font-extrabold leading-[1.15] text-brand-ink dark:text-slate-100">
              {value}
            </p>
            <p className="mt-0.5 truncate text-[12px] font-medium text-brand-muted dark:text-slate-400">
              {label}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
