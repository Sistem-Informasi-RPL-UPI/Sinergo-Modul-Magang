"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarRange, FileDown, RotateCcw, Users } from "lucide-react";
import { ModalPortal } from "@/components/uis/modal-portal";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { ResponsiveTableScroll } from "@/components/uis/responsive-table-scroll";
import { useRekapPendataansQuery } from "@/features/pendataans/hooks/use-pendataans";
import type { RekapPendataanRowDto } from "@/features/pendataans/types/pendataan.type";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";

interface SkAutomationModalProps {
  isOpen: boolean;
  semesterId?: string;
  semesterLabel?: string;
  onClose: () => void;
}

interface GroupedRow {
  row: RekapPendataanRowDto;
  no: number;
  dosenRowSpan: number; // 0 jika baris lanjutan dari dosen yang sama
}

function getRowFilterDate(row: RekapPendataanRowDto): string | null {
  const iso = row.verifiedAt ?? row.submittedAt;
  return iso ? iso.slice(0, 10) : null;
}

export function SkAutomationModal({
  isOpen,
  semesterId,
  semesterLabel,
  onClose,
}: SkAutomationModalProps) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [nomorNotaDinas, setNomorNotaDinas] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const { data, isLoading, isError, error, refetch } = useRekapPendataansQuery(
    {
      semesterId,
      status: "TERVERIFIKASI",
      limit: 200,
    },
    isOpen,
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const isInvalidRange = Boolean(startDate && endDate && startDate > endDate);

  const { groupedRows, uniqueDosenCount } = useMemo(() => {
    const items = data?.items ?? [];
    if (isInvalidRange) {
      return { groupedRows: [] as GroupedRow[], uniqueDosenCount: 0 };
    }

    const filtered = items.filter((row) => {
      if (!startDate && !endDate) {
        return true;
      }
      const dateStr = getRowFilterDate(row);
      if (!dateStr) {
        return false;
      }
      if (startDate && dateStr < startDate) {
        return false;
      }
      if (endDate && dateStr > endDate) {
        return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      const dosenCmp = a.dosenPembimbing.namaBergelar.localeCompare(
        b.dosenPembimbing.namaBergelar,
        "id",
      );
      if (dosenCmp !== 0) {
        return dosenCmp;
      }
      return a.mahasiswa.nim.localeCompare(b.mahasiswa.nim, "id");
    });

    const result: GroupedRow[] = [];
    let dosenCount = 0;
    let i = 0;
    while (i < sorted.length) {
      const currentDosen = sorted[i].dosenPembimbing.namaBergelar.trim();
      let j = i + 1;
      while (
        j < sorted.length &&
        sorted[j].dosenPembimbing.namaBergelar.trim() === currentDosen
      ) {
        j += 1;
      }
      const span = j - i;
      dosenCount += 1;
      for (let k = i; k < j; k += 1) {
        result.push({
          row: sorted[k],
          no: k + 1,
          dosenRowSpan: k === i ? span : 0,
        });
      }
      i = j;
    }

    return { groupedRows: result, uniqueDosenCount: dosenCount };
  }, [data?.items, endDate, isInvalidRange, startDate]);

  if (!isOpen) {
    return null;
  }

  const handleResetFilter = () => {
    setStartDate("");
    setEndDate("");
    setFeedback(null);
  };

  const handleGenerateDocx = async () => {
    setFeedback(null);

    if (isInvalidRange) {
      setFeedback({
        tone: "error",
        text: "Tanggal mulai rentang tidak boleh lebih besar dari tanggal selesai.",
      });
      return;
    }

    if (groupedRows.length === 0) {
      setFeedback({
        tone: "error",
        text: "Tidak ada mahasiswa berstatus Terverifikasi pada rentang tanggal yang dipilih.",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const params = new URLSearchParams();
      if (semesterId) {
        params.set("semesterId", semesterId);
      }
      if (startDate) {
        params.set("startDate", startDate);
      }
      if (endDate) {
        params.set("endDate", endDate);
      }
      if (nomorNotaDinas.trim()) {
        params.set("nomorUsulan", nomorNotaDinas.trim());
      }

      const response = await fetch(`/api/sks/usulan-docx?${params.toString()}`, {
        method: "GET",
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(
          payload?.message ||
            "Gagal membuat dokumen Word (.docx) SK Dosen Pembimbing UPI.",
        );
      }

      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") ?? "";
      const filenameMatch = disposition.match(/filename="([^"]+)"/i);
      const fileName =
        filenameMatch?.[1] ?? "Nota_Dinas_SK_Pembimbing_UPI.docx";

      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);

      setFeedback({
        tone: "success",
        text: `Dokumen ${fileName} berhasil diunduh (${groupedRows.length} mahasiswa terverifikasi).`,
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        text:
          err instanceof Error
            ? err.message
            : "Gagal membuat dokumen Word (.docx) SK Dosen Pembimbing UPI.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4 dark:bg-slate-950/75"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sk-automation-modal-title"
        onClick={onClose}
      >
        <div
          className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[26px] rounded-b-none bg-white shadow-modal sm:max-h-[90dvh] sm:rounded-[24px] dark:border dark:border-slate-800 dark:bg-slate-900"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex shrink-0 items-start justify-between gap-4 bg-gradient-to-r from-[#09198F] to-[#1D30C0] px-5 py-4 text-white sm:px-6 sm:py-5">
            <div className="min-w-0">
              <h2
                id="sk-automation-modal-title"
                className="font-heading text-lg font-bold sm:text-xl"
              >
                Otomatisasi Generasi SK Dosen Pembimbing UPI
              </h2>
              <p className="mt-0.5 text-xs text-white/80">
                {semesterLabel
                  ? `Periode ${semesterLabel} · Export batch Nota Dinas & Lampiran Dosen Pembimbing UPI (.docx) khusus mahasiswa berstatus Terverifikasi.`
                  : "Export batch Nota Dinas & Lampiran Dosen Pembimbing UPI (.docx) khusus mahasiswa berstatus Terverifikasi."}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal otomatisasi SK"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              ✕
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-brand-ink dark:text-slate-100">
                  <CalendarRange
                    className="h-4 w-4 shrink-0 text-[#09198F] dark:text-blue-400"
                    aria-hidden="true"
                  />
                  <h3 className="font-heading text-sm font-bold">
                    Filter Batch Rentang Verifikasi
                  </h3>
                </div>

                {startDate || endDate ? (
                  <button
                    type="button"
                    onClick={handleResetFilter}
                    className="inline-flex min-h-[40px] items-center gap-1.5 self-start px-2 -mx-2 text-xs font-semibold text-[#09198F] hover:underline sm:min-h-0 sm:self-auto sm:px-0 sm:mx-0 dark:text-blue-400"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset rentang</span>
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <label
                    htmlFor="sk-batch-start-date"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Tanggal Mulai (Verifikasi)
                  </label>
                  <input
                    id="sk-batch-start-date"
                    type="date"
                    value={startDate}
                    onChange={(event) => {
                      setStartDate(event.target.value);
                      setFeedback(null);
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base font-medium text-slate-900 outline-none transition focus:border-[#09198F] sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="sk-batch-end-date"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Tanggal Selesai (Verifikasi)
                  </label>
                  <input
                    id="sk-batch-end-date"
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(event) => {
                      setEndDate(event.target.value);
                      setFeedback(null);
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base font-medium text-slate-900 outline-none transition focus:border-[#09198F] sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <label
                    htmlFor="sk-nota-dinas-input"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Nomor Nota Dinas (opsional)
                  </label>
                  <input
                    id="sk-nota-dinas-input"
                    type="text"
                    value={nomorNotaDinas}
                    onChange={(event) => setNomorNotaDinas(event.target.value)}
                    placeholder="Contoh: B-285/UN40.C1.4.4/KM.07.05/2026"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base font-medium text-slate-900 outline-none transition focus:border-[#09198F] sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-200/70 pt-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700/70">
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <Users
                    className="h-4 w-4 shrink-0 text-[#09198F] dark:text-blue-400"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-bold text-slate-900 dark:text-white">
                      {groupedRows.length}
                    </strong>{" "}
                    mahasiswa terverifikasi ·{" "}
                    <strong className="font-bold text-slate-900 dark:text-white">
                      {uniqueDosenCount}
                    </strong>{" "}
                    Dosen Pembimbing UPI
                  </span>
                </div>

                <button
                  type="button"
                  disabled={
                    isGenerating ||
                    isLoading ||
                    isInvalidRange ||
                    groupedRows.length === 0
                  }
                  onClick={() => {
                    void handleGenerateDocx();
                  }}
                  className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-full bg-[#09198F] px-5 py-2.5 text-center text-xs font-semibold text-white shadow-nav-active transition hover:bg-[#071474] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  <FileDown className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isGenerating
                      ? "Membuat Dokumen..."
                      : "Generate SK Dosen Pembimbing UPI (.docx)"}
                  </span>
                </button>
              </div>
            </section>

            {isInvalidRange ? (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                Tanggal mulai rentang tidak boleh lebih besar dari tanggal
                selesai.
              </div>
            ) : null}

            {feedback ? (
              <div
                role="status"
                className={cn(
                  "rounded-2xl border px-4 py-3 text-xs font-medium",
                  feedback.tone === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300",
                )}
              >
                {feedback.text}
              </div>
            ) : null}

            <section className="space-y-2.5">
              <div>
                <h3 className="font-heading text-sm font-bold text-brand-ink dark:text-slate-100">
                  Pratinjau Tabel Lampiran Nota Dinas
                </h3>
                <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
                  Hanya menampilkan mahasiswa berstatus{" "}
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Terverifikasi
                  </span>{" "}
                  yang akan masuk ke dalam file Word (.docx), dikelompokkan per
                  Dosen Pembimbing UPI.
                </p>
              </div>

              {isLoading ? (
                <LoadingStateCard
                  title="Memuat daftar mahasiswa terverifikasi"
                  rows={4}
                />
              ) : isError ? (
                <ErrorStateCard
                  title="Gagal memuat data mahasiswa terverifikasi"
                  message={getApiErrorMessage(
                    error,
                    "Terjadi kendala saat mengambil data pendataan terverifikasi.",
                  )}
                  onRetry={() => void refetch()}
                />
              ) : groupedRows.length === 0 ? (
                <EmptyStateCard
                  title="Tidak ada mahasiswa terverifikasi pada batch ini"
                  description={
                    startDate || endDate
                      ? "Coba perluas atau reset rentang tanggal verifikasi untuk melihat mahasiswa yang sudah terverifikasi."
                      : "Belum ada pengajuan pendataan mahasiswa dengan status Terverifikasi pada semester ini."
                  }
                />
              ) : (
                <ResponsiveTableScroll>
                  <table className="w-full min-w-[760px] border-collapse text-xs text-slate-900 dark:text-slate-100">
                    <thead>
                      <tr className="border-b-2 border-slate-800 dark:border-slate-500">
                        <th className="w-[6%] border-x border-slate-300 px-2.5 py-2.5 text-center font-bold dark:border-slate-700">
                          No
                        </th>
                        <th className="w-[12%] border-x border-slate-300 px-2.5 py-2.5 text-center font-bold dark:border-slate-700">
                          NIM
                        </th>
                        <th className="w-[26%] border-x border-slate-300 px-3 py-2.5 text-left font-bold dark:border-slate-700">
                          Nama Mahasiswa
                        </th>
                        <th className="w-[28%] border-x border-slate-300 px-3 py-2.5 text-center font-bold dark:border-slate-700">
                          Tempat MBKM
                        </th>
                        <th className="w-[28%] border-x border-slate-300 px-3 py-2.5 text-center font-bold dark:border-slate-700">
                          Pembimbing Akademik (Dosen PA)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupedRows.map(({ row, no, dosenRowSpan }) => (
                        <tr
                          key={row.id}
                          className="border-b border-slate-300 dark:border-slate-700"
                        >
                          <td className="border-x border-slate-300 px-2.5 py-2 text-center tabular-nums dark:border-slate-700">
                            {no}
                          </td>
                          <td className="border-x border-slate-300 px-2.5 py-2 text-center tabular-nums dark:border-slate-700">
                            {row.mahasiswa.nim}
                          </td>
                          <td className="border-x border-slate-300 px-3 py-2 font-medium uppercase dark:border-slate-700">
                            {row.mahasiswa.nama}
                          </td>
                          <td className="border-x border-slate-300 px-3 py-2 dark:border-slate-700">
                            {row.namaInstansi}
                          </td>
                          {dosenRowSpan > 0 ? (
                            <td
                              rowSpan={dosenRowSpan}
                              className="border-x border-slate-300 px-3 py-2 text-center align-middle font-medium dark:border-slate-700"
                            >
                              {row.dosenPembimbing.namaBergelar}
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ResponsiveTableScroll>
              )}
            </section>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
