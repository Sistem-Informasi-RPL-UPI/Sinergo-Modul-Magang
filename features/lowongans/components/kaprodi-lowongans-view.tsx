"use client";

import { useState } from "react";
import { KaprodiAnalitikSection } from "@/features/lowongans/components/kaprodi-analitik-section";
import { KelolaLowonganSection } from "@/features/lowongans/components/kelola-lowongan-section";
import { LowonganFormModal } from "@/features/lowongans/components/lowongan-form-modal";
import { cn } from "@/utils/cn";

export function KaprodiLowongansView() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLowonganId, setEditingLowonganId] = useState<string | null>(
    null,
  );
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const handleOpenCreate = () => {
    setFeedback(null);
    setEditingLowonganId(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (id: string) => {
    setFeedback(null);
    setEditingLowonganId(id);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-[22px] font-medium tracking-tight text-slate-900 sm:text-[26px] md:text-[28px] dark:text-white">
            Kelola Lowongan
          </h1>
          <p className="mt-0.5 text-[13.5px] text-slate-500 dark:text-slate-400">
            Publikasikan dan perbarui informasi lowongan magang untuk mahasiswa.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#0000A3] px-5 text-xs font-semibold text-white shadow-nav-active transition hover:bg-[#000085]"
        >
          <img
            src="/assets/icons/lowongan/plus.svg"
            alt=""
            className="h-4 w-4 object-contain"
            aria-hidden="true"
          />
          <span>Tambah lowongan</span>
        </button>
      </div>

      {feedback ? (
        <div
          role="status"
          className={cn(
            "rounded-2xl border px-4 py-3 text-sm font-medium",
            feedback.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300",
          )}
        >
          {feedback.text}
        </div>
      ) : null}

      <KaprodiAnalitikSection />

      <KelolaLowonganSection
        onEditLowongan={handleOpenEdit}
        onFeedback={setFeedback}
      />

      <LowonganFormModal
        isOpen={modalOpen}
        editingLowonganId={editingLowonganId}
        onClose={() => setModalOpen(false)}
        onSuccessMessage={(text) =>
          setFeedback({
            tone: "success",
            text,
          })
        }
      />
    </div>
  );
}
