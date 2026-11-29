"use client";

import { CompanyLogoBox } from "@/components/uis/company-logo-box";
import type { LowonganCardDto } from "@/features/lowongans/types/lowongan.type";
import { cn } from "@/utils/cn";

interface LowonganCardProps {
  lowongan: LowonganCardDto;
  isSaved: boolean;
  onOpenDetail: (id: string) => void;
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
}: LowonganCardProps) {
  const isDosen = lowongan.sumberLowongan === "BINAAN_DOSEN";
  const displayDate = formatDisplayDate(
    lowongan.batasTanggal ?? lowongan.tanggalPublikasi,
  );

  return (
    <article className="flex flex-col overflow-hidden rounded-[20px] border border-brand-border/75 bg-white shadow-card transition-all duration-200 hover:-translate-y-1 hover:shadow-card-hover">
      <div
        className={cn(
          "relative h-[86px] px-4 py-3.5",
          isDosen
            ? "bg-gradient-to-br from-[#F5C531] to-[#FDE38A]"
            : "bg-gradient-to-br from-[#0912B5] to-[#2A3EFF]",
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-4 h-[90px] w-[90px] rounded-full border-[18px] border-white/15"
        />

        <span
          className={cn(
            "relative z-10 inline-block rounded-full px-[11px] py-1 text-[11px] font-bold",
            isDosen
              ? "bg-brand-ink/10 text-brand-ink"
              : "bg-white text-brand-ink",
          )}
        >
          {isDosen ? "Binaan Dosen" : "Mitra Kampus"}
        </span>

        <CompanyLogoBox
          companyName={lowongan.namaInstansi}
          logoUrl={lowongan.logoUrl}
          size="md"
          className="absolute -bottom-[18px] left-4 z-10 shadow-[0_4px_12px_rgba(15,23,42,0.12)]"
        />
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-7">
        <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-brand-muted">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3.5 w-3.5 shrink-0"
            aria-hidden="true"
          >
            <rect x="4" y="2" width="16" height="20" rx="2" />
            <path d="M9 22v-4h6v4" />
            <path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
          </svg>
          <span className="truncate">{lowongan.namaInstansi}</span>
        </div>

        <h3 className="font-heading line-clamp-1 text-[15.5px] font-extrabold leading-[1.3] text-brand-ink">
          {lowongan.judulLowongan}
        </h3>
        <p className="mb-3.5 mt-1 truncate text-[12.5px] font-medium text-brand-muted">
          {lowongan.posisiBidang}
        </p>

        <div className="mb-4 flex flex-wrap gap-1.5">
          <span className="rounded-[8px] bg-brand-soft px-2.5 py-[5px] text-[11px] font-semibold text-brand-muted">
            {lowongan.lokasiModeKerja}
          </span>
          <span className="rounded-[8px] bg-brand-soft px-2.5 py-[5px] text-[11px] font-semibold text-brand-muted">
            {lowongan.jumlahPelamar} pelamar
          </span>
          {lowongan.sudahMelamar ? (
            <span className="rounded-[8px] bg-[#D1FAE5] px-2.5 py-[5px] text-[11px] font-bold text-[#047857]">
              Dilamar
            </span>
          ) : isSaved ? (
            <span className="rounded-[8px] bg-[#FEF3C7] px-2.5 py-[5px] text-[11px] font-bold text-[#92400E]">
              Tersimpan
            </span>
          ) : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-brand-muted">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-[13px] w-[13px] shrink-0"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>{displayDate}</span>
          </span>

          <button
            type="button"
            onClick={() => onOpenDetail(lowongan.id)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] font-bold text-brand-royal transition-colors hover:bg-brand-soft"
          >
            <span>Lihat detail</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
              aria-hidden="true"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}
