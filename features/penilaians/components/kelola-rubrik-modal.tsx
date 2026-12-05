"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ErrorStateCard, LoadingStateCard } from "@/components/uis/page-state";
import { penilaianQueryKeys } from "@/features/penilaians/hooks/use-penilaians";
import type { MatakuliahRubrikResponseDto } from "@/features/penilaians/services/rubrik.server";
import { apiClient, getApiErrorMessage } from "@/libs/axios";
import type { ApiResponse } from "@/types";

interface KelolaRubrikModalProps {
  matakuliahId: string | null;
  onClose: () => void;
}

interface DraftRow {
  key: string;
  id?: string;
  namaKomponen: string;
  deskripsiKomponen: string;
  bobotPersen: string;
}

export function KelolaRubrikModal({
  matakuliahId,
  onClose,
}: KelolaRubrikModalProps) {
  const queryClient = useQueryClient();
  const [draftState, setDraftState] = useState<{
    mkId: string;
    rows: DraftRow[];
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const rubrikQuery = useQuery({
    queryKey: ["penilaians", "rubrik", matakuliahId ?? ""],
    queryFn: async () => {
      const { data } = await apiClient.get<
        ApiResponse<MatakuliahRubrikResponseDto>
      >(`/penilaians/rubrik/${matakuliahId}`);
      return data.data;
    },
    enabled: Boolean(matakuliahId),
  });

  const saveMutation = useMutation({
    mutationFn: async (
      items: Array<{
        id?: string;
        namaKomponen: string;
        deskripsiKomponen: string;
        bobotPersen: number;
      }>,
    ) => {
      const { data } = await apiClient.put<
        ApiResponse<MatakuliahRubrikResponseDto>
      >(`/penilaians/rubrik/${matakuliahId}`, { items });
      return data.data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["penilaians", "rubrik", matakuliahId ?? ""],
        }),
        queryClient.invalidateQueries({ queryKey: penilaianQueryKeys.all }),
      ]);
    },
  });

  const handleClose = () => {
    setDraftState(null);
    setFeedback(null);
    onClose();
  };

  useEffect(() => {
    if (!matakuliahId) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDraftState(null);
        setFeedback(null);
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [matakuliahId, onClose]);

  if (!matakuliahId) {
    return null;
  }

  const serverRows: DraftRow[] =
    rubrikQuery.data?.items.map((item) => ({
      key: item.id,
      id: item.id,
      namaKomponen: item.namaKomponen,
      deskripsiKomponen: item.deskripsiKomponen,
      bobotPersen: String(item.bobotPersen),
    })) ?? [];

  const rows =
    draftState && draftState.mkId === matakuliahId
      ? draftState.rows
      : serverRows;

  const setRows = (updater: (prev: DraftRow[]) => DraftRow[]) => {
    setDraftState({
      mkId: matakuliahId,
      rows: updater(rows),
    });
  };

  const totalBobot = rows.reduce((sum, row) => {
    const val = Number(row.bobotPersen);
    return sum + (Number.isFinite(val) ? val : 0);
  }, 0);

  const isWeightValid = Math.abs(totalBobot - 100) <= 0.01;
  const isLocked = rubrikQuery.data?.hasPublishedGrades ?? false;

  const handleAddRow = () => {
    setFeedback(null);
    setRows((prev) => [
      ...prev,
      {
        key: `new-${Date.now()}-${prev.length}`,
        namaKomponen: "",
        deskripsiKomponen: "",
        bobotPersen: "0",
      },
    ]);
  };

  const handleRemoveRow = (key: string) => {
    setFeedback(null);
    setRows((prev) => prev.filter((item) => item.key !== key));
  };

  const handleSave = async () => {
    setFeedback(null);
    if (!isWeightValid) {
      setFeedback({
        tone: "error",
        text: `Total bobot harus tepat 100% (saat ini ${totalBobot.toFixed(2)}%).`,
      });
      return;
    }

    const payload = rows.map((row) => ({
      ...(row.id ? { id: row.id } : {}),
      namaKomponen: row.namaKomponen.trim(),
      deskripsiKomponen: row.deskripsiKomponen.trim(),
      bobotPersen: Number(row.bobotPersen),
    }));

    try {
      await saveMutation.mutateAsync(payload);
      setDraftState(null);
      setFeedback({
        tone: "success",
        text: "Komponen dan bobot rubrik berhasil disimpan.",
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal menyimpan komponen rubrik."),
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px] dark:bg-slate-950/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kelola-rubrik-title"
      onClick={handleClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-[24px] border border-brand-border bg-white p-6 shadow-modal dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2
              id="kelola-rubrik-title"
              className="font-heading text-lg font-bold text-brand-ink dark:text-slate-100"
            >
              Kelola Kompetensi Capaian &amp; Bobot Rubrik
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
              {rubrikQuery.data
                ? `${rubrikQuery.data.matakuliah.kodeMk} · ${rubrikQuery.data.matakuliah.namaMk} (${rubrikQuery.data.matakuliah.sks} SKS)`
                : "Atur komponen capaian pembelajaran dengan total bobot tepat 100%."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup modal rubrik"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {rubrikQuery.isLoading ? (
            <LoadingStateCard title="Memuat komponen rubrik mata kuliah..." />
          ) : rubrikQuery.isError ? (
            <ErrorStateCard
              message={getApiErrorMessage(
                rubrikQuery.error,
                "Gagal memuat komponen rubrik.",
              )}
              onRetry={() => void rubrikQuery.refetch()}
            />
          ) : (
            <>
              {isLocked ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  Rubrik terkunci karena sudah ada nilai mahasiswa yang
                  dipublikasikan secara resmi pada mata kuliah ini.
                </div>
              ) : null}

              {feedback ? (
                <div
                  role="status"
                  className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                    feedback.tone === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                  }`}
                >
                  {feedback.text}
                </div>
              ) : null}

              <div className="space-y-3">
                {rows.map((row, idx) => (
                  <div
                    key={row.key}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-700 dark:bg-slate-800/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#09198F] dark:text-blue-400">
                        Komponen #{idx + 1}
                      </span>
                      {!isLocked && rows.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.key)}
                          className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
                        >
                          Hapus
                        </button>
                      ) : null}
                    </div>

                    <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_120px]">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          Kompetensi Capaian
                        </label>
                        <input
                          type="text"
                          disabled={isLocked}
                          value={row.namaKomponen}
                          onChange={(e) => {
                            const val = e.target.value;
                            setRows((prev) =>
                              prev.map((item) =>
                                item.key === row.key
                                  ? { ...item, namaKomponen: val }
                                  : item,
                              ),
                            );
                          }}
                          placeholder="Contoh: Kualitas Arsitektur & Kode"
                          className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-brand-ink outline-none focus:border-[#09198F] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          Bobot (%)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          step="0.5"
                          disabled={isLocked}
                          value={row.bobotPersen}
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            const clamped =
                              Number.isFinite(raw) && raw > 100
                                ? "100"
                                : Number.isFinite(raw) && raw < 0
                                  ? "0"
                                  : e.target.value;
                            setRows((prev) =>
                              prev.map((item) =>
                                item.key === row.key
                                  ? { ...item, bobotPersen: clamped }
                                  : item,
                              ),
                            );
                          }}
                          className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-center text-xs font-bold text-[#09198F] outline-none focus:border-[#09198F] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 dark:focus:border-blue-400"
                        />
                      </div>
                    </div>

                    <div className="mt-2.5">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Deskripsi Capaian
                      </label>
                      <textarea
                        rows={2}
                        disabled={isLocked}
                        value={row.deskripsiKomponen}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRows((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, deskripsiKomponen: val }
                                : item,
                            ),
                          );
                        }}
                        placeholder="Jelaskan indikator penilaian pada komponen ini..."
                        className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-brand-ink outline-none focus:border-[#09198F] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  {!isLocked && rows.length < 10 ? (
                    <button
                      type="button"
                      onClick={handleAddRow}
                      className="inline-flex min-h-[40px] items-center rounded-full border border-[#09198F] px-4 text-xs font-semibold text-[#09198F] transition hover:bg-[#EEF2FF] dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
                    >
                      + Tambah Komponen
                    </button>
                  ) : null}
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      isWeightValid
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                    }`}
                  >
                    Total Bobot: {totalBobot.toFixed(2)}%{" "}
                    {isWeightValid ? "✓" : "(harus 100%)"}
                  </span>
                </div>

                {!isLocked ? (
                  <button
                    type="button"
                    disabled={!isWeightValid || saveMutation.isPending}
                    onClick={() => void handleSave()}
                    className="inline-flex min-h-[42px] items-center rounded-full bg-[#09198F] px-5 text-xs font-semibold text-white transition hover:bg-[#071470] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saveMutation.isPending
                      ? "Menyimpan..."
                      : "Simpan Perubahan Rubrik"}
                  </button>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
