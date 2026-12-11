import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export interface KpiStatCardProps {
  value: number | string;
  label: string;
  icon: ReactNode;
  iconClassName?: string;
}

/**
 * Kartu metrik KPI adaptif:
 * - Mobile (< sm): 2 baris ultra-compact (angka di kiri + ikon 32px di pojok kanan atas, label lebar penuh di bawah)
 *   sehingga tidak ada ruang kosong di kanan atas dan hemat tinggi vertikal.
 * - Desktop (sm+): 1 baris horizontal standar (ikon kiri + angka & label kanan).
 */
export function KpiStatCard({
  value,
  label,
  icon,
  iconClassName = "bg-[#EEF2FF] text-[#09198F] dark:bg-blue-950/60 dark:text-blue-400",
}: KpiStatCardProps) {
  return (
    <div className="rounded-[16px] border border-brand-border/75 bg-white p-3 shadow-card sm:flex sm:items-center sm:gap-3.5 sm:rounded-[20px] sm:p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-2 sm:hidden">
        <p className="min-w-0 truncate text-[22px] font-extrabold leading-none text-brand-ink tabular-nums dark:text-slate-100">
          {value}
        </p>
        <div
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg [&>img]:h-4 [&>img]:w-4 [&>svg]:h-4 [&>svg]:w-4",
            iconClassName,
          )}
        >
          {icon}
        </div>
      </div>
      <p className="mt-1.5 text-[11px] font-medium leading-snug text-brand-muted sm:hidden dark:text-slate-400">
        {label}
      </p>

      <div
        className={cn(
          "hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:flex",
          iconClassName,
        )}
      >
        {icon}
      </div>
      <div className="hidden min-w-0 sm:block">
        <p className="text-2xl font-extrabold leading-tight text-brand-ink tabular-nums dark:text-slate-100">
          {value}
        </p>
        <p className="text-xs font-medium text-brand-muted dark:text-slate-400">
          {label}
        </p>
      </div>
    </div>
  );
}
