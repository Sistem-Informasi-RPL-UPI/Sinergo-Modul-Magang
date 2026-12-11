"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { ModalPortal } from "@/components/uis/modal-portal";
import { ErrorStateCard, LoadingStateCard } from "@/components/uis/page-state";
import { apiClient, getApiErrorMessage } from "@/libs/axios";
import type { ApiResponse } from "@/types";

interface PelamarLowonganResponse {
  lowongan: {
    id: string;
    judulLowongan: string;
    namaInstansi: string;
    posisiBidang: string;
    jumlahPelamar: number;
  };
  pelamars: Array<{
    id: string;
    tanggalMinat: string;
    mahasiswa: {
      id: string;
      nim: string;
      nama: string;
      email: string;
      prodi: string;
      angkatan: number;
    };
  }>;
}

interface PelamarLowonganModalProps {
  lowonganId: string | null;
  onClose: () => void;
}

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function PelamarLowonganModal({
  lowonganId,
  onClose,
}: PelamarLowonganModalProps) {
  const query = useQuery({
    queryKey: ["lowongans", "pelamars", lowonganId ?? ""],
    queryFn: async () => {
      const { data } = await apiClient.get<
        ApiResponse<PelamarLowonganResponse>
      >(`/lowongans/${lowonganId}/pelamars`);
      return data.data;
    },
    enabled: Boolean(lowonganId),
  });

  useEffect(() => {
    if (!lowonganId) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lowonganId, onClose]);

  if (!lowonganId) {
    return null;
  }

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4 dark:bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pelamar-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[26px] rounded-b-none border border-brand-border bg-white shadow-modal sm:max-h-[85dvh] sm:rounded-[24px] dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-5 dark:border-slate-800">
          <div className="min-w-0 flex-1">
            <h2
              id="pelamar-modal-title"
              className="font-heading text-lg font-bold text-brand-ink dark:text-slate-100"
            >
              Daftar Pelamar Lowongan
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
              {query.data
                ? `${query.data.lowongan.judulLowongan} · ${query.data.lowongan.namaInstansi} (${query.data.lowongan.jumlahPelamar} pelamar)`
                : "Memuat informasi lowongan..."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar pelamar"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
          {query.isLoading ? (
            <LoadingStateCard title="Memuat daftar mahasiswa pelamar..." />
          ) : query.isError ? (
            <ErrorStateCard
              message={getApiErrorMessage(
                query.error,
                "Gagal memuat daftar pelamar lowongan.",
              )}
              onRetry={() => void query.refetch()}
            />
          ) : !query.data || query.data.pelamars.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              Belum ada mahasiswa yang melamar pada lowongan ini.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {query.data.pelamars.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col items-start gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-bold text-brand-ink dark:text-slate-100">
                      {item.mahasiswa.nama}
                    </p>
                    <p className="break-words text-xs text-brand-muted dark:text-slate-400">
                      NIM {item.mahasiswa.nim} · Angkatan{" "}
                      {item.mahasiswa.angkatan} ·{" "}
                      <span className="break-all">{item.mahasiswa.email}</span>
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#EEF2FF] px-3 py-1 text-[11px] font-semibold text-[#09198F] dark:bg-blue-950/60 dark:text-blue-300">
                    Melamar:{" "}
                    {dateFormatter.format(new Date(item.tanggalMinat))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}
