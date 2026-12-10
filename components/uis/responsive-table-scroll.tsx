"use client";

import { ArrowLeftRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/utils/cn";

export interface ResponsiveTableScrollProps {
  children: ReactNode;
  className?: string;
  hintText?: string;
}

/**
 * Wrapper tabel responsif yang otomatis menampilkan petunjuk geser (micro-hint)
 * dan bayangan fade dinamis di tepi kiri/kanan hanya ketika konten tabel
 * meluber secara horizontal.
 */
export function ResponsiveTableScroll({
  children,
  className,
  hintText = "Geser ke samping untuk melihat seluruh kolom",
}: ResponsiveTableScrollProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollState, setScrollState] = useState({
    hasOverflow: false,
    canScrollLeft: false,
    canScrollRight: false,
  });

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) {
      return;
    }
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    const hasOverflow = maxScrollLeft > 2;
    const canScrollLeft = hasOverflow && el.scrollLeft > 4;
    const canScrollRight = hasOverflow && el.scrollLeft < maxScrollLeft - 4;

    setScrollState((prev) =>
      prev.hasOverflow === hasOverflow &&
      prev.canScrollLeft === canScrollLeft &&
      prev.canScrollRight === canScrollRight
        ? prev
        : { hasOverflow, canScrollLeft, canScrollRight },
    );
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) {
      return;
    }

    updateScrollState();

    const observer = new ResizeObserver(updateScrollState);
    observer.observe(el);
    if (el.firstElementChild) {
      observer.observe(el.firstElementChild);
    }

    window.addEventListener("resize", updateScrollState, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState]);

  return (
    <div className={cn("relative", className)}>
      {scrollState.hasOverflow ? (
        <div
          aria-hidden="true"
          className="mb-2 flex items-center justify-end gap-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-400"
        >
          <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-brand-royal/70 dark:text-blue-400/80" />
          <span>{hintText}</span>
        </div>
      ) : null}

      <div className="relative">
        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          className="overflow-x-auto pb-1 touch-pan-x"
        >
          {children}
        </div>

        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-white via-white/75 to-transparent transition-opacity duration-200 dark:from-slate-900 dark:via-slate-900/75",
            scrollState.canScrollLeft ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white via-white/80 to-transparent transition-opacity duration-200 dark:from-slate-900 dark:via-slate-900/80",
            scrollState.canScrollRight ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
    </div>
  );
}
