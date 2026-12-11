"use client";

import { useEffect, useRef } from "react";
import { CloseCrossIcon } from "@/components/layouts/nav-icons";
import { ModalPortal } from "@/components/uis/modal-portal";
import type { MasterMataKuliahDto } from "@/features/masters/types/master.type";
import { cn } from "@/utils/cn";

interface PendataanMkPickerModalProps {
  isOpen: boolean;
  courses: MasterMataKuliahDto[];
  selectedIds: string[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onToggleCourse: (courseId: string) => void;
  onClose: () => void;
}

export function PendataanMkPickerModal({
  isOpen,
  courses,
  selectedIds,
  searchQuery,
  onSearchChange,
  onToggleCourse,
  onClose,
}: PendataanMkPickerModalProps) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (window.matchMedia("(min-width: 640px)").matches) {
      searchInputRef.current?.focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCourses = courses.filter(
    (mk) =>
      !normalizedQuery ||
      mk.kodeMk.toLowerCase().includes(normalizedQuery) ||
      mk.namaMk.toLowerCase().includes(normalizedQuery) ||
      mk.dosenPengampu.namaBergelar.toLowerCase().includes(normalizedQuery),
  );

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[65] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4 dark:bg-slate-950/75"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mk-picker-title"
        className="flex max-h-[90dvh] w-full max-w-[600px] flex-col overflow-hidden rounded-t-[26px] rounded-b-none bg-white shadow-[0_24px_48px_rgba(15,23,42,0.22)] sm:max-h-[85dvh] sm:rounded-[24px] dark:border dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 bg-gradient-to-r from-brand-deep to-brand-bright px-5 py-4 text-white sm:px-6 sm:py-5">
          <div>
            <h3
              id="mk-picker-title"
              className="font-heading text-[19px] font-extrabold"
            >
              Pilih Mata Kuliah Konversi
            </h3>
            <p className="mt-0.5 text-[12.5px] text-white/85">
              Pilih mata kuliah kurikulum RPL yang relevan dengan aktivitas
              magang Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemilih mata kuliah"
            className="inline-flex h-11 w-11 -mr-2 -mt-1 shrink-0 items-center justify-center rounded-full bg-white/20 text-white transition-colors hover:bg-white/30"
          >
            <CloseCrossIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-100 px-4 py-3.5 sm:px-6 dark:border-slate-800">
          <label htmlFor="mk-picker-search" className="sr-only">
            Cari kode atau nama mata kuliah
          </label>
          <input
            ref={searchInputRef}
            id="mk-picker-search"
            type="text"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Cari kode MK, nama mata kuliah, atau dosen pengampu..."
            className="w-full rounded-[14px] border border-brand-border bg-brand-page px-4 py-2.5 text-base text-brand-ink outline-none focus:border-brand-royal sm:text-[13px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-500"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          {filteredCourses.length === 0 ? (
            <p className="py-8 text-center text-[13.5px] text-brand-muted dark:text-slate-400">
              Tidak ada mata kuliah konversi yang cocok dengan pencarian Anda.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {filteredCourses.map((mk) => {
                const isSelected = selectedIds.includes(mk.id);
                const maxReached = !isSelected && selectedIds.length >= 12;

                return (
                  <li key={mk.id}>
                    <button
                      type="button"
                      disabled={maxReached}
                      onClick={() => onToggleCourse(mk.id)}
                      className={cn(
                        "flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[14px] border px-4 py-3 text-left transition-all",
                        isSelected
                          ? "border-brand-royal bg-brand-soft/80 dark:border-blue-500 dark:bg-blue-950/50"
                          : "border-brand-border bg-white hover:border-brand-royal/60 hover:bg-brand-soft/40 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-blue-500/60 dark:hover:bg-slate-800",
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-[13.5px] font-extrabold text-brand-ink dark:text-slate-100">
                            {mk.kodeMk}
                          </span>
                          <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold text-brand-royal dark:bg-blue-950/60 dark:text-blue-400">
                            {mk.sks} SKS
                          </span>
                        </div>
                        <p className="mt-0.5 text-[13px] font-semibold text-brand-ink dark:text-slate-100">
                          {mk.namaMk}
                        </p>
                        <p className="text-[11.5px] text-brand-muted dark:text-slate-400">
                          Pengampu: {mk.dosenPengampu.namaBergelar}
                        </p>
                      </div>

                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center rounded-full px-3 py-1 text-[11.5px] font-bold",
                          isSelected
                            ? "bg-brand-royal text-white dark:bg-blue-600"
                            : "border border-brand-border bg-white text-brand-ink dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200",
                        )}
                      >
                        {isSelected ? "Dipilih ✓" : "+ Pilih"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 px-4 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-4 dark:border-slate-800">
          <span className="text-[12.5px] font-semibold text-brand-muted dark:text-slate-400">
            {selectedIds.length} mata kuliah dipilih
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-gradient-to-r from-brand-deep to-brand-royal px-6 py-2.5 text-[13px] font-bold text-white shadow-nav-active"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}
