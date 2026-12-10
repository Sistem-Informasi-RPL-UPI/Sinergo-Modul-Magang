"use client";

import { useEffect, useRef, useState } from "react";
import {
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  GraduationCap,
  Users,
} from "lucide-react";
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
  const [isSemesterOpen, setIsSemesterOpen] = useState(false);
  const semesterDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isSemesterOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        semesterDropdownRef.current &&
        !semesterDropdownRef.current.contains(event.target as Node)
      ) {
        setIsSemesterOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsSemesterOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSemesterOpen]);

  const effectiveSemesterId =
    selectedSemesterId ?? semestersData?.activeSemesterId ?? undefined;

  const { data, isLoading, isError, error, refetch } = useAnalitikMbkmQuery(
    effectiveSemesterId ? { semesterId: effectiveSemesterId } : undefined,
  );

  const semesters = semestersData?.items ?? [];
  const activeSemesterValue = effectiveSemesterId ?? data?.semester.id ?? "";
  const semesterOptions =
    semesters.length === 0 && data?.semester
      ? [{ id: data.semester.id, namaSemester: data.semester.namaSemester }]
      : semesters;
  const currentSemesterName =
    semesterOptions.find((item) => item.id === activeSemesterValue)
      ?.namaSemester ??
    data?.semester.namaSemester ??
    "";
  const formattedSemesterName = currentSemesterName.replace(
    /^semester\s+/i,
    "",
  );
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

        <div ref={semesterDropdownRef} className="relative shrink-0">
          <button
            id="semester-analitik-select"
            type="button"
            aria-label="Pilih periode semester"
            aria-haspopup="listbox"
            aria-expanded={isSemesterOpen}
            onClick={() => setIsSemesterOpen((prev) => !prev)}
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-brand-border/80 bg-white px-4 py-2 text-xs shadow-card outline-none transition hover:border-[#09198F]/40 focus-visible:border-[#09198F] focus-visible:ring-2 focus-visible:ring-[#09198F]/15 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-blue-400/50 dark:focus-visible:border-blue-400"
          >
            <CalendarDays
              className="h-4 w-4 shrink-0 text-[#09198F] dark:text-blue-400"
              strokeWidth={1.85}
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">
              <span className="font-normal text-brand-muted dark:text-slate-400">
                Semester{" "}
              </span>
              <span className="font-semibold text-brand-ink dark:text-slate-100">
                {formattedSemesterName || "-"}
              </span>
            </span>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-[#09198F] transition-transform duration-150 dark:text-blue-400",
                isSemesterOpen && "rotate-180",
              )}
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>

          {isSemesterOpen && semesterOptions.length > 0 ? (
            <ul
              role="listbox"
              aria-label="Daftar periode semester"
              className="absolute right-0 z-30 mt-2 min-w-full w-max rounded-2xl border border-brand-border/80 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-800"
            >
              {semesterOptions.map((semester) => {
                const isSelected = semester.id === activeSemesterValue;
                const cleanName = semester.namaSemester.replace(
                  /^semester\s+/i,
                  "",
                );

                return (
                  <li key={semester.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSemesterId(semester.id);
                        setIsSemesterOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs transition",
                        isSelected
                          ? "bg-[#EEF2FF] font-semibold text-[#09198F] dark:bg-blue-950/60 dark:text-blue-300"
                          : "font-medium text-brand-ink hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60",
                      )}
                    >
                      <span className="whitespace-nowrap">
                        Semester {cleanName}
                      </span>
                      {isSelected ? (
                        <Check
                          className="h-3.5 w-3.5 shrink-0"
                          strokeWidth={2.2}
                          aria-hidden="true"
                        />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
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
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#09198F] text-white">
                <Users
                  className="h-[22px] w-[22px]"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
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
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E0F2FE] text-[#0369A1] dark:bg-sky-950/60 dark:text-sky-300">
                <Briefcase
                  className="h-[22px] w-[22px]"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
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
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#92400E] dark:bg-amber-950/60 dark:text-amber-300">
                <GraduationCap
                  className="h-[22px] w-[22px]"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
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
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EDE9FE] text-[#6D28D9] dark:bg-violet-950/60 dark:text-violet-300">
                <Building2
                  className="h-[22px] w-[22px]"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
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
