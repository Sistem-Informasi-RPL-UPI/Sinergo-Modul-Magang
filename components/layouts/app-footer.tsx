"use client";

import { Info } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";

export function AppFooter() {
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isVisible = isPinnedOpen || isHovered;

  useEffect(() => {
    if (!isPinnedOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsPinnedOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsPinnedOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPinnedOpen]);

  return (
    <footer className="mt-auto px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-2 sm:px-5 md:px-6 md:pb-6">
      <div className="flex items-center justify-between gap-2.5 border-t border-slate-200/75 pt-3.5 text-[11px] leading-relaxed text-slate-400 sm:gap-3 sm:pt-4 sm:text-[11.5px] dark:border-slate-800/80 dark:text-slate-500">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="flex shrink-0 items-center">
            <Image
              src="/assets/images/upi-logo-light.png"
              alt="Universitas Pendidikan Indonesia"
              width={150}
              height={32}
              unoptimized
              className="h-[15px] w-auto object-contain opacity-85 transition-opacity hover:opacity-100 sm:h-[18px] dark:hidden"
            />
            <Image
              src="/assets/images/upi-logo-dark.png"
              alt="Universitas Pendidikan Indonesia"
              width={150}
              height={32}
              unoptimized
              className="hidden h-[15px] w-auto object-contain opacity-90 transition-opacity hover:opacity-100 sm:h-[18px] dark:block"
            />
          </div>
          <span
            aria-hidden="true"
            className="h-3.5 w-px shrink-0 bg-slate-200 dark:bg-slate-800"
          />
          <p className="min-w-0 truncate">
            <span className="sm:hidden">
              &copy; {new Date().getFullYear()} Prodi RPL &middot; UPI
            </span>
            <span className="hidden sm:inline">
              &copy; {new Date().getFullYear()} Prodi Rekayasa Perangkat Lunak
              &middot; Universitas Pendidikan Indonesia
            </span>
          </p>
        </div>

        <div
          ref={containerRef}
          className="relative shrink-0"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <button
            type="button"
            onClick={() => setIsPinnedOpen((prev) => !prev)}
            aria-label="Informasi tim pengembang"
            aria-expanded={isVisible}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-200 sm:h-7 sm:w-7",
              isVisible
                ? "border-[#0300B7]/35 bg-[#F2F5FF] text-[#0300B7] ring-2 ring-[#0300B7]/10 dark:border-blue-400/50 dark:bg-blue-950/60 dark:text-blue-400 dark:ring-blue-500/20"
                : "border-slate-200/85 bg-white text-slate-400 hover:border-[#0300B7]/35 hover:text-[#0300B7] dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-blue-400/50 dark:hover:text-blue-400",
            )}
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {isVisible ? (
            <div
              role="tooltip"
              className="popover-enter absolute bottom-full right-0 z-40 mb-2.5 w-[340px] max-w-[calc(100vw-2.5rem)] rounded-[18px] border border-slate-200/85 bg-white p-3.5 text-left shadow-[0_14px_32px_rgba(15,23,42,0.12)] sm:w-[360px] dark:border-slate-800 dark:bg-slate-900 dark:shadow-slate-950/75"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#0300B7] dark:text-blue-400">
                Tim Pengembang
              </p>
              <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <li className="rounded-xl bg-[#F6F8FF] p-2.5 dark:bg-slate-800/70">
                  <p className="text-[11.5px] font-bold leading-snug text-[#14213D] dark:text-slate-100">
                    Mohamad Firdiansyah
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-[#71809B] dark:text-slate-400">
                    Fullstack &middot; UI/UX Driven
                  </p>
                </li>
                <li className="rounded-xl bg-[#F6F8FF] p-2.5 dark:bg-slate-800/70">
                  <p className="text-[11.5px] font-bold leading-snug text-[#14213D] dark:text-slate-100">
                    Ikbal Miftahudin
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-[#71809B] dark:text-slate-400">
                    Fullstack &middot; Backend
                  </p>
                </li>
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
