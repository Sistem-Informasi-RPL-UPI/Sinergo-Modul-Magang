"use client";

import Image from "next/image";
import type { FormEvent } from "react";

interface HeroSearchBannerProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchClear: () => void;
  onSearchSubmit: () => void;
}

export function HeroSearchBanner({
  searchValue,
  onSearchChange,
  onSearchClear,
  onSearchSubmit,
}: HeroSearchBannerProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearchSubmit();
  };

  return (
    <section
      aria-label="Pencarian Lowongan Magang"
      className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#0000A6] via-[#0B16BF] to-[#233DFF] px-6 py-7 text-white shadow-[0_14px_32px_rgba(0,0,168,0.18)] md:flex-row md:items-center md:px-10 md:py-9"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-[120px] right-20 h-[460px] w-[460px] rounded-full border-[56px] border-white/5" />
        <div className="absolute -bottom-[140px] -right-[60px] h-[320px] w-[320px] rounded-full border-[56px] border-white/5" />
      </div>

      <div className="relative z-10 w-full max-w-[560px]">
        <div className="mb-[18px] inline-flex items-center gap-2 rounded-full bg-brand-gold px-3.5 py-1.5 text-[12px] font-bold text-brand-ink">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3.5 w-3.5"
            aria-hidden="true"
          >
            <rect x="2" y="7" width="20" height="14" rx="2" />
            <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
          </svg>
          <span>Portal Magang Terpadu</span>
        </div>

        <h1 className="font-heading text-[28px] font-extrabold leading-[1.15] tracking-[-0.025em] sm:text-[34px] xl:text-[38px]">
          Mulai langkah menuju
          <br />
          <span className="text-brand-gold">karier impianmu.</span>
        </h1>

        <p className="mt-3 text-[14px] leading-relaxed text-white/90">
          Temukan peluang, catat progres, dan tuntaskan program magang dalam
          satu tempat.
        </p>

        <form
          onSubmit={handleSubmit}
          role="search"
          className="mt-6 flex max-w-[490px] flex-wrap items-center gap-2 rounded-[18px] bg-white p-2 shadow-[0_8px_24px_rgba(0,0,0,0.12)] sm:flex-nowrap sm:rounded-full sm:py-1.5 sm:pl-[18px] sm:pr-1.5"
        >
          <span
            aria-hidden="true"
            className="inline-flex shrink-0 items-center text-brand-muted"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-[18px] w-[18px]"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>

          <label htmlFor="beranda-search-input" className="sr-only">
            Cari posisi atau perusahaan
          </label>
          <input
            id="beranda-search-input"
            type="text"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Cari posisi atau perusahaan..."
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent py-1.5 text-[13.5px] text-brand-ink outline-none placeholder:text-brand-muted"
          />

          {searchValue ? (
            <button
              type="button"
              onClick={onSearchClear}
              aria-label="Hapus kata kunci pencarian"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[18px] font-bold text-brand-muted transition-colors hover:bg-slate-200 hover:text-brand-ink"
            >
              &times;
            </button>
          ) : null}

          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-brand-gold px-[22px] py-2.5 text-[13px] font-bold text-brand-ink transition-colors hover:bg-brand-goldHover active:scale-[0.98] sm:w-auto"
          >
            Cari lowongan
          </button>
        </form>
      </div>

      <div
        aria-hidden="true"
        className="relative z-10 hidden h-[230px] w-[280px] shrink-0 items-end justify-end self-end md:flex lg:w-[310px]"
      >
        <div className="absolute bottom-4 left-6 h-[148px] w-[140px] rounded-[18px] bg-white/95 p-3.5 shadow-lg">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#93C5FD]" />
            <span className="h-2 w-2 rounded-full bg-[#93C5FD]" />
            <span className="h-2 w-2 rounded-full bg-[#93C5FD]" />
          </div>
          <div className="mt-4 flex items-center gap-2.5">
            <span className="h-6 w-6 rounded-[7px] bg-[#DBEAFE]" />
            <div className="flex-1 space-y-1.5">
              <div className="h-2 w-full rounded bg-slate-200" />
              <div className="h-1.5 w-3/4 rounded bg-slate-100" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2.5">
            <span className="h-6 w-6 rounded-[7px] bg-[#DBEAFE]" />
            <div className="flex-1 space-y-1.5">
              <div className="h-2 w-full rounded bg-slate-200" />
              <div className="h-1.5 w-4/5 rounded bg-slate-100" />
            </div>
          </div>
          <div className="ml-auto mt-3.5 h-4 w-16 rounded-full bg-brand-royal" />
        </div>

        <div className="absolute bottom-8 left-1 flex h-10 w-10 items-center justify-center rounded-[12px] bg-brand-gold text-brand-ink shadow-md">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>

        <div className="absolute right-0 top-1 flex h-10 w-10 rotate-12 items-center justify-center rounded-[13px] bg-[#7DD3FC]/90 text-brand-ink shadow-md">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
          >
            <rect x="2" y="7" width="20" height="14" rx="2" />
            <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
          </svg>
        </div>

        <Image
          src="/assets/images/maskot.png"
          alt="Maskot SI RPL UPI Portal Magang"
          width={215}
          height={260}
          priority
          className="relative z-10 h-[230px] w-auto object-contain"
        />
      </div>
    </section>
  );
}
