"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { CloseCrossIcon } from "@/components/layouts/nav-icons";
import { ModalPortal } from "@/components/uis/modal-portal";
import { useUpdatePanduanBerkasMutation } from "@/features/berkas-akhirs/hooks/use-berkas-akhirs";
import type { PanduanBerkasDto } from "@/features/berkas-akhirs/schemas/panduan-berkas.schema";
import { getApiErrorMessage } from "@/libs/axios";

interface PanduanCatatanEditModalProps {
  isOpen: boolean;
  initialData: PanduanBerkasDto;
  onClose: () => void;
  onSaved?: () => void;
}

export function PanduanCatatanEditModal({
  isOpen,
  initialData,
  onClose,
  onSaved,
}: PanduanCatatanEditModalProps) {
  const updateMutation = useUpdatePanduanBerkasMutation();

  const [judulTranskrip, setJudulTranskrip] = useState(
    initialData.judulTranskrip,
  );
  const [catatanTranskrip, setCatatanTranskrip] = useState<string[]>(
    initialData.catatanTranskrip,
  );
  const [judulPks, setJudulPks] = useState(initialData.judulPks);
  const [catatanPks, setCatatanPks] = useState<string[]>(
    initialData.catatanPks,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  if (!isOpen) {
    return null;
  }

  const handleSave = async () => {
    setErrorMsg(null);
    const cleanedTranskrip = catatanTranskrip
      .map((item) => item.trim())
      .filter(Boolean);
    const cleanedPks = catatanPks.map((item) => item.trim()).filter(Boolean);

    if (judulTranskrip.trim().length < 3 || judulPks.trim().length < 3) {
      setErrorMsg("Judul masing-masing kartu catatan minimal 3 karakter.");
      return;
    }
    if (cleanedTranskrip.length === 0 || cleanedPks.length === 0) {
      setErrorMsg("Masing-masing kartu wajib memiliki minimal 1 poin catatan.");
      return;
    }

    try {
      await updateMutation.mutateAsync({
        judulTranskrip: judulTranskrip.trim(),
        catatanTranskrip: cleanedTranskrip,
        judulPks: judulPks.trim(),
        catatanPks: cleanedPks,
      });
      onSaved?.();
      onClose();
    } catch (err) {
      setErrorMsg(
        getApiErrorMessage(err, "Gagal menyimpan catatan panduan berkas akhir."),
      );
    }
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-[3px] sm:items-center sm:p-4 dark:bg-slate-950/80"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-panduan-title"
          className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[26px] rounded-b-none border border-[#EAEEF8] bg-white shadow-2xl sm:max-h-[88dvh] sm:rounded-[24px] dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#EAEEF8] px-5 py-4 sm:px-6 dark:border-slate-800">
            <div>
              <h2
                id="edit-panduan-title"
                className="font-heading text-base font-bold text-[#14213D] sm:text-lg dark:text-slate-100"
              >
                Edit Catatan Panduan Berkas Akhir
              </h2>
              <p className="mt-0.5 text-xs text-[#71809B] dark:text-slate-400">
                Perubahan langsung tampil di halaman Pengumpulan Berkas Akhir
                Mahasiswa. Tautan (https://...) otomatis menjadi link aktif.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <CloseCrossIcon className="h-5 w-5" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-5 sm:p-6">
            {errorMsg ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
              >
                {errorMsg}
              </div>
            ) : null}

            {/* Kartu 1: Transkrip Nilai */}
            <div className="space-y-3 rounded-2xl border border-[#EAEEF8] bg-[#F8FAFF]/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div>
                <label
                  htmlFor="judul-transkrip"
                  className="block text-xs font-bold text-[#14213D] dark:text-slate-200"
                >
                  Judul Kartu 1 (Transkrip Nilai)
                </label>
                <input
                  id="judul-transkrip"
                  type="text"
                  value={judulTranskrip}
                  onChange={(e) => setJudulTranskrip(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#EAEEF8] bg-white px-3.5 py-2 text-sm text-[#14213D] outline-none focus:border-[#09198F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#14213D] dark:text-slate-200">
                    Poin Catatan ({catatanTranskrip.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCatatanTranskrip((prev) => [...prev, ""])
                    }
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#09198F] transition hover:bg-[#DFE6FF] dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tambah poin</span>
                  </button>
                </div>

                {catatanTranskrip.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="mt-2 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-xs font-bold text-[#09198F] dark:bg-blue-950/70 dark:text-blue-300">
                      {idx + 1}
                    </span>
                    <textarea
                      rows={2}
                      value={item}
                      onChange={(e) =>
                        setCatatanTranskrip((prev) =>
                          prev.map((v, i) => (i === idx ? e.target.value : v)),
                        )
                      }
                      className="w-full rounded-xl border border-[#EAEEF8] bg-white px-3 py-2 text-xs leading-relaxed text-[#14213D] outline-none focus:border-[#09198F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      disabled={catatanTranskrip.length <= 1}
                      onClick={() =>
                        setCatatanTranskrip((prev) =>
                          prev.filter((_, i) => i !== idx),
                        )
                      }
                      aria-label={`Hapus poin ${idx + 1}`}
                      className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Kartu 2: PKS */}
            <div className="space-y-3 rounded-2xl border border-[#EAEEF8] bg-[#F8FAFF]/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div>
                <label
                  htmlFor="judul-pks"
                  className="block text-xs font-bold text-[#14213D] dark:text-slate-200"
                >
                  Judul Kartu 2 (Dokumen PKS)
                </label>
                <input
                  id="judul-pks"
                  type="text"
                  value={judulPks}
                  onChange={(e) => setJudulPks(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#EAEEF8] bg-white px-3.5 py-2 text-sm text-[#14213D] outline-none focus:border-[#09198F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#14213D] dark:text-slate-200">
                    Poin Catatan ({catatanPks.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setCatatanPks((prev) => [...prev, ""])}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#09198F] transition hover:bg-[#DFE6FF] dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tambah poin</span>
                  </button>
                </div>

                {catatanPks.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="mt-2 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-xs font-bold text-[#09198F] dark:bg-blue-950/70 dark:text-blue-300">
                      {idx + 1}
                    </span>
                    <textarea
                      rows={3}
                      value={item}
                      onChange={(e) =>
                        setCatatanPks((prev) =>
                          prev.map((v, i) => (i === idx ? e.target.value : v)),
                        )
                      }
                      className="w-full rounded-xl border border-[#EAEEF8] bg-white px-3 py-2 text-xs leading-relaxed text-[#14213D] outline-none focus:border-[#09198F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      disabled={catatanPks.length <= 1}
                      onClick={() =>
                        setCatatanPks((prev) =>
                          prev.filter((_, i) => i !== idx),
                        )
                      }
                      aria-label={`Hapus poin ${idx + 1}`}
                      className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#EAEEF8] px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-3.5 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-[#EAEEF8] bg-white px-4 text-xs font-semibold text-[#14213D] transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={updateMutation.isPending}
              onClick={() => {
                void handleSave();
              }}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#09198F] px-5 text-xs font-semibold text-white transition hover:bg-[#071474] disabled:opacity-60"
            >
              {updateMutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
