"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { LowonganCard } from "@/features/lowongans/components/lowongan-card";
import { LowonganDetailModal } from "@/features/lowongans/components/lowongan-detail-modal";
import { useLowongansQuery } from "@/features/lowongans/hooks/use-lowongans";
import { getApiErrorMessage } from "@/libs/axios";
import {
  useLowonganFilterStore,
  type LowonganSourceFilter,
} from "@/stores/use-lowongan-filter-store";
import { cn } from "@/utils/cn";

const ALL_VIEW_PAGE_SIZE = 24;

const FILTER_TABS: ReadonlyArray<{
  key: LowonganSourceFilter;
  label: string;
}> = [
  { key: "ALL", label: "Semua" },
  { key: "MITRA_KAMPUS", label: "Mitra Kampus" },
  { key: "BINAAN_DOSEN", label: "Tawaran Dosen" },
];

export function MahasiswaSemuaLowonganView() {
  const { data: session } = useSession();
  const userBookmarkKey = session?.user?.id ?? "mahasiswa";

  const {
    selectedLowonganId,
    savedByUser,
    openDetailModal,
    closeDetailModal,
    toggleSavedLowongan,
  } = useLowonganFilterStore();

  const [sourceFilter, setSourceFilter] = useState<LowonganSourceFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = useMemo(
    () => ({
      sumber: sourceFilter === "ALL" ? undefined : sourceFilter,
      q: debouncedSearch || undefined,
      page,
      limit: ALL_VIEW_PAGE_SIZE,
    }),
    [sourceFilter, debouncedSearch, page],
  );

  const { data, isLoading, isError, error, refetch } =
    useLowongansQuery(queryParams);

  const savedIds = savedByUser[userBookmarkKey] ?? [];
  const items = data?.items ?? [];
  const pagination = data?.pagination;
  const totalMatching = pagination?.totalItems ?? 0;

  const getTabCount = (tabKey: LowonganSourceFilter): number | null => {
    if (!data?.sourceCounts) {
      return null;
    }
    if (tabKey === "ALL") return data.sourceCounts.semua;
    if (tabKey === "MITRA_KAMPUS") return data.sourceCounts.mitraKampus;
    return data.sourceCounts.binaanDosen;
  };

  const handleToggleSave = (id: string) => {
    const nowSaved = toggleSavedLowongan(userBookmarkKey, id);
    showToast(
      nowSaved
        ? "Lowongan disimpan ke daftar favorit."
        : "Lowongan dihapus dari daftar simpan.",
    );
  };

  const handleResetAllFilters = () => {
    setSourceFilter("ALL");
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link
          href="/mahasiswa"
          className="inline-flex min-h-[44px] items-center gap-2 text-[13px] font-bold text-brand-royal hover:underline dark:text-blue-400"
        >
          <span aria-hidden="true">&larr;</span>
          <span>Kembali ke Beranda</span>
        </Link>

        <div className="mt-1 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="mb-1 block text-[11px] font-extrabold tracking-[0.08em] text-brand-royal uppercase dark:text-blue-400">
              Katalog Lengkap
            </span>
            <h1 className="font-heading text-[28px] font-extrabold tracking-[-0.02em] text-brand-ink dark:text-slate-100">
              Semua Lowongan Magang
            </h1>
            <p className="mt-0.5 text-[13.5px] text-brand-muted dark:text-slate-400">
              Telusuri seluruh peluang magang aktif dari mitra kampus dan
              tawaran dosen.
            </p>
          </div>

          <div className="relative w-full shrink-0 sm:w-72">
            <svg
              viewBox="0 0 24 24"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-4.35-4.35"
              />
            </svg>
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari posisi atau perusahaan..."
              aria-label="Cari posisi atau perusahaan"
              className="min-h-[44px] w-full rounded-full border border-brand-border bg-white pr-4 pl-10 text-xs font-medium text-brand-ink shadow-xs outline-none transition focus:border-brand-royal dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400"
            />
          </div>
        </div>
      </div>

      <section aria-label="Daftar seluruh lowongan aktif" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Kategori sumber lowongan"
            className="flex flex-wrap items-center gap-2.5"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = sourceFilter === tab.key;
              const count = getTabCount(tab.key);

              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setSourceFilter(tab.key);
                    setPage(1);
                  }}
                  className={cn(
                    "inline-flex min-h-[44px] items-center gap-2 rounded-full px-[18px] py-2 text-[13px] font-semibold transition-all",
                    isActive
                      ? "bg-gradient-to-r from-brand-deep to-brand-royal text-white shadow-[0_4px_12px_rgba(11,19,184,0.22)]"
                      : "border border-brand-border bg-white text-brand-muted hover:border-brand-royal hover:text-brand-royal dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-400 dark:hover:text-blue-400",
                  )}
                >
                  <span>{tab.label}</span>
                  {count !== null ? (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-bold",
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-brand-soft text-brand-ink dark:bg-slate-800 dark:text-slate-200",
                      )}
                    >
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <span className="text-[12.5px] font-semibold text-brand-muted dark:text-slate-400">
            {isLoading ? "Memuat..." : `${totalMatching} lowongan aktif`}
          </span>
        </div>

        {isLoading ? (
          <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <LoadingStateCard
                key={index}
                title="Memuat kartu lowongan"
                rows={2}
                className="p-4"
              />
            ))}
          </div>
        ) : isError ? (
          <ErrorStateCard
            title="Gagal memuat daftar lowongan"
            message={getApiErrorMessage(
              error,
              "Terjadi kesalahan saat mengambil seluruh katalog lowongan aktif.",
            )}
            onRetry={() => void refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyStateCard
            title="Lowongan tidak ditemukan"
            description="Tidak ada lowongan aktif yang sesuai dengan pencarian atau filter sumber yang dipilih."
            action={
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-gradient-to-r from-brand-deep to-brand-royal px-6 py-2.5 text-[13.5px] font-bold text-white shadow-nav-active transition-opacity hover:opacity-92"
              >
                Tampilkan Semua Lowongan
              </button>
            }
          />
        ) : (
          <>
            <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((item) => (
                <LowonganCard
                  key={item.id}
                  lowongan={item}
                  isSaved={savedIds.includes(item.id)}
                  onOpenDetail={openDetailModal}
                />
              ))}
            </div>

            {pagination && pagination.totalPages > 1 ? (
              <div className="flex items-center justify-between rounded-2xl border border-brand-border/75 bg-white px-5 py-3.5 text-xs text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <span>
                  Halaman {pagination.page} dari {pagination.totalPages} (
                  {pagination.totalItems} lowongan aktif)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    className="min-h-[40px] rounded-full border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((prev) => prev + 1)}
                    className="min-h-[40px] rounded-full border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </section>

      <LowonganDetailModal
        key={selectedLowonganId ?? "closed"}
        lowonganId={selectedLowonganId}
        isSaved={
          selectedLowonganId ? savedIds.includes(selectedLowonganId) : false
        }
        onToggleSave={handleToggleSave}
        onAppliedSuccess={(msg) => showToast(msg)}
        onClose={closeDetailModal}
      />

      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-[80] max-w-sm rounded-[14px] bg-brand-ink px-[18px] py-3 text-[13px] font-semibold text-white shadow-[0_10px_25px_rgba(0,0,0,0.2)] dark:border dark:border-slate-700 dark:bg-slate-800"
        >
          {toastMessage}
        </div>
      ) : null}
    </div>
  );
}
