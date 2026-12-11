import type { MouseEventHandler } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/utils/cn";

export interface BackButtonProps {
  label: string;
  href?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  className?: string;
}

const BASE_CLASSES =
  "group inline-flex min-h-[44px] max-w-full items-center gap-2.5 rounded-full border border-slate-200/90 bg-white pl-2 pr-4 py-1.5 text-[13px] font-semibold text-slate-700 shadow-xs transition-all duration-150 hover:border-brand-royal/35 hover:bg-brand-soft/80 hover:text-brand-royal active:scale-[0.98] dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:border-blue-400/50 dark:hover:bg-slate-800 dark:hover:text-blue-400";

const ICON_BADGE_CLASSES =
  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-royal transition-colors duration-150 group-hover:bg-brand-royal group-hover:text-white dark:bg-slate-700/80 dark:text-blue-400 dark:group-hover:bg-blue-500 dark:group-hover:text-white";

/**
 * Tombol navigasi kembali yang seragam untuk halaman detail dan langkah wizard.
 */
export function BackButton({
  label,
  href,
  onClick,
  className,
}: BackButtonProps) {
  const content = (
    <>
      <span className={ICON_BADGE_CLASSES} aria-hidden="true">
        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
      </span>
      <span className="truncate">{label}</span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cn(BASE_CLASSES, className)}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(BASE_CLASSES, className)}
    >
      {content}
    </button>
  );
}
