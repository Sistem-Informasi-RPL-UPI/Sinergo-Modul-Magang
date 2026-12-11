"use client";

import {
  Bookmark,
  Building2,
  Calendar,
  ChevronRight,
  Image as ImageIcon,
} from "lucide-react";
import { CompanyLogoBox } from "@/components/uis/company-logo-box";
import type { LowonganCardDto } from "@/features/lowongans/types/lowongan.type";
import { cn } from "@/utils/cn";

interface LowonganCardProps {
  lowongan: LowonganCardDto;
  isSaved: boolean;
  onOpenDetail: (id: string) => void;
  onToggleSave?: (id: string) => void;
}

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatDisplayDate(rawDate: string | null): string {
  if (!rawDate) {
    return "Terbuka";
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return rawDate;
  }
  return dateFormatter.format(parsed);
}

export function LowonganCard({
  lowongan,
  isSaved,
  onOpenDetail,
  onToggleSave,
}: LowonganCardProps) {
  const isDosen = lowongan.sumberLowongan === "BINAAN_DOSEN";
  const displayDate = formatDisplayDate(
    lowongan.batasTanggal ?? lowongan.tanggalPublikasi,
  );

  return (
    <article
      tabIndex={0}
      onClick={() => onOpenDetail(lowongan.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpenDetail(lowongan.id);
        }
      }}
      className="lowongan-card-smooth group flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-[20px] border border-slate-200/80 bg-white shadow-card transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#0300B7]/25 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0300B7] active:translate-y-0 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500/35"
    >
      <div
        className={cn(
          "relative flex flex-col items-start gap-2.5 overflow-hidden px-4 py-3.5",
          isDosen
            ? "bg-[linear-gradient(159.42deg,#F5B82E_0%,#FDE078_100%)]"
            : "bg-[linear-gradient(159.42deg,#0300B7_0%,#514EFF_100%)]",
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-7 -top-14 h-[130px] w-[130px] rounded-full border-[14px] border-white/[0.12] transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:scale-110"
        />

        <div className="relative z-10 flex w-full items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold leading-none transition-transform duration-300 ease-out group-hover:translate-x-0.5",
              isDosen
                ? "bg-[#0B2A4C]/10 text-[#664A00]"
                : "bg-[#F2F7FF]/95 text-[#0B2A4C]",
            )}
          >
            {isDosen ? "Binaan Dosen" : "Mitra Kampus"}
          </span>

          {onToggleSave ? (
            <button
              type="button"
              aria-pressed={isSaved}
              aria-label={
                isSaved
                  ? `Hapus ${lowongan.judulLowongan} dari daftar tersimpan`
                  : `Simpan lowongan ${lowongan.judulLowongan}`
              }
              title={isSaved ? "Hapus dari tersimpan" : "Simpan lowongan"}
              onClick={(event) => {
                event.stopPropagation();
                onToggleSave(lowongan.id);
              }}
              className={cn(
                "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-95 sm:h-9 sm:w-9",
                isSaved
                  ? isDosen
                    ? "bg-[#0B2A4C] text-[#FFCE55] shadow-xs"
                    : "bg-[#FFCE55] text-[#5E4600] shadow-xs"
                  : isDosen
                    ? "bg-[#0B2A4C]/10 text-[#664A00] hover:bg-[#0B2A4C]/20"
                    : "bg-white/20 text-white hover:bg-white/30",
              )}
            >
              <Bookmark
                className={cn("h-4 w-4", isSaved ? "fill-current" : "")}
                strokeWidth={2.1}
                aria-hidden="true"
              />
            </button>
          ) : null}
        </div>

        <CompanyLogoBox
          companyName={lowongan.namaInstansi}
          logoUrl={lowongan.logoUrl}
          size="sm"
          className="relative z-10 h-10 w-10 rounded-[11px] bg-white shadow-[0_6px_12px_rgba(0,0,50,0.12)] ring-0 transition-transform duration-300 ease-out group-hover:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#6D7890] dark:text-slate-400">
          <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{lowongan.namaInstansi}</span>
        </div>

        <h3 className="mt-1.5 line-clamp-1 font-heading text-[16px] font-semibold leading-snug text-[#14213D] transition-colors duration-200 group-hover:text-[#0300B7] dark:text-slate-100 dark:group-hover:text-blue-400">
          {lowongan.judulLowongan}
        </h3>
        <p className="mt-1 truncate text-[12px] font-normal text-[#71809B] dark:text-slate-400">
          {lowongan.posisiBidang}
        </p>

        <div className="mt-3.5 flex flex-wrap gap-1.5">
          <span className="rounded-[7px] bg-[#F2F5FF] px-2.5 py-1 text-[11px] font-semibold text-[#5F6A82] dark:bg-slate-800 dark:text-slate-200">
            {lowongan.lokasiModeKerja}
          </span>
          {lowongan.posterUrl ? (
            <span className="inline-flex items-center gap-1 rounded-[7px] bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-300">
              <ImageIcon className="h-3 w-3" aria-hidden="true" />
              <span>Poster</span>
            </span>
          ) : null}
          {isSaved ? (
            <span className="rounded-[7px] bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
              Tersimpan
            </span>
          ) : null}
        </div>

        <div className="mt-auto pt-3.5">
          <div className="flex items-center justify-between border-t border-[#E7EBF6] pt-3 dark:border-slate-800">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{displayDate}</span>
            </span>

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onOpenDetail(lowongan.id);
              }}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-0.5 rounded-lg px-2 -mr-2 text-[12px] font-bold text-[#0300B7] transition-colors duration-200 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              <span>Lihat detail</span>
              <ChevronRight
                className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-1"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
