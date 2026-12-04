"use client";

import { useRef, type ChangeEvent } from "react";
import { StatusBadge } from "@/components/uis/status-badge";
import type {
  BerkasSlotItemDto,
  BerkasSlotKeyType,
} from "@/features/berkas-akhirs/types/berkas-akhir.type";
import { cn } from "@/utils/cn";

interface BerkasSlotCardProps {
  slot: BerkasSlotItemDto;
  isEditable: boolean;
  isUploading: boolean;
  onSelectFile: (slotKey: BerkasSlotKeyType, file: File) => void;
}

const shortDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
});

function formatUploadedDate(raw: string | null): string {
  if (!raw) {
    return "Baru saja";
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return shortDateFormatter.format(parsed);
}

function extractFileName(fileUrl: string | null): string {
  if (!fileUrl) {
    return "";
  }
  const clean = fileUrl.split("?")[0]?.split("#")[0] ?? "";
  return clean.split("/").pop() ?? "dokumen.pdf";
}

export function BerkasSlotCard({
  slot,
  isEditable,
  isUploading,
  onSelectFile,
}: BerkasSlotCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isUploaded = Boolean(slot.fileUrl);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    onSelectFile(slot.key, file);
  };

  return (
    <article
      className={cn(
        "flex min-h-[184px] flex-col justify-between rounded-[20px] bg-white p-5 transition-colors dark:bg-slate-900",
        isUploaded
          ? "border border-[#A7F3D0] shadow-card dark:border-emerald-700/60"
          : "border border-dashed border-slate-300 dark:border-slate-700",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
        className="sr-only"
      />

      <div className="flex items-start justify-between gap-3">
        <div
          aria-hidden="true"
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
            isUploaded
              ? "bg-[#D1FAE5] text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-300"
              : "bg-brand-soft text-brand-royal dark:bg-slate-800 dark:text-blue-400",
          )}
        >
          {isUploaded ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <path d="m9 15 2 2 4-4" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          )}
        </div>

        <span className="font-heading text-[14px] font-bold text-slate-400">
          {slot.nomorSlot}
        </span>
      </div>

      <div className="my-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-heading text-[15px] font-extrabold text-brand-ink dark:text-slate-100">
            {slot.label}
          </h3>
          {!slot.isRequired ? (
            <StatusBadge tone="info">Opsional</StatusBadge>
          ) : null}
        </div>
        <p className="mt-1 truncate text-[12px] text-brand-muted dark:text-slate-400">
          {isUploaded
            ? extractFileName(slot.fileUrl)
            : "Klik atau letakkan dokumen PDF di sini"}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {isUploaded ? (
          <>
            <StatusBadge tone="success">
              ✓ Terunggah · {formatUploadedDate(slot.uploadedAt)}
            </StatusBadge>

            <div className="flex items-center gap-2">
              {slot.fileUrl ? (
                <a
                  href={slot.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center rounded-lg px-2 py-1 text-[12px] font-bold text-brand-royal hover:bg-brand-soft dark:text-blue-400 dark:hover:bg-slate-800"
                >
                  Lihat
                </a>
              ) : null}

              {isEditable ? (
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex min-h-[36px] items-center rounded-lg px-2 py-1 text-[12px] font-bold text-brand-ink hover:bg-brand-soft disabled:opacity-60 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  {isUploading ? "Mengunggah..." : "Ganti"}
                </button>
              ) : null}
            </div>
          </>
        ) : (
          <button
            type="button"
            disabled={!isEditable || isUploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-1 py-1 text-[12.5px] font-bold text-brand-royal hover:underline disabled:opacity-50 dark:text-blue-400"
          >
            <span>{isUploading ? "Mengunggah PDF..." : "Pilih berkas"}</span>
            <span aria-hidden="true">&rsaquo;</span>
          </button>
        )}
      </div>
    </article>
  );
}
