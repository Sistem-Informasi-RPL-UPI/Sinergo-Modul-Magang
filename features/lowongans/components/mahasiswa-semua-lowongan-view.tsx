"use client";

import { Bookmark, ChevronRight } from "lucide-react";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BackButton } from "@/components/uis/back-button";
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
  { key: "SAVED", label: "Tersimpan" },
];

interface MahasiswaSemuaLowonganViewProps {
  initialSource?: LowonganSourceFilter;
}

export function MahasiswaSemuaLowonganView({
  initialSource = "ALL",
}: MahasiswaSemuaLowonganViewProps) {
  const { data: session } = useSession();
  const userBookmarkKey = session?.user?.id ?? "mahasiswa";

  const {
    selectedLowonganId,
    savedByUser,
    openDetailModal,
    closeDetailModal,
    toggleSavedLowongan,
  } = useLowonganFilterStore();

  const [sourceFilter, setSourceFilter] =
    useState<LowonganSourceFilter>(initialSource);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [toastState, setToastState] = useState<{
    message: string;
    showSavedAction: boolean;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string, showSavedAction = false) => {
    setToastState({ message, showSavedAction });
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastState(null);
    }, 4200);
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

  const isSavedTab = sourceFilter === "SAVED";

  const queryParams = useMemo(
    () => ({
      sumber:
        sourceFilter === "ALL" || isSavedTab ? undefined : sourceFilter,
      q: debouncedSearch || undefined,
      page: isSavedTab ? 1 : page,
      limit: isSavedTab ? 50 : ALL_VIEW_PAGE_SIZE,
    }),
    [sourceFilter, isSavedTab, debouncedSearch, page],
  );

  const { data, isLoading, isError, error, refetch } =
    useLowongansQuery(queryParams);

  const savedIds = savedByUser[userBookmarkKey] ?? [];
  const rawItems = data?.items ?? [];
  const items = isSavedTab
    ? rawItems.filter((item) => savedIds.includes(item.id))
    : rawItems;
  const pagination = isSavedTab ? undefined : data?.pagination;
  const totalMatching = isSavedTab
    ? items.length
    : (pagination?.totalItems ?? 0);

  const getTabCount = (tabKey: LowonganSourceFilter): number | null => {
    if (tabKey === "SAVED") {
      return savedIds.length;
    }
    if (!data?.sourceCounts) {
      return null;
    }
    if (tabKey === "ALL") return data.sourceCounts.semua;
    if (tabKey === "MITRA_KAMPUS") return data.sourceCounts.mitraKampus;
    return data.sourceCounts.binaanDosen;
  };

  const handleOpenSavedTab = () => {
    closeDetailModal();
    setSourceFilter("SAVED");
    setPage(1);
    setToastState(null);
  };

  const handleToggleSave = (id: string) => {
    const nowSaved = toggleSavedLowongan(userBookmarkKey, id);
    showToast(
      nowSaved
        ? "Lowongan disimpan ke daftar Tersimpan."
        : "Lowongan dihapus dari daftar Tersimpan.",
      nowSaved && !isSavedTab,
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
      <div className="flex flex-col items-start gap-4">
        <BackButton href="/mahasiswa" label="Kembali ke Beranda" />

        <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-heading text-[22px] font-medium leading-tight tracking-tight text-slate-900 sm:text-[26px] md:text-[28px] dark:text-white">
              Semua Lowongan Magang
            </h1>
            <p className="mt-1 text-[13.5px] text-slate-500 dark:text-slate-400">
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
              className="min-h-[44px] w-full rounded-full border border-brand-border bg-white pr-4 pl-10 text-base font-medium text-brand-ink shadow-xs outline-none transition focus:border-brand-royal sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400"
            />
          </div>
        </div>
      </div>

      <section aria-label="Daftar seluruh lowongan aktif" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Kategori sumber lowongan"
            className="notif-tabs-scroll flex w-full flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:w-auto sm:flex-wrap sm:gap-2.5 sm:overflow-visible sm:pb-0"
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
                    "inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all sm:min-h-[40px] sm:gap-2 sm:px-[18px] sm:py-2 sm:text-[13px]",
                    isActive
                      ? "bg-gradient-to-r from-brand-deep to-brand-royal text-white shadow-[0_4px_12px_rgba(11,19,184,0.22)]"
                      : "border border-brand-border bg-white text-brand-muted hover:border-brand-royal hover:text-brand-royal dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-400 dark:hover:text-blue-400",
                  )}
                >
                  <span>
                    {tab.key === "SAVED" ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Bookmark
                          className={cn(
                            "h-3.5 w-3.5",
                            isActive ? "fill-current" : "",
                          )}
                          aria-hidden="true"
                        />
                        <span>{tab.label}</span>
                      </span>
                    ) : (
                      tab.label
                    )}
                  </span>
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
            {isLoading
              ? "Memuat..."
              : isSavedTab
                ? `${totalMatching} lowongan tersimpan`
                : `${totalMatching} lowongan aktif`}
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
          isSavedTab ? (
            <EmptyStateCard
              icon="search"
              title="Belum ada lowongan tersimpan"
              description="Simpan lowongan yang menarik lewat ikon bookmark pada kartu atau tombol Simpan Lowongan di detail lowongan."
              action={
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="inline-flex items-center justify-center rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                >
                  Tampilkan Semua Lowongan
                </button>
              }
            />
          ) : (
            <EmptyStateCard
              icon="search"
              title="Lowongan tidak ditemukan"
              description="Tidak ada lowongan aktif yang sesuai dengan pencarian atau filter sumber yang dipilih."
              action={
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="inline-flex items-center justify-center rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                >
                  Tampilkan Semua Lowongan
                </button>
              }
            />
          )
        ) : (
          <>
            <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((item) => (
                <LowonganCard
                  key={item.id}
                  lowongan={item}
                  isSaved={savedIds.includes(item.id)}
                  onOpenDetail={openDetailModal}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>

            {pagination && pagination.totalPages > 1 ? (
              <div className="flex flex-col gap-3 rounded-2xl border border-brand-border/75 bg-white px-4 py-3.5 text-xs text-slate-600 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <span>
                  Halaman {pagination.page} dari {pagination.totalPages} (
                  {pagination.totalItems} lowongan aktif)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    className="min-h-[44px] flex-1 rounded-full border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:flex-none dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((prev) => prev + 1)}
                    className="min-h-[44px] flex-1 rounded-full border border-slate-200 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:flex-none dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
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
        onClose={closeDetailModal}
      />

      {toastState ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-[80] flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-brand-ink px-4 py-3 text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(0,0,0,0.24)] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:max-w-md sm:flex-nowrap dark:border dark:border-slate-700 dark:bg-slate-800"
        >
          <span className="leading-snug">{toastState.message}</span>
          {toastState.showSavedAction ? (
            <button
              type="button"
              onClick={handleOpenSavedTab}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full bg-[#FFCE55] px-3.5 py-1.5 text-[12px] font-bold text-[#5E4600] transition-colors hover:bg-[#F5C531]"
            >
              <span>Lihat tersimpan</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
