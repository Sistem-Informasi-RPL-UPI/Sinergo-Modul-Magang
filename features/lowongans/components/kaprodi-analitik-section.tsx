"use client";

import { useState } from "react";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { useAnalitikMbkmQuery } from "@/features/lowongans/hooks/use-lowongans";
import { useMasterSemestersQuery } from "@/features/masters/hooks/use-masters";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";

const PROGRAM_COLOR_MAP: Record<string, string> = {
  MSIB: "#09198F",
  MM: "#1D4ED8",
  SI: "#7DD3FC",
  KM: "#FACC15",
  WMK: "#8B5CF6",
  RISET: "#10B981",
  PMM: "#EC4899",
  PM: "#F97316",
  IISMA: "#14B8A6",
};

export function KaprodiAnalitikSection() {
  const { data: semestersData } = useMasterSemestersQuery();
  const [selectedSemesterId, setSelectedSemesterId] = useState<
    string | undefined
  >(undefined);

  const effectiveSemesterId =
    selectedSemesterId ?? semestersData?.activeSemesterId ?? undefined;

  const { data, isLoading, isError, error, refetch } = useAnalitikMbkmQuery(
    effectiveSemesterId ? { semesterId: effectiveSemesterId } : undefined,
  );

  const semesters = semestersData?.items ?? [];
  const maxAngkatanTotal = Math.max(
    1,
    ...(data?.mahasiswaPerAngkatan.map((item) => item.total) ?? [1]),
  );

  return (
    <section aria-label="Aktivitas MBKM per Angkatan" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-lg font-medium text-[#09198F] dark:text-blue-400">
            Aktivitas MBKM per Angkatan
          </h2>
          <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
            Pantau mahasiswa yang sedang berkegiatan pada semester aktif.
          </p>
        </div>

        <div className="shrink-0">
          <label htmlFor="semester-analitik-select" className="sr-only">
            Pilih periode semester
          </label>
          <select
            id="semester-analitik-select"
            value={effectiveSemesterId ?? data?.semester.id ?? ""}
            onChange={(event) =>
              setSelectedSemesterId(event.target.value || undefined)
            }
            className="min-h-[44px] rounded-full border border-brand-border bg-white px-4 text-xs font-semibold text-brand-ink shadow-xs outline-none transition focus:border-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-400"
          >
            {semesters.length === 0 && data?.semester ? (
              <option value={data.semester.id}>
                Semester {data.semester.namaSemester}
              </option>
            ) : null}
            {semesters.map((semester) => (
              <option key={semester.id} value={semester.id}>
                Semester {semester.namaSemester}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <LoadingStateCard title="Memuat analitik aktivitas MBKM" rows={3} />
      ) : isError ? (
        <ErrorStateCard
          title="Gagal memuat analitik MBKM"
          message={getApiErrorMessage(
            error,
            "Terjadi kendala saat mengambil ringkasan aktivitas MBKM.",
          )}
          onRetry={() => void refetch()}
        />
      ) : !data ? (
        <EmptyStateCard
          icon="calendar"
          title="Data analitik belum tersedia"
          description="Belum ada aktivitas MBKM yang tercatat pada periode semester yang dipilih."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="flex items-center gap-3.5 rounded-[20px] border border-brand-border/75 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#09198F] text-white">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 100 8 4 4 0 000-8zm14 14v-2a4 4 0 00-3-3.87m-4-12a4 4 0 010 7.75"
                  />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-brand-ink tabular-nums dark:text-slate-100">
                  {data.metrics.mahasiswaAktif}
                </p>
                <p className="text-xs font-medium text-brand-muted dark:text-slate-400">
                  Mahasiswa aktif
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-[20px] border border-brand-border/75 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E0F2FE] text-[#0369A1] dark:bg-sky-950/60 dark:text-sky-300">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M20 7H4a2 2 0 00-2 2v9a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"
                  />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-brand-ink tabular-nums dark:text-slate-100">
                  {data.metrics.sedangMagang}
                </p>
                <p className="text-xs font-medium text-brand-muted dark:text-slate-400">
                  Sedang magang
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-[20px] border border-brand-border/75 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E] dark:bg-amber-950/60 dark:text-amber-300">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M22 10v6M2 10l10-5 10 5-10 5z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 12v5c3 3 9 3 12 0v-5"
                  />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-brand-ink tabular-nums dark:text-slate-100">
                  {data.metrics.angkatanAktif}
                </p>
                <p className="text-xs font-medium text-brand-muted dark:text-slate-400">
                  Angkatan aktif
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-[20px] border border-brand-border/75 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#6D28D9] dark:bg-violet-950/60 dark:text-violet-300">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9v.01M9 12v.01M9 15v.01"
                  />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-brand-ink tabular-nums dark:text-slate-100">
                  {data.metrics.mitraKegiatan}
                </p>
                <p className="text-xs font-medium text-brand-muted dark:text-slate-400">
                  Mitra kegiatan
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-heading text-base font-bold text-brand-ink dark:text-slate-100">
                    Mahasiswa per Angkatan
                  </h3>
                  <p className="text-xs text-brand-muted dark:text-slate-400">
                    Magang dan kegiatan MBKM lainnya
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-medium text-brand-muted dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#09198F] dark:bg-blue-500" />
                    Magang
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#7DD3FC]" />
                    MBKM lainnya
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {data.mahasiswaPerAngkatan.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Belum ada data mahasiswa per angkatan pada semester ini.
                  </p>
                ) : (
                  data.mahasiswaPerAngkatan.map((row) => {
                    const magangPct = (row.magang / maxAngkatanTotal) * 100;
                    const mbkmPct = (row.mbkmLainnya / maxAngkatanTotal) * 100;
                    return (
                      <div
                        key={row.angkatan}
                        className="grid grid-cols-[112px_minmax(0,1fr)_72px] items-center gap-3"
                      >
                        <div>
                          <p className="text-xs font-bold text-brand-ink dark:text-slate-100">
                            Angkatan {row.angkatan}
                          </p>
                          <p className="text-[11px] text-brand-muted dark:text-slate-400">
                            {row.total} mahasiswa
                          </p>
                        </div>

                        <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full bg-[#09198F] transition-all duration-300 dark:bg-blue-500"
                            style={{ width: `${magangPct}%` }}
                          />
                          <div
                            className="h-full bg-[#7DD3FC] transition-all duration-300"
                            style={{ width: `${mbkmPct}%` }}
                          />
                        </div>

                        <p className="text-right text-xs font-bold tabular-nums">
                          <span className="text-[#09198F] dark:text-blue-400">
                            {row.magang}
                          </span>{" "}
                          <span className="text-sky-500 dark:text-sky-400">
                            +{row.mbkmLainnya}
                          </span>
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-heading text-base font-bold text-brand-ink dark:text-slate-100">
                    Komposisi Program
                  </h3>
                  <p className="text-xs text-brand-muted dark:text-slate-400">
                    Sebaran seluruh kegiatan mahasiswa
                  </p>
                </div>
                <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#09198F] dark:bg-blue-950/60 dark:text-blue-300">
                  {data.metrics.mahasiswaAktif} total
                </span>
              </div>

              <div className="mt-5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                {data.komposisiProgram.map((item) => (
                  <div
                    key={item.jenisProgram}
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${item.persen}%`,
                      backgroundColor:
                        PROGRAM_COLOR_MAP[item.jenisProgram] ?? "#64748B",
                    }}
                    title={`${item.labelProgram}: ${item.jumlah} (${item.persen}%)`}
                  />
                ))}
              </div>

              <div className="mt-4 space-y-2.5">
                {data.komposisiProgram.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Belum ada sebaran program pada semester ini.
                  </p>
                ) : (
                  data.komposisiProgram.map((item) => (
                    <div
                      key={item.jenisProgram}
                      className={cn(
                        "flex items-center justify-between text-xs",
                      )}
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              PROGRAM_COLOR_MAP[item.jenisProgram] ?? "#64748B",
                          }}
                        />
                        {item.labelProgram}
                      </span>
                      <span className="font-bold text-brand-ink tabular-nums dark:text-slate-100">
                        {item.jumlah}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
