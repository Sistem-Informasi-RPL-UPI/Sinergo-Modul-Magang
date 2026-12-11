"use client";

import { Bookmark, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { SectionHeader } from "@/components/uis/section-header";
import { HeroSearchBanner } from "@/features/lowongans/components/hero-search-banner";
import { LowonganCard } from "@/features/lowongans/components/lowongan-card";
import { LowonganDetailModal } from "@/features/lowongans/components/lowongan-detail-modal";
import { useLowongansQuery } from "@/features/lowongans/hooks/use-lowongans";
import { getApiErrorMessage } from "@/libs/axios";
import {
  useLowonganFilterStore,
  type LowonganSourceFilter,
} from "@/stores/use-lowongan-filter-store";
import { cn } from "@/utils/cn";

const BERANDA_MAX_CARDS = 6;

const FILTER_TABS: ReadonlyArray<{
  key: LowonganSourceFilter;
  label: string;
}> = [
  { key: "ALL", label: "Semua" },
  { key: "MITRA_KAMPUS", label: "Mitra Kampus" },
  { key: "BINAAN_DOSEN", label: "Tawaran Dosen" },
  { key: "SAVED", label: "Tersimpan" },
];

export function MahasiswaBerandaView() {
  const { data: session } = useSession();
  const userBookmarkKey = session?.user?.id ?? "mahasiswa";

  const {
    activeSource,
    searchInput,
    appliedSearch,
    selectedLowonganId,
    savedByUser,
    setActiveSource,
    setSearchInput,
    submitSearch,
    clearSearch,
    resetFilters,
    openDetailModal,
    closeDetailModal,
    toggleSavedLowongan,
  } = useLowonganFilterStore();

  const [toastState, setToastState] = useState<{
    message: string;
    showSavedAction: boolean;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jobsHeadingRef = useRef<HTMLHeadingElement | null>(null);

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

  const isSavedTab = activeSource === "SAVED";

  const queryParams = {
    sumber:
      activeSource === "ALL" || isSavedTab ? undefined : activeSource,
    q: appliedSearch || undefined,
    page: 1,
    limit: isSavedTab ? 50 : BERANDA_MAX_CARDS,
  };

  const { data, isLoading, isError, error, refetch } =
    useLowongansQuery(queryParams);

  const savedIds = savedByUser[userBookmarkKey] ?? [];
  const rawItems = data?.items ?? [];
  const items = isSavedTab
    ? rawItems.filter((item) => savedIds.includes(item.id))
    : rawItems.slice(0, BERANDA_MAX_CARDS);
  const totalMatching = isSavedTab
    ? items.length
    : (data?.pagination.totalItems ?? 0);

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
    setActiveSource("SAVED");
    setToastState(null);
    jobsHeadingRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleHeroSearchSubmit = () => {
    submitSearch();
    jobsHeadingRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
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

  return (
    <div className="flex flex-col gap-6">
      <HeroSearchBanner
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        onSearchClear={clearSearch}
        onSearchSubmit={handleHeroSearchSubmit}
      />

      <section aria-labelledby="jobs-heading" className="flex flex-col gap-4">
        <SectionHeader
          eyebrow="PELUANG TERBARU"
          title="Lowongan untukmu"
          description={`Menampilkan maksimal ${BERANDA_MAX_CARDS} rekomendasi terbaru. Klik Lihat semua untuk membuka seluruh katalog lowongan.`}
          headingId="jobs-heading"
          headingRef={jobsHeadingRef}
          action={
            <Link
              href="/mahasiswa/lowongans"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-full px-3.5 py-2 text-[13.5px] font-bold text-brand-royal transition-colors hover:bg-brand-royal/10 dark:text-blue-400 dark:hover:bg-blue-500/10"
            >
              <span>Lihat semua</span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </Link>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Kategori sumber lowongan"
            className="notif-tabs-scroll flex w-full flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:w-auto sm:flex-wrap sm:gap-2.5 sm:overflow-visible sm:pb-0"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = activeSource === tab.key;
              const count = getTabCount(tab.key);

              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveSource(tab.key)}
                  className={cn(
                    "inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors duration-300 sm:min-h-[40px] sm:gap-2 sm:px-[18px] sm:py-2 sm:text-[13px]",
                    isActive
                      ? "border-transparent bg-gradient-to-r from-brand-deep to-brand-royal text-white shadow-[0_4px_12px_rgba(11,19,184,0.22)] dark:from-blue-600 dark:to-blue-600 dark:text-slate-100"
                      : "border-brand-border bg-white text-brand-muted hover:border-brand-royal hover:text-brand-royal dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400",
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
                          : "bg-brand-soft text-brand-ink dark:bg-slate-700 dark:text-slate-200",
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
                ? `Menampilkan ${items.length} lowongan tersimpan`
                : `Menampilkan ${items.length} dari ${totalMatching} lowongan aktif`}
          </span>
        </div>

        {isLoading ? (
          <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: BERANDA_MAX_CARDS }).map((_, index) => (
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
              "Terjadi kesalahan saat mengambil katalog lowongan aktif.",
            )}
            onRetry={() => void refetch()}
          />
        ) : items.length === 0 ? (
          isSavedTab ? (
            <EmptyStateCard
              icon="search"
              title="Belum ada lowongan tersimpan"
              description="Klik ikon bookmark pada kartu atau tombol Simpan Lowongan di detail lowongan agar mudah ditemukan kembali."
              action={
                <button
                  type="button"
                  onClick={() => setActiveSource("ALL")}
                  className="inline-flex items-center justify-center rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                >
                  Jelajahi Semua Lowongan
                </button>
              }
            />
          ) : (
            <EmptyStateCard
              icon="search"
              title="Lowongan tidak ditemukan"
              description="Coba gunakan kata kunci lain atau atur ulang filter sumber lowongan."
              action={
                <button
                  type="button"
                  onClick={() => resetFilters()}
                  className="inline-flex items-center justify-center rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                >
                  Reset Filter Pencarian
                </button>
              }
            />
          )
        ) : (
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
