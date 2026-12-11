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
        "flex items-center gap-2.5 rounded-[16px] border border-brand-border/70 bg-white p-3 shadow-card transition-colors duration-300 sm:gap-3.5 sm:rounded-[20px] sm:px-5 sm:py-[18px] dark:border-slate-800 dark:bg-slate-900",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11",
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
            <p className="font-heading text-[20px] font-extrabold leading-[1.15] text-brand-ink tabular-nums sm:text-[22px] dark:text-slate-100">
              {value}
            </p>
            <p className="mt-0.5 line-clamp-2 text-[11.5px] font-medium leading-snug text-brand-muted sm:truncate sm:text-[12px] dark:text-slate-400">
              {label}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
