import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export function LoadingStateCard({
  title = "Memuat data...",
  rows = 3,
  className,
}: {
  title?: string;
  rows?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "rounded-[20px] border border-brand-border/70 bg-white p-6 shadow-card transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900",
        className,
      )}
    >
      <span className="sr-only">{title}</span>
      <div className="h-5 w-48 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="h-14 w-full animate-pulse rounded-xl bg-brand-soft dark:bg-slate-800/70"
          />
        ))}
      </div>
    </div>
  );
}

export function EmptyStateCard({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[20px] border border-brand-border/70 bg-white px-6 py-12 text-center shadow-card transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900",
        className,
      )}
    >
      <h3 className="font-heading text-[18px] font-extrabold text-brand-ink dark:text-slate-100">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-[13.5px] leading-relaxed text-brand-muted dark:text-slate-400">
        {description}
      </p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function ErrorStateCard({
  title = "Gagal memuat data",
  message,
  onRetry,
  className,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-[20px] border border-[#FECACA] bg-[#FEF2F2] px-6 py-8 text-center dark:border-rose-900/60 dark:bg-rose-950/40",
        className,
      )}
    >
      <h3 className="font-heading text-[17px] font-bold text-[#991B1B] dark:text-rose-200">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-[13.5px] leading-relaxed text-[#7F1D1D] dark:text-rose-300">
        {message}
      </p>
      {onRetry ? (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#B91C1C] px-5 py-2.5 text-[13px] font-bold text-white transition-opacity hover:opacity-95"
          >
            Muat ulang
          </button>
        </div>
      ) : null}
    </div>
  );
}
