"use client";

import { Bookmark, ExternalLink, Info } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { CloseCrossIcon } from "@/components/layouts/nav-icons";
import { CompanyLogoBox } from "@/components/uis/company-logo-box";
import { ModalPortal } from "@/components/uis/modal-portal";
import { useLowonganDetailQuery } from "@/features/lowongans/hooks/use-lowongans";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";

interface LowonganDetailModalProps {
  lowonganId: string | null;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
}

const modalDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatModalDate(rawDate: string | null): string {
  if (!rawDate) {
    return "Fleksibel";
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return rawDate;
  }
  return modalDateFormatter.format(parsed);
}

function parseRequirementsLines(rawText: string): string[] {
  return rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

function resolveExternalUrl(rawValue: string | null | undefined): string | null {
  const trimmed = rawValue?.trim();
  if (!trimmed) {
    return null;
  }
  return /^https?:\/\/[^\s]+$/i.test(trimmed) ? trimmed : null;
}

export function LowonganDetailModal({
  lowonganId,
  isSaved,
  onToggleSave,
  onClose,
}: LowonganDetailModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const {
    data: detail,
    isLoading,
    isError,
    error,
    refetch,
  } = useLowonganDetailQuery(lowonganId);

  useEffect(() => {
    if (!lowonganId) {
      return;
    }

    closeButtonRef.current?.focus();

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

  const isDosen = detail?.sumberLowongan === "BINAAN_DOSEN";
  const requirementsList = detail
    ? parseRequirementsLines(detail.persyaratan)
    : [];
  const registrationUrl = detail
    ? (resolveExternalUrl(detail.tautanPendaftaran) ??
      resolveExternalUrl(detail.kontakInstansi))
    : null;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4 dark:bg-slate-950/75"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lowongan-modal-title"
        className="flex max-h-[92dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-[26px] rounded-b-none bg-white shadow-[0_24px_48px_rgba(15,23,42,0.22)] sm:max-h-[90dvh] sm:rounded-[24px] dark:border dark:border-slate-800 dark:bg-slate-900"
      >
        <div
          className={cn(
            "flex h-[76px] shrink-0 items-center justify-between px-5 sm:h-[88px] sm:items-start sm:px-[22px] sm:py-[18px]",
            isDosen
              ? "bg-gradient-to-br from-[#F5C531] to-[#FDE38A]"
              : "bg-gradient-to-br from-[#0912B5] to-[#2A3EFF]",
          )}
        >
          <span
            className={cn(
              "inline-block rounded-full px-3 py-1 text-[11px] font-bold",
              isDosen
                ? "bg-brand-ink/10 text-brand-ink"
                : "bg-white text-brand-ink",
            )}
          >
            {isLoading
              ? "Memuat..."
              : isDosen
                ? "Binaan Dosen"
                : "Mitra Kampus"}
          </span>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup detail lowongan"
            className={cn(
              "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors sm:-mr-2 sm:-mt-2 sm:h-11 sm:w-11",
              isDosen
                ? "bg-brand-ink/10 text-brand-ink hover:bg-brand-ink/20"
                : "bg-white/25 text-white hover:bg-white/35",
            )}
          >
            <CloseCrossIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
          {isLoading ? (
            <div className="space-y-4" role="status" aria-label="Memuat detail lowongan">
              <div className="flex items-center gap-3.5">
                <div className="h-[52px] w-[52px] animate-pulse rounded-[14px] bg-slate-200 dark:bg-slate-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-5 w-56 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
              <div className="h-24 w-full animate-pulse rounded-xl bg-brand-soft dark:bg-slate-800" />
              <div className="h-24 w-full animate-pulse rounded-xl bg-brand-soft dark:bg-slate-800" />
            </div>
          ) : isError || !detail ? (
            <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-center dark:border-rose-800/60 dark:bg-rose-950/60">
              <p className="text-sm font-bold text-[#991B1B] dark:text-rose-300">
                Gagal memuat detail lowongan
              </p>
              <p className="mt-1 text-[13px] text-[#7F1D1D] dark:text-rose-200">
                {getApiErrorMessage(
                  error,
                  "Terjadi kendala saat mengambil rincian lowongan.",
                )}
              </p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#B91C1C] px-5 py-2 text-[13px] font-bold text-white"
              >
                Coba lagi
              </button>
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-center gap-3.5">
                <CompanyLogoBox
                  companyName={detail.namaInstansi}
                  logoUrl={detail.logoUrl}
                  size="lg"
                />
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-brand-muted dark:text-slate-400">
                    {detail.namaInstansi}
                  </p>
                  <h2
                    id="lowongan-modal-title"
                    className="font-heading text-[20px] font-extrabold leading-snug text-brand-ink dark:text-slate-100"
                  >
                    {detail.judulLowongan}
                  </h2>
                  <p className="text-[13px] text-brand-muted dark:text-slate-400">
                    {detail.posisiBidang}
                  </p>
                </div>
              </div>

              <div className="mb-4 flex flex-wrap gap-2">
                <span className="rounded-[8px] bg-brand-soft px-2.5 py-1.5 text-[11.5px] font-semibold text-brand-muted dark:bg-slate-800 dark:text-slate-300">
                  {detail.lokasiModeKerja}
                </span>
                <span className="rounded-[8px] bg-brand-soft px-2.5 py-1.5 text-[11.5px] font-semibold text-brand-muted dark:bg-slate-800 dark:text-slate-300">
                  Batas: {formatModalDate(detail.batasTanggal)}
                </span>
              </div>

              {detail.posterUrl ? (
                <div className="mb-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                  <img
                    src={detail.posterUrl}
                    alt={`Poster ${detail.judulLowongan}`}
                    className="max-h-[360px] w-full object-contain"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-white px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900">
                    <span className="text-[11.5px] font-semibold text-brand-muted dark:text-slate-400">
                      Poster Informasi Lowongan
                    </span>
                    <a
                      href={detail.posterUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 text-[11.5px] font-bold text-brand-royal hover:underline dark:text-blue-400"
                    >
                      <span>Buka ukuran penuh</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ) : null}

              <div className="mb-4 grid grid-cols-1 gap-2.5 rounded-[14px] bg-brand-soft p-3.5 sm:grid-cols-2 dark:bg-slate-800/80">
                <div>
                  <span className="block text-[11px] font-semibold text-brand-muted dark:text-slate-400">
                    Kontak Instansi
                  </span>
                  <span className="text-[13px] font-bold text-brand-ink break-all dark:text-slate-100">
                    {detail.kontakInstansi}
                  </span>
                </div>
                {detail.dosenPj ? (
                  <div>
                    <span className="block text-[11px] font-semibold text-brand-muted dark:text-slate-400">
                      Dosen Penanggung Jawab
                    </span>
                    <span className="text-[13px] font-bold text-brand-ink dark:text-slate-100">
                      {detail.dosenPj.namaBergelar}
                    </span>
                  </div>
                ) : null}
                {registrationUrl ? (
                  <div className="sm:col-span-2">
                    <span className="block text-[11px] font-semibold text-brand-muted dark:text-slate-400">
                      Tautan Pendaftaran Mandiri
                    </span>
                    <a
                      href={registrationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 break-all text-[13px] font-bold text-brand-royal hover:underline dark:text-blue-400"
                    >
                      <span>{registrationUrl}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                ) : null}
              </div>

              <div className="mb-4">
                <h3 className="text-[13.5px] font-bold text-brand-ink dark:text-slate-100">
                  Deskripsi Pekerjaan
                </h3>
                <p className="mt-1.5 whitespace-pre-line text-[13px] leading-[1.6] text-brand-muted dark:text-slate-300">
                  {detail.deskripsi}
                </p>
              </div>

              <div className="mb-4">
                <h3 className="text-[13.5px] font-bold text-brand-ink dark:text-slate-100">
                  Kualifikasi
                </h3>
                {requirementsList.length > 1 ? (
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] leading-[1.55] text-brand-muted dark:text-slate-300">
                    {requirementsList.map((line, index) => (
                      <li key={index}>{line}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 whitespace-pre-line text-[13px] leading-[1.6] text-brand-muted dark:text-slate-300">
                    {detail.persyaratan}
                  </p>
                )}
              </div>

              <div className="mb-4 flex items-start gap-2.5 rounded-[14px] border border-blue-200/80 bg-blue-50/75 p-3.5 text-[12.5px] leading-relaxed text-slate-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-slate-300">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-royal dark:text-blue-400"
                  aria-hidden="true"
                />
                <p>
                  Pendaftaran dilakukan secara mandiri di luar portal melalui
                  tautan atau kontak instansi di atas. Setelah memperoleh{" "}
                  <strong className="font-semibold text-brand-ink dark:text-slate-100">
                    Letter of Acceptance (LOA)
                  </strong>
                  , silakan isi{" "}
                  <Link
                    href="/mahasiswa/pendataan"
                    onClick={onClose}
                    className="font-bold text-brand-royal underline underline-offset-2 hover:text-brand-deep dark:text-blue-400"
                  >
                    Pendataan Magang
                  </Link>
                  .
                </p>
              </div>
            </>
          )}
        </div>

        {!isLoading && !isError && detail ? (
          <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-slate-100 bg-white px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-6 sm:py-4 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => onToggleSave(detail.id)}
              aria-pressed={isSaved}
              className={cn(
                "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[13.5px] font-bold transition-colors sm:w-auto",
                isSaved
                  ? "bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A] dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60"
                  : "bg-brand-soft text-brand-ink hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700",
              )}
            >
              <Bookmark
                className={cn("h-4 w-4", isSaved ? "fill-current" : "")}
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <span>{isSaved ? "Tersimpan" : "Simpan Lowongan"}</span>
            </button>

            {registrationUrl && !detail.isExpired ? (
              <a
                href={registrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-deep to-brand-royal px-6 py-2.5 text-[13.5px] font-bold text-white transition-opacity hover:opacity-92 sm:w-auto"
              >
                <span>Daftar di Situs Mitra</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : detail.isExpired ? (
              <span className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-slate-400 px-6 py-2.5 text-[13.5px] font-bold text-white sm:w-auto dark:bg-slate-700">
                Periode Informasi Berakhir
              </span>
            ) : (
              <Link
                href="/mahasiswa/pendataan"
                onClick={onClose}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-deep to-brand-royal px-6 py-2.5 text-[13.5px] font-bold text-white transition-opacity hover:opacity-92 sm:w-auto"
              >
                Isi Pendataan Magang
              </Link>
            )}
          </div>
        ) : null}
      </div>
    </div>
    </ModalPortal>
  );
}
