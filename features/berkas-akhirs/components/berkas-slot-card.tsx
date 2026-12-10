"use client";

import Image from "next/image";
import { useRef, useState, type ChangeEvent } from "react";
import {
  FilePreviewModal,
  type FilePreviewData,
} from "@/components/uis/file-preview-modal";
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
  const [previewFile, setPreviewFile] = useState<FilePreviewData | null>(null);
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
        "relative flex min-h-[184px] flex-col justify-between rounded-[20px] p-[22px] transition-colors",
        isUploaded
          ? "border border-[#D6EEE5] bg-white shadow-[0px_10px_18px_rgba(32,45,104,0.07)] dark:border-emerald-700/60 dark:bg-slate-900 dark:shadow-none"
          : "border border-dashed border-[#CBD2E4] bg-white/65 dark:border-slate-700 dark:bg-slate-900/70",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
        className="sr-only"
      />

      <span className="font-heading absolute right-[22px] top-[14px] text-[18px] font-semibold leading-normal text-[#D7DCEA] dark:text-slate-600">
        {slot.nomorSlot}
      </span>

      <div className="flex items-start justify-between gap-3">
        <div
          aria-hidden="true"
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px]",
            isUploaded
              ? "bg-[#E2F7EE] dark:bg-emerald-950/60"
              : "bg-[#E9EAFF] dark:bg-slate-800",
          )}
        >
          {isUploaded ? (
            <Image
              src="/assets/icons/berkas-akhir/doc-check.svg"
              alt=""
              width={26}
              height={26}
              className="h-[26px] w-[26px] shrink-0"
            />
          ) : (
            <Image
              src="/assets/icons/berkas-akhir/cloud-upload.svg"
              alt=""
              width={26}
              height={26}
              className="h-[26px] w-[26px] shrink-0 dark:brightness-0 dark:invert"
            />
          )}
        </div>
      </div>

      <div className="my-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-heading text-[15px] font-normal leading-snug text-[#14213D] dark:text-slate-100">
            {slot.label}
          </h3>
          {!slot.isRequired ? (
            <StatusBadge
              tone="info"
              className="bg-[#DCF4FF] px-[7px] py-1 text-[10.5px] font-bold text-[#126792] dark:bg-sky-950/60 dark:text-sky-300"
            >
              Opsional
            </StatusBadge>
          ) : null}
        </div>
        <p className="mt-1 truncate text-[12px] font-normal text-[#71809B] dark:text-slate-400">
          {isUploaded
            ? extractFileName(slot.fileUrl)
            : "Klik atau letakkan dokumen PDF di sini"}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {isUploaded ? (
          <>
            <StatusBadge
              tone="success"
              className="bg-[#E2F7EE] px-2.5 py-1.5 text-[11.5px] font-bold text-[#197552] dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              <Image
                src="/assets/icons/berkas-akhir/check-badge.svg"
                alt=""
                width={13}
                height={13}
                className="h-[13px] w-[13px] shrink-0"
              />
              <span>Terunggah · {formatUploadedDate(slot.uploadedAt)}</span>
            </StatusBadge>

            <div className="flex items-center gap-2">
              {slot.fileUrl ? (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewFile({
                      url: slot.fileUrl!,
                      title: slot.label,
                      fileName: extractFileName(slot.fileUrl),
                    })
                  }
                  className="inline-flex min-h-[36px] items-center rounded-lg px-2 py-1 text-[12px] font-bold text-[#0300B7] hover:bg-brand-soft dark:text-blue-400 dark:hover:bg-slate-800"
                >
                  Lihat
                </button>
              ) : null}

              {isEditable ? (
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex min-h-[36px] items-center rounded-lg px-2 py-1 text-[12px] font-bold text-[#14213D] hover:bg-brand-soft disabled:opacity-60 dark:text-slate-100 dark:hover:bg-slate-800"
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
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-1 py-1 text-[12.5px] font-bold text-[#0300B7] hover:underline disabled:opacity-50 dark:text-blue-400"
          >
            <span>{isUploading ? "Mengunggah PDF..." : "Pilih berkas"}</span>
            <Image
              src="/assets/icons/berkas-akhir/chevron-right.svg"
              alt=""
              width={14}
              height={14}
              className="h-[14px] w-[14px] shrink-0 dark:brightness-0 dark:invert"
            />
          </button>
        )}
      </div>

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </article>
  );
}
