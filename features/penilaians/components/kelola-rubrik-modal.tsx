"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  Layers,
  Lock,
  Plus,
  Scale,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { CloseCrossIcon } from "@/components/layouts/nav-icons";
import { ModalPortal } from "@/components/uis/modal-portal";
import { ErrorStateCard, LoadingStateCard } from "@/components/uis/page-state";
import { penilaianQueryKeys } from "@/features/penilaians/hooks/use-penilaians";
import type { RubrikTemplateDto } from "@/features/penilaians/services/rubrik-template.server";
import type { MatakuliahRubrikResponseDto } from "@/features/penilaians/services/rubrik.server";
import { apiClient, getApiErrorMessage } from "@/libs/axios";
import type { ApiResponse } from "@/types";
import { cn } from "@/utils/cn";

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

interface RowValidationErrors {
  namaKomponen?: string;
  deskripsiKomponen?: string;
  bobotPersen?: string;
}

const MAX_COMPONENTS = 10;

function formatPercent(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

function validateRow(row: DraftRow): RowValidationErrors {
  const errors: RowValidationErrors = {};
  const nama = row.namaKomponen.trim();
  const deskripsi = row.deskripsiKomponen.trim();
  const bobot = Number(row.bobotPersen);

  if (!nama) {
    errors.namaKomponen = "Nama kompetensi wajib diisi.";
  } else if (nama.length < 3) {
    errors.namaKomponen = "Minimal 3 karakter.";
  } else if (nama.length > 150) {
    errors.namaKomponen = "Maksimal 150 karakter.";
  }

  if (!deskripsi) {
    errors.deskripsiKomponen = "Deskripsi indikator penilaian wajib diisi.";
  } else if (deskripsi.length < 5) {
    errors.deskripsiKomponen = "Minimal 5 karakter.";
  } else if (deskripsi.length > 500) {
    errors.deskripsiKomponen = "Maksimal 500 karakter.";
  }

  if (!Number.isFinite(bobot) || bobot <= 0) {
    errors.bobotPersen = "Bobot harus lebih dari 0%.";
  } else if (bobot > 100) {
    errors.bobotPersen = "Maksimal 100%.";
  }

  return errors;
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
  const [showValidation, setShowValidation] = useState(false);
  const [showSaveTemplateBox, setShowSaveTemplateBox] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const templatesQuery = useQuery({
    queryKey: ["penilaians", "rubrik-templates"],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<RubrikTemplateDto[]>>(
        "/penilaians/rubrik-templates",
      );
      return data.data;
    },
    enabled: Boolean(matakuliahId),
  });

  const saveTemplateMutation = useMutation({
    mutationFn: async (payload: {
      namaTemplate: string;
      items: Array<{
        namaKomponen: string;
        deskripsiKomponen: string;
        bobotPersen: number;
      }>;
    }) => {
      const { data } = await apiClient.post<ApiResponse<RubrikTemplateDto>>(
        "/penilaians/rubrik-templates",
        payload,
      );
      return data.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["penilaians", "rubrik-templates"],
      });
    },
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: async (templateId: string) => {
      await apiClient.delete(`/penilaians/rubrik-templates/${templateId}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["penilaians", "rubrik-templates"],
      });
    },
  });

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
    setShowValidation(false);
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
        setShowValidation(false);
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

  const remainingBobot = Math.round((100 - totalBobot) * 100) / 100;
  const isWeightValid = Math.abs(totalBobot - 100) <= 0.01;
  const isOverWeight = totalBobot > 100.01;
  const isLocked = rubrikQuery.data?.hasPublishedGrades ?? false;
  const progressPercent = Math.min(100, Math.max(0, totalBobot));

  const rowErrorsList = rows.map(validateRow);
  const hasFieldErrors = rowErrorsList.some(
    (err) => err.namaKomponen || err.deskripsiKomponen || err.bobotPersen,
  );

  const handleAddRow = () => {
    setFeedback(null);
    const suggestedWeight = remainingBobot > 0 ? formatPercent(remainingBobot) : "0";
    setRows((prev) => [
      ...prev,
      {
        key: `new-${Date.now()}-${prev.length}`,
        namaKomponen: "",
        deskripsiKomponen: "",
        bobotPersen: suggestedWeight,
      },
    ]);
  };

  const handleDistributeEvenly = () => {
    if (rows.length === 0 || isLocked) {
      return;
    }
    setFeedback(null);
    const base = Math.floor((100 / rows.length) * 100) / 100;
    const remainder = Math.round((100 - base * rows.length) * 100) / 100;
    setRows((prev) =>
      prev.map((item, idx) => ({
        ...item,
        bobotPersen: formatPercent(idx === 0 ? base + remainder : base),
      })),
    );
  };

  const handleRemoveRow = (key: string) => {
    setFeedback(null);
    setRows((prev) => prev.filter((item) => item.key !== key));
  };

  const handleApplyTemplate = (template: RubrikTemplateDto) => {
    if (isLocked) {
      return;
    }
    setFeedback(null);
    setShowValidation(false);
    setDraftState({
      mkId: matakuliahId,
      rows: template.items.map((item, idx) => ({
        key: `tpl-${template.id}-${idx}-${Date.now()}`,
        namaKomponen: item.namaKomponen,
        deskripsiKomponen: item.deskripsiKomponen,
        bobotPersen: formatPercent(item.bobotPersen),
      })),
    });
    setFeedback({
      tone: "success",
      text: `Template "${template.namaTemplate}" diterapkan. Anda dapat menyesuaikan komponen lalu klik Simpan.`,
    });
  };

  const handleSaveAsTemplate = async () => {
    setFeedback(null);
    setShowValidation(true);
    const trimmedName = newTemplateName.trim();
    if (trimmedName.length < 3) {
      setFeedback({
        tone: "error",
        text: "Nama template minimal 3 karakter.",
      });
      return;
    }
    if (hasFieldErrors || !isWeightValid) {
      setFeedback({
        tone: "error",
        text: "Pastikan seluruh komponen valid dan total bobot tepat 100% sebelum menyimpan template.",
      });
      return;
    }

    try {
      await saveTemplateMutation.mutateAsync({
        namaTemplate: trimmedName,
        items: rows.map((row) => ({
          namaKomponen: row.namaKomponen.trim(),
          deskripsiKomponen: row.deskripsiKomponen.trim(),
          bobotPersen: Number(row.bobotPersen),
        })),
      });
      setNewTemplateName("");
      setShowSaveTemplateBox(false);
      setFeedback({
        tone: "success",
        text: `Template "${trimmedName}" berhasil disimpan dan dapat digunakan di mata kuliah lain.`,
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        text: getApiErrorMessage(err, "Gagal menyimpan template rubrik."),
      });
    }
  };

  const handleSave = async () => {
    setFeedback(null);
    setShowValidation(true);

    if (hasFieldErrors) {
      setFeedback({
        tone: "error",
        text: "Lengkapi seluruh nama kompetensi, deskripsi, dan bobot (> 0%) sebelum menyimpan.",
      });
      return;
    }

    if (!isWeightValid) {
      setFeedback({
        tone: "error",
        text: `Total bobot harus tepat 100% (saat ini ${formatPercent(totalBobot)}%).`,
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
      setShowValidation(false);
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
    <ModalPortal>
      <div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4 dark:bg-slate-950/75"
        role="dialog"
        aria-modal="true"
        aria-labelledby="kelola-rubrik-title"
        onClick={handleClose}
      >
        <div
          className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[26px] rounded-b-none border border-[#E1E5F2] bg-white shadow-[0_24px_48px_rgba(15,23,42,0.16)] sm:max-h-[90dvh] sm:rounded-[24px] dark:border-slate-800 dark:bg-slate-900"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Sticky Header */}
          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E7EBF6] bg-white px-5 py-4 sm:px-6 sm:py-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#EDEDFF] dark:bg-blue-950/60">
                <img
                  src="/assets/icons/penilaian/rubrik-penilaian.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="h-5 w-5 object-contain dark:brightness-0 dark:invert"
                  aria-hidden="true"
                />
              </div>
              <div>
                <h2
                  id="kelola-rubrik-title"
                  className="font-heading text-lg font-medium text-[#14213D] dark:text-slate-100"
                >
                  Atur Kompetensi &amp; Bobot Rubrik
                </h2>
                <p className="mt-0.5 text-xs text-[#71809B] dark:text-slate-400">
                  {rubrikQuery.data
                    ? `${rubrikQuery.data.matakuliah.kodeMk} · ${rubrikQuery.data.matakuliah.namaMk} (${rubrikQuery.data.matakuliah.sks} SKS)`
                    : "Sesuaikan komponen capaian pembelajaran dengan total bobot tepat 100%."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Tutup modal rubrik"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#71809B] transition hover:bg-[#F2F5FF] hover:text-[#14213D] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <CloseCrossIcon className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5">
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
              <div className="space-y-4">
                {/* Panel Template Penilaian Dosen */}
                {!isLocked ? (
                  <div className="rounded-[18px] border border-[#E7EBF6] bg-white p-4 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Layers className="h-4 w-4 shrink-0 text-[#0300B7] dark:text-blue-400" />
                        <span className="text-xs font-bold text-[#14213D] dark:text-slate-100">
                          Template Penilaian (Standar UPI &amp; Koleksi Anda)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setShowSaveTemplateBox((prev) => !prev)
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#0300B7]/30 bg-[#F2F5FF] px-3 py-1 text-[11px] font-semibold text-[#0300B7] transition hover:bg-[#E4EAFF] dark:border-blue-500/30 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-950"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        Simpan sebagai Template
                      </button>
                    </div>

                    {showSaveTemplateBox ? (
                      <div className="mt-3 flex flex-col gap-2 rounded-xl border border-[#E1E5F2] bg-[#F8FAFF] p-3 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-900/60">
                        <input
                          type="text"
                          value={newTemplateName}
                          onChange={(e) => setNewTemplateName(e.target.value)}
                          placeholder="Nama template, mis. Rubrik Proyek RPL..."
                          className="min-h-[38px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none focus:border-[#0300B7] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={saveTemplateMutation.isPending}
                            onClick={() => void handleSaveAsTemplate()}
                            className="inline-flex min-h-[38px] items-center justify-center rounded-full bg-[#0300B7] px-4 text-xs font-bold text-white transition hover:bg-[#020096] disabled:opacity-60"
                          >
                            {saveTemplateMutation.isPending
                              ? "Menyimpan..."
                              : "Simpan"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowSaveTemplateBox(false);
                              setNewTemplateName("");
                            }}
                            className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : null}

                    <div className="mt-3 flex flex-wrap gap-2">
                      {(templatesQuery.data ?? []).map((tpl) => (
                        <div
                          key={tpl.id}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E1E5F2] bg-[#F8FAFF] pl-3 pr-1.5 py-1 text-[11px] font-semibold text-[#14213D] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <button
                            type="button"
                            onClick={() => handleApplyTemplate(tpl)}
                            title={tpl.deskripsi ?? tpl.namaTemplate}
                            className="transition hover:text-[#0300B7] dark:hover:text-blue-400"
                          >
                            {tpl.namaTemplate} ({tpl.items.length} komp.)
                          </button>
                          {!tpl.isPreset ? (
                            <button
                              type="button"
                              aria-label={`Hapus template ${tpl.namaTemplate}`}
                              disabled={deleteTemplateMutation.isPending}
                              onClick={() => {
                                void deleteTemplateMutation.mutateAsync(tpl.id);
                              }}
                              className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Summary Alokasi Bobot */}
                <div className="rounded-[18px] border border-[#E7EBF6] bg-[#F8FAFF] p-4 dark:border-slate-800 dark:bg-slate-800/50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isWeightValid ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#197552] dark:text-emerald-400" />
                      ) : (
                        <AlertCircle
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isOverWeight
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-amber-600 dark:text-amber-400",
                          )}
                        />
                      )}
                      <span className="text-xs font-bold text-[#14213D] dark:text-slate-100">
                        Alokasi Bobot Rubrik ({rows.length}/{MAX_COMPONENTS}{" "}
                        komponen)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {!isLocked && rows.length > 1 ? (
                        <button
                          type="button"
                          onClick={handleDistributeEvenly}
                          title="Bagikan total 100% secara merata ke semua komponen"
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#E1E5F2] bg-white px-3 py-1 text-[11px] font-semibold text-[#0300B7] transition hover:border-[#0300B7] hover:bg-[#F2F5FF] dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-slate-700"
                        >
                          <Scale className="h-3.5 w-3.5" />
                          Bagi rata
                        </button>
                      ) : null}
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold tabular-nums",
                          isWeightValid
                            ? "bg-[#E2F7EE] text-[#197552] dark:bg-emerald-950/60 dark:text-emerald-300"
                            : isOverWeight
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
                        )}
                      >
                        {formatPercent(totalBobot)}% / 100%
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E7EBF6] dark:bg-slate-700">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        isWeightValid
                          ? "bg-[#197552] dark:bg-emerald-400"
                          : isOverWeight
                            ? "bg-rose-500"
                            : "bg-[#0300B7] dark:bg-blue-400",
                      )}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  <p className="mt-2 text-[11px] text-[#71809B] dark:text-slate-400">
                    {isWeightValid
                      ? "Total bobot sudah tepat 100% dan siap disimpan."
                      : isOverWeight
                        ? `Kelebihan ${formatPercent(Math.abs(remainingBobot))}% dari batas 100%. Kurangi bobot pada salah satu komponen.`
                        : `Kurang ${formatPercent(remainingBobot)}% lagi untuk mencapai total 100%.`}
                  </p>
                </div>

                {isLocked ? (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Rubrik terkunci karena sudah ada nilai mahasiswa yang
                      dipublikasikan secara resmi pada mata kuliah ini.
                    </span>
                  </div>
                ) : null}

                {feedback ? (
                  <div
                    role="status"
                    className={cn(
                      "rounded-2xl border px-4 py-3 text-xs font-semibold",
                      feedback.tone === "success"
                        ? "border-emerald-200 bg-[#E2F7EE] text-[#197552] dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
                    )}
                  >
                    {feedback.text}
                  </div>
                ) : null}

                {/* Daftar Kartu Komponen */}
                <div className="space-y-3">
                  {rows.map((row, idx) => {
                    const rowErrors = showValidation
                      ? rowErrorsList[idx]
                      : ({} as RowValidationErrors);
                    const numericWeight = Number(row.bobotPersen);
                    const weightOutOfRange =
                      Number.isFinite(numericWeight) &&
                      (numericWeight <= 0 || numericWeight > 100);

                    return (
                      <div
                        key={row.key}
                        className={cn(
                          "rounded-[18px] border bg-white p-4 transition dark:bg-slate-900/60",
                          rowErrors.namaKomponen ||
                            rowErrors.deskripsiKomponen ||
                            rowErrors.bobotPersen
                            ? "border-rose-300 bg-rose-50/20 dark:border-rose-800"
                            : "border-[#E7EBF6] hover:border-[#CFD7F0] dark:border-slate-700/80 dark:hover:border-slate-600",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-lg bg-[#EDEDFF] px-2 text-[11px] font-bold text-[#0300B7] dark:bg-blue-950/70 dark:text-blue-400">
                              #{idx + 1}
                            </span>
                            <span className="text-xs font-bold text-[#14213D] dark:text-slate-200">
                              Komponen Capaian
                            </span>
                          </div>

                          {!isLocked && rows.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(row.key)}
                              aria-label={`Hapus komponen ${idx + 1}`}
                              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Hapus
                            </button>
                          ) : null}
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_132px]">
                          <div>
                            <label
                              htmlFor={`rubrik-nama-${row.key}`}
                              className="mb-1.5 block text-[11px] font-bold text-[#4E5A73] dark:text-slate-300"
                            >
                              Nama Kompetensi{" "}
                              <span className="text-rose-500">*</span>
                            </label>
                            <input
                              id={`rubrik-nama-${row.key}`}
                              type="text"
                              maxLength={150}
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
                              placeholder="Contoh: Penguasaan Kompetensi Inti Mata Kuliah"
                              className={cn(
                                "min-h-[40px] w-full rounded-[10px] border bg-[#FBFCFF] px-3 text-xs font-medium text-[#14213D] outline-none transition focus:bg-white focus:ring-2 disabled:opacity-60 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400",
                                rowErrors.namaKomponen
                                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                                  : "border-[#E7EBF6] focus:border-[#0300B7] focus:ring-[#0300B7]/10 dark:border-slate-700 dark:focus:border-blue-400",
                              )}
                            />
                            {rowErrors.namaKomponen ? (
                              <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                                {rowErrors.namaKomponen}
                              </p>
                            ) : null}
                          </div>

                          <div>
                            <label
                              htmlFor={`rubrik-bobot-${row.key}`}
                              className="mb-1.5 block text-[11px] font-bold text-[#4E5A73] dark:text-slate-300"
                            >
                              Bobot (1–100%)
                            </label>
                            <div className="relative">
                              <input
                                id={`rubrik-bobot-${row.key}`}
                                type="number"
                                inputMode="decimal"
                                min={0}
                                max={100}
                                step="0.5"
                                disabled={isLocked}
                                value={row.bobotPersen}
                                onKeyDown={(e) => {
                                  if (["e", "E", "+", "-"].includes(e.key)) {
                                    e.preventDefault();
                                  }
                                }}
                                onFocus={(e) => e.currentTarget.select()}
                                onChange={(e) => {
                                  const rawStr = e.target.value.trim();
                                  if (rawStr === "") {
                                    setRows((prev) =>
                                      prev.map((item) =>
                                        item.key === row.key
                                          ? { ...item, bobotPersen: "0" }
                                          : item,
                                      ),
                                    );
                                    return;
                                  }

                                  const normalized =
                                    /^0\d+/.test(rawStr) &&
                                    !rawStr.startsWith("0.")
                                      ? String(Number(rawStr))
                                      : rawStr;

                                  const raw = Number(normalized);
                                  const clamped =
                                    Number.isFinite(raw) && raw > 100
                                      ? "100"
                                      : Number.isFinite(raw) && raw < 0
                                        ? "0"
                                        : normalized;

                                  setRows((prev) =>
                                    prev.map((item) =>
                                      item.key === row.key
                                        ? { ...item, bobotPersen: clamped }
                                        : item,
                                    ),
                                  );
                                }}
                                onBlur={() => {
                                  const raw = Number(row.bobotPersen);
                                  if (
                                    row.bobotPersen.trim() === "" ||
                                    !Number.isFinite(raw) ||
                                    raw < 0
                                  ) {
                                    setRows((prev) =>
                                      prev.map((item) =>
                                        item.key === row.key
                                          ? { ...item, bobotPersen: "0" }
                                          : item,
                                      ),
                                    );
                                  }
                                }}
                                className={cn(
                                  "min-h-[40px] w-full rounded-[10px] border bg-[#FBFCFF] pl-3 pr-7 text-left text-xs font-bold text-[#0300B7] tabular-nums outline-none transition focus:bg-white focus:ring-2 disabled:opacity-60 dark:bg-slate-800 dark:text-blue-400",
                                  rowErrors.bobotPersen ||
                                    (showValidation && weightOutOfRange)
                                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                                    : "border-[#E7EBF6] focus:border-[#0300B7] focus:ring-[#0300B7]/10 dark:border-slate-700 dark:focus:border-blue-400",
                                )}
                              />
                              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#71809B] dark:text-slate-400">
                                %
                              </span>
                            </div>
                            {rowErrors.bobotPersen ? (
                              <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                                {rowErrors.bobotPersen}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <div className="mt-3">
                          <div className="mb-1.5 flex items-center justify-between">
                            <label
                              htmlFor={`rubrik-desc-${row.key}`}
                              className="block text-[11px] font-bold text-[#4E5A73] dark:text-slate-300"
                            >
                              Deskripsi Indikator{" "}
                              <span className="text-rose-500">*</span>
                            </label>
                            <span className="text-[10px] text-[#71809B] tabular-nums dark:text-slate-400">
                              {row.deskripsiKomponen.length}/500
                            </span>
                          </div>
                          <textarea
                            id={`rubrik-desc-${row.key}`}
                            rows={2}
                            maxLength={500}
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
                            placeholder="Jelaskan indikator capaian pembelajaran yang dinilai pada komponen ini..."
                            className={cn(
                              "w-full resize-none rounded-[10px] border bg-[#FBFCFF] px-3 py-2 text-xs text-[#14213D] outline-none transition focus:bg-white focus:ring-2 disabled:opacity-60 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400",
                              rowErrors.deskripsiKomponen
                                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                                : "border-[#E7EBF6] focus:border-[#0300B7] focus:ring-[#0300B7]/10 dark:border-slate-700 dark:focus:border-blue-400",
                            )}
                          />
                          {rowErrors.deskripsiKomponen ? (
                            <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                              {rowErrors.deskripsiKomponen}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          {!rubrikQuery.isLoading && !rubrikQuery.isError ? (
            <div className="flex shrink-0 flex-col gap-2.5 border-t border-[#E7EBF6] bg-[#FBFCFF] px-4 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6 sm:py-4 dark:border-slate-800 dark:bg-slate-900">
              <div>
                {!isLocked && rows.length < MAX_COMPONENTS ? (
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-[#0300B7] bg-white px-4 text-xs font-bold text-[#0300B7] transition hover:bg-[#F2F5FF] sm:min-h-[40px] sm:w-auto dark:border-blue-400 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-slate-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah Komponen
                  </button>
                ) : null}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[#E7EBF6] bg-white px-4 text-xs font-bold text-[#14213D] transition hover:bg-[#F2F5FF] sm:min-h-[40px] sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {isLocked ? "Tutup" : "Batal"}
                </button>
                {!isLocked ? (
                  <button
                    type="button"
                    disabled={!isWeightValid || saveMutation.isPending}
                    onClick={() => void handleSave()}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[#0300B7] px-5 text-xs font-bold text-white transition hover:bg-[#020096] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:flex-none"
                  >
                    {saveMutation.isPending
                      ? "Menyimpan..."
                      : "Simpan Perubahan"}
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </ModalPortal>
  );
}
