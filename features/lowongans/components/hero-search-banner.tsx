"use client";

import { X } from "lucide-react";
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
      className="relative flex flex-col overflow-hidden rounded-[24px] bg-[linear-gradient(152.41deg,#0300A8_7.735%,#1816CA_55.072%,#4A4ADB_92.265%)] px-5 pb-0 pt-6 text-white shadow-[0_18px_36px_0_rgba(3,0,183,0.13)] sm:px-6 md:min-h-[292px] md:flex-row md:items-center md:px-8 md:py-7 md:pr-[250px] lg:px-[42px] lg:pr-[340px]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -right-[140px] -top-[240px] h-[460px] w-[460px] rounded-[230px] border border-white/[0.14] shadow-[0_0_0_55px_rgba(255,255,255,0.04),0_0_0_110px_rgba(255,255,255,0.02)]" />
      </div>

      <div className="relative z-10 w-full max-w-[548px]">
        <div className="inline-flex items-center gap-[5px] rounded-full bg-[#FFCE55] px-[10px] py-[6px] text-[10px] font-bold leading-none text-[#775400]">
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
            <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
            <path d="M20 3v4" />
            <path d="M22 5h-4" />
          </svg>
          <span>Portal Magang Terpadu</span>
        </div>

        <h1 className="mt-[14px] font-heading text-[24px] leading-[1.2] tracking-[-0.03em] text-white sm:text-[28px] md:text-[32px] md:leading-[37.76px] md:tracking-[-0.96px]">
          <span className="font-normal">Mulai langkah menuju</span>
          <br />
          <span className="font-bold text-[#FFCE55]">karier impianmu.</span>
        </h1>

        <p className="mt-[10px] max-w-[510px] text-xs font-normal leading-relaxed text-white/85 sm:text-[12.5px]">
          Temukan peluang, catat progres, dan tuntaskan program magang dalam
          satu tempat.
        </p>

        <form
          onSubmit={handleSubmit}
          role="search"
          className="mt-[22px] flex w-full max-w-[510px] flex-wrap items-center gap-[10px] rounded-[20px] border border-transparent bg-white p-[6px] shadow-[0_10px_11px_rgba(0,0,50,0.15)] transition-colors duration-300 dark:border-white/20 dark:bg-white/10 dark:backdrop-blur-sm sm:h-[50px] sm:flex-nowrap sm:rounded-full sm:py-[6px] sm:pl-[14px] sm:pr-[6px]"
        >
          <span
            aria-hidden="true"
            className="inline-flex shrink-0 items-center text-[rgba(20,33,61,0.5)] dark:text-slate-300"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-[19px] w-[19px]"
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
            className="min-w-0 flex-1 bg-transparent py-1 text-[12px] font-normal text-brand-ink outline-none placeholder:text-[rgba(20,33,61,0.5)] dark:text-slate-100 dark:placeholder:text-slate-300 sm:text-[13px]"
          />

          {searchValue ? (
            <button
              type="button"
              onClick={onSearchClear}
              aria-label="Hapus kata kunci pencarian"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 transition-colors hover:bg-red-100 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 sm:h-8 sm:w-8 dark:bg-red-950/60 dark:text-red-400 dark:hover:bg-red-900/70 dark:hover:text-red-300"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
            </button>
          ) : null}

          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#FFCE55] px-[17px] text-xs font-bold leading-[15px] text-[#5E4600] transition-colors hover:bg-[#F5C531] active:scale-[0.98] sm:min-h-[38px] sm:w-auto sm:text-[11.5px]"
          >
            Cari lowongan
          </button>
        </form>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none relative z-10 mx-auto mt-3 h-[176px] w-[204px] shrink-0 md:absolute md:bottom-0 md:right-4 md:mx-0 md:mt-0 md:h-[260px] md:w-[300px] lg:right-[38px]"
      >
        <div className="absolute bottom-0 left-1/2 h-[260px] w-[300px] -translate-x-1/2 origin-bottom scale-[0.68] md:left-auto md:right-0 md:translate-x-0 md:origin-bottom-right md:scale-[0.78] lg:scale-100">
          <div className="absolute left-[60px] top-[70px] h-[240px] w-[240px] rounded-full border border-white/[0.18]" />
          <div className="absolute left-[95px] top-[105px] h-[170px] w-[170px] rounded-full border border-white/[0.18]" />

          <div className="absolute left-[31px] top-[54px] flex h-[138px] w-[157px] items-center justify-center">
            <div className="flex h-[130px] w-[150px] -rotate-3 flex-col rounded-[18px] bg-white p-4 drop-shadow-[0_16px_16px_rgba(0,0,50,0.22)]">
              <div className="flex items-center gap-1">
                <span className="h-[5px] w-[5px] rounded-full bg-[#88CCF1]" />
                <span className="h-[5px] w-[5px] rounded-full bg-[#88CCF1]" />
                <span className="h-[5px] w-[5px] rounded-full bg-[#88CCF1]" />
              </div>
              <div className="flex items-center gap-2 pt-4">
                <span className="h-[21px] w-[21px] shrink-0 rounded-[7px] bg-[#DCEEFF]" />
                <div className="h-[7px] w-[72px] rounded-full bg-[#E7EAF4]" />
              </div>
              <div className="flex items-center gap-2 pt-[10px]">
                <span className="h-[21px] w-[21px] shrink-0 rounded-[7px] bg-[#DCEEFF]" />
                <div className="h-[7px] w-[72px] rounded-full bg-[#E7EAF4]" />
              </div>
              <div className="pl-[30px] pt-[13px]">
                <div className="h-[15px] w-[65px] rounded-full bg-[#0300B7]" />
              </div>
            </div>
          </div>

          <div className="absolute left-[247px] top-[28px] flex h-[46px] w-[46px] rotate-[9deg] items-center justify-center rounded-[16px] bg-[#88CCF1] text-[#091353] drop-shadow-[0_12px_10px_rgba(0,0,50,0.2)]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-[21px] w-[21px]"
            >
              <rect x="2" y="7" width="20" height="14" rx="2" />
              <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
            </svg>
          </div>

          <div className="absolute left-0 top-[143px] flex h-[46px] w-[46px] -rotate-[8deg] items-center justify-center rounded-[16px] bg-[#FFCE55] text-[#5E4600] drop-shadow-[0_12px_10px_rgba(0,0,50,0.2)]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>

          <Image
            src="/assets/images/maskot.png"
            alt="Maskot SI RPL UPI Portal Magang"
            width={215}
            height={260}
            priority
            className="absolute bottom-0 right-[-5px] z-10 h-[260px] w-[215px] object-contain object-bottom"
          />
        </div>
      </div>
    </section>
  );
}
