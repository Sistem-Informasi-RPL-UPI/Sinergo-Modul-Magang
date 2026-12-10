"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Menghitung maxHeight dinamis untuk sticky side card di desktop (`lg+`)
 * agar bagian bawah card selalu menjaga jarak rapi (~32px) dari tepi bawah
 * layar baik saat awal dibuka maupun ketika sedang di-scroll.
 */
export function useAdaptiveStickyMaxHeight<T extends HTMLElement>(
  bottomGapPx = 32,
  stickyTopPx = 106,
  minBreakpointPx = 1024,
) {
  const ref = useRef<T | null>(null);
  const [maxHeightPx, setMaxHeightPx] = useState<number | null>(null);

  useEffect(() => {
    let rafId = 0;

    const updateHeight = () => {
      const el = ref.current;
      if (!el || window.innerWidth < minBreakpointPx) {
        setMaxHeightPx(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      const effectiveTop = Math.max(rect.top, stickyTopPx);
      const nextMaxHeight = Math.max(
        280,
        Math.round(window.innerHeight - effectiveTop - bottomGapPx),
      );
      setMaxHeightPx((prev) => (prev === nextMaxHeight ? prev : nextMaxHeight));
    };

    const scheduleUpdate = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
      rafId = requestAnimationFrame(updateHeight);
    };

    updateHeight();
    window.addEventListener("scroll", scheduleUpdate, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
      window.removeEventListener("scroll", scheduleUpdate, { capture: true });
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [bottomGapPx, minBreakpointPx, stickyTopPx]);

  return { ref, maxHeightPx };
}
