"use client";

import type { StatusValidasiLogbook } from "@prisma/client";
import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { cn } from "@/utils/cn";

export interface LogbookStatusMeta {
  label: string;
  shortLabel: string;
  badgeClassName: string;
  iconClassName: string;
}

export const LOGBOOK_STATUS_META: Record<
  StatusValidasiLogbook,
  LogbookStatusMeta
> = {
  TERVALIDASI: {
    label: "Tervalidasi",
    shortLabel: "Tervalidasi",
    badgeClassName:
      "border-emerald-200/90 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300",
    iconClassName: "text-emerald-600 dark:text-emerald-400",
  },
  MENUNGGU_VALIDASI: {
    label: "Menunggu validasi",
    shortLabel: "Menunggu",
    badgeClassName:
      "border-amber-300/80 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-300",
    iconClassName: "text-amber-600 dark:text-amber-400",
  },
  PERLU_REVISI: {
    label: "Perlu revisi",
    shortLabel: "Perlu revisi",
    badgeClassName:
      "border-rose-200/90 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300",
    iconClassName: "text-rose-600 dark:text-rose-400",
  },
};

export function LogbookStatusIcon({
  status,
  className,
}: {
  status: StatusValidasiLogbook;
  className?: string;
}) {
  if (status === "TERVALIDASI") {
    return (
      <CheckCircle2
        className={cn("h-3.5 w-3.5 shrink-0", className)}
        aria-hidden="true"
      />
    );
  }
  if (status === "PERLU_REVISI") {
    return (
      <AlertCircle
        className={cn("h-3.5 w-3.5 shrink-0", className)}
        aria-hidden="true"
      />
    );
  }
  return (
    <Clock
      className={cn("h-3.5 w-3.5 shrink-0", className)}
      aria-hidden="true"
    />
  );
}

interface LogbookStatusBadgeProps {
  status: StatusValidasiLogbook;
  className?: string;
}

export function LogbookStatusBadge({
  status,
  className,
}: LogbookStatusBadgeProps) {
  const meta =
    LOGBOOK_STATUS_META[status] ?? LOGBOOK_STATUS_META.MENUNGGU_VALIDASI;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-bold leading-tight whitespace-nowrap",
        meta.badgeClassName,
        className,
      )}
    >
      <LogbookStatusIcon status={status} className={meta.iconClassName} />
      <span>{meta.label}</span>
    </span>
  );
}
