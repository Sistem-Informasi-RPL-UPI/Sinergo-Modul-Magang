"use client";

import { useEffect, useRef, useState } from "react";
import { CloseCrossIcon } from "@/components/layouts/nav-icons";
import {
  FilePreviewModal,
  type FilePreviewData,
} from "@/components/uis/file-preview-modal";
import { ModalPortal } from "@/components/uis/modal-portal";
import { StatusBadge } from "@/components/uis/status-badge";
import { LogbookStatusBadge } from "@/features/logbooks/components/logbook-status-badge";
import type { LogbookItemDto } from "@/features/logbooks/types/logbook.type";

interface LogbookBuktiModalProps {
  logbook: LogbookItemDto | null;
  onClose: () => void;
}

const modalDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatLogbookDate(raw: string): string {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return modalDateFormatter.format(parsed);
}

export function LogbookBuktiModal({
  logbook,
  onClose,
}: LogbookBuktiModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [previewFile, setPreviewFile] = useState<FilePreviewData | null>(null);

  useEffect(() => {
    if (!logbook) {
      return;
    }

    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [logbook, onClose]);

  if (!logbook) {
    return null;
  }

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[65] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4 dark:bg-slate-950/75"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bukti-modal-title"
        className="flex max-h-[92dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-[26px] rounded-b-none bg-white shadow-[0_24px_48px_rgba(15,23,42,0.22)] sm:max-h-[90dvh] sm:rounded-[24px] dark:border dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 bg-gradient-to-r from-brand-deep to-brand-bright px-5 py-4 text-white sm:px-6 sm:py-5">
          <div>
            <h3
              id="bukti-modal-title"
              className="font-heading text-[18px] font-extrabold"
            >
              Detail &amp; Bukti Kegiatan
            </h3>
            <p className="mt-0.5 text-[12.5px] text-white/85">
              {formatLogbookDate(logbook.tanggal)} ·{" "}
              {logbook.jenisCatatan === "REKAP_BULANAN"
                ? `Bulan ${logbook.mingguKe}`
                : `Minggu ${logbook.mingguKe}`}
            </p>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau bukti"
            className="inline-flex h-11 w-11 -mr-2 -mt-1 shrink-0 items-center justify-center rounded-full bg-white/20 text-white transition-colors hover:bg-white/30"
          >
            <CloseCrossIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge tone="info">
              {logbook.jenisCatatan === "REKAP_BULANAN"
                ? "Rekap Bulanan"
                : "Mingguan"}
            </StatusBadge>
            <LogbookStatusBadge status={logbook.statusValidasi} />
          </div>

          <div>
            <p className="text-[11.5px] font-bold text-brand-muted dark:text-slate-400">
              Deskripsi Kegiatan
            </p>
            <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-brand-ink dark:text-slate-100">
              {logbook.deskripsiKegiatan}
            </p>
          </div>

          {logbook.catatanPembimbing ? (
            <div className="rounded-[14px] border border-brand-border bg-brand-soft p-3.5 dark:border-slate-700 dark:bg-slate-800">
              <p className="text-[11.5px] font-bold text-brand-ink dark:text-slate-100">
                Catatan Dosen Pembimbing
              </p>
              <p className="mt-1 text-[13px] text-brand-muted dark:text-slate-300">
                {logbook.catatanPembimbing}
              </p>
            </div>
          ) : null}

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="min-w-0 truncate text-[11.5px] font-bold text-brand-muted dark:text-slate-400">
                Foto Bukti ({logbook.namaFileBukti})
              </p>
              <button
                type="button"
                onClick={() =>
                  setPreviewFile({
                    url: logbook.fotoBuktiUrl,
                    title: "Foto Bukti Logbook",
                    fileName: logbook.namaFileBukti,
                  })
                }
                className="inline-flex min-h-[40px] shrink-0 items-center px-2 -mr-2 text-[12px] font-bold text-brand-royal hover:underline sm:min-h-0 sm:px-0 sm:mr-0 dark:text-blue-400"
              >
                Buka ukuran penuh
              </button>
            </div>
            <div className="overflow-hidden rounded-[16px] border border-brand-border bg-brand-soft dark:border-slate-700 dark:bg-slate-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logbook.fotoBuktiUrl}
                alt={`Bukti logbook ${logbook.namaFileBukti}`}
                className="max-h-[300px] w-full object-contain"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-deep to-brand-royal px-6 py-2 text-[13px] font-bold text-white shadow-nav-active sm:w-auto"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </ModalPortal>
  );
}
