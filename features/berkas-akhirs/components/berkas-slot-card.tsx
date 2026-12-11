"use client";

import Image from "next/image";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ExternalLink, FileDown, Link2, RefreshCw } from "lucide-react";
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
  isSyncingLogbook?: boolean;
  onSelectFile: (slotKey: BerkasSlotKeyType, file: File) => void;
  onSaveLink?: (slotKey: BerkasSlotKeyType, url: string) => Promise<boolean>;
  onSyncLogbook?: () => void;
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
  return clean.split("/").pop() ?? "dokumen";
}

function getInputAccept(slotKey: BerkasSlotKeyType): string {
  if (slotKey === "drafPks") {
    return ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  return ".pdf,application/pdf";
}

function getDefaultHint(slotKey: BerkasSlotKeyType): string {
  if (slotKey === "drafPks") {
    return "Format DOCX atau PDF, sudah ditandatangani mitra (lihat panduan).";
  }
  if (slotKey === "presentasi") {
    return "Tautan video rekaman presentasi aplikasi/kegiatan (Google Drive, YouTube, dll.), maks. 10 menit.";
  }
  if (slotKey === "logbook") {
    return "Unggah PDF manual atau sinkronkan langsung dari Logbook.";
  }
  if (slotKey === "transkripInstansi") {
    return "Gunakan transkrip dari tempat MBKM atau format Panduan P3NK.";
  }
  return "Klik pilih berkas untuk mengunggah dokumen PDF.";
}

function validateHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "Tautan rekaman presentasi wajib diisi.";
  }
  if (trimmed.length > 255) {
    return "Tautan maksimal 255 karakter.";
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "Tautan wajib diawali http:// atau https://.";
    }
    return null;
  } catch {
    return "Masukkan URL yang valid (contoh: https://drive.google.com/...).";
  }
}

export function BerkasSlotCard({
  slot,
  isEditable,
  isUploading,
  isSyncingLogbook = false,
  onSelectFile,
  onSaveLink,
  onSyncLogbook,
}: BerkasSlotCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewFile, setPreviewFile] = useState<FilePreviewData | null>(null);
  const [isEditingLink, setIsEditingLink] = useState(false);
  const [linkInput, setLinkInput] = useState(slot.fileUrl ?? "");
  const [linkError, setLinkError] = useState<string | null>(null);
  const isUploaded = Boolean(slot.fileUrl);
  const isLinkSlot = slot.key === "presentasi";
  const isLogbookSlot = slot.key === "logbook";
  const isBusy = isUploading || (isLogbookSlot && isSyncingLogbook);

  const handleLinkSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!onSaveLink) {
      return;
    }
    const validationError = validateHttpUrl(linkInput);
    if (validationError) {
      setLinkError(validationError);
      return;
    }
    setLinkError(null);
    const saved = await onSaveLink(slot.key, linkInput.trim());
    if (saved) {
      setIsEditingLink(false);
    }
  };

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
        "relative flex h-full flex-col rounded-[20px] p-5 transition-colors",
        isUploaded
          ? "border border-[#D6EEE5] bg-white shadow-[0px_10px_18px_rgba(32,45,104,0.07)] dark:border-emerald-700/60 dark:bg-slate-900 dark:shadow-none"
          : "border border-dashed border-[#CBD2E4] bg-white/75 dark:border-slate-700 dark:bg-slate-900/70",
      )}
    >
      {!isLinkSlot ? (
        <input
          ref={inputRef}
          type="file"
          accept={getInputAccept(slot.key)}
          onChange={handleFileChange}
          className="sr-only"
        />
      ) : null}

      {/* Baris atas: ikon, badge format/opsional, dan nomor slot */}
      <div className="flex items-start justify-between gap-3">
        <div
          aria-hidden="true"
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]",
            isUploaded
              ? "bg-[#E2F7EE] dark:bg-emerald-950/60"
              : "bg-[#E9EAFF] dark:bg-slate-800",
          )}
        >
          {isUploaded ? (
            <Image
              src="/assets/icons/berkas-akhir/doc-check.svg"
              alt=""
              width={24}
              height={24}
              className="h-6 w-6 shrink-0"
            />
          ) : isLinkSlot ? (
            <Link2
              className="h-5 w-5 shrink-0 text-[#09198F] dark:text-blue-400"
              aria-hidden="true"
            />
          ) : (
            <Image
              src="/assets/icons/berkas-akhir/cloud-upload.svg"
              alt=""
              width={24}
              height={24}
              className="h-6 w-6 shrink-0 dark:brightness-0 dark:invert"
            />
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <StatusBadge
              tone="neutral"
              className="bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            >
              {slot.acceptedFormats}
            </StatusBadge>
            {!slot.isRequired ? (
              <StatusBadge
                tone="info"
                className="bg-[#DCF4FF] px-2 py-0.5 text-[10.5px] font-bold text-[#126792] dark:bg-sky-950/60 dark:text-sky-300"
              >
                Opsional
              </StatusBadge>
            ) : null}
          </div>
          <span className="font-heading text-[17px] font-semibold leading-none text-[#CBD2E4] dark:text-slate-600">
            {slot.nomorSlot}
          </span>
        </div>
      </div>

      {/* Konten tengah: rata atas agar semua kartu sejajar rapi */}
      <div className="mt-4 flex-1 space-y-2">
        <h3 className="font-heading text-[15px] font-semibold leading-snug text-[#14213D] dark:text-slate-100">
          {slot.label}
        </h3>

        <p
          title={
            isLinkSlot
              ? `Contoh tautan: ${slot.subjectFileFormat}`
              : `Subject file: ${slot.subjectFileFormat}`
          }
          className="inline-block max-w-full break-all whitespace-normal rounded-lg bg-[#F5F7FF] px-2.5 py-1 font-mono text-[11px] font-medium leading-snug text-[#3F4D6B] dark:bg-slate-800/90 dark:text-slate-300"
        >
          {slot.subjectFileFormat}
        </p>

        {isLinkSlot && isEditingLink ? (
          <form onSubmit={handleLinkSubmit} className="space-y-2 pt-1">
            <input
              type="url"
              value={linkInput}
              onChange={(event) => {
                setLinkInput(event.target.value);
                if (linkError) {
                  setLinkError(null);
                }
              }}
              placeholder="https://drive.google.com/..."
              maxLength={255}
              autoFocus
              disabled={isBusy}
              aria-label="Tautan rekaman presentasi"
              className="w-full rounded-xl border border-[#CBD2E4] bg-white px-3 py-2 text-xs text-[#14213D] outline-none transition focus:border-[#09198F] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400"
            />
            {linkError ? (
              <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {linkError}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex min-h-[34px] items-center justify-center rounded-lg bg-[#09198F] px-3 py-1 text-[11.5px] font-bold text-white transition hover:bg-[#071474] disabled:opacity-60"
              >
                {isUploading ? "Menyimpan..." : "Simpan tautan"}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setIsEditingLink(false);
                  setLinkError(null);
                  setLinkInput(slot.fileUrl ?? "");
                }}
                className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-[#EAEEF8] bg-white px-3 py-1 text-[11.5px] font-semibold text-[#71809B] transition hover:text-[#14213D] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Batal
              </button>
            </div>
          </form>
        ) : (
          <p
            className={cn(
              "line-clamp-2 text-[12px] leading-relaxed text-[#71809B] dark:text-slate-400",
              isLinkSlot && isUploaded && "break-all",
            )}
          >
            {isUploaded
              ? isLinkSlot
                ? slot.fileUrl
                : (slot.displayFileName ?? extractFileName(slot.fileUrl))
              : getDefaultHint(slot.key)}
          </p>
        )}
      </div>

      {/* Aksi khusus slot Logbook */}
      {isLogbookSlot ? (
        <div className="mt-3 grid grid-cols-2 gap-2 pt-1 sm:flex sm:flex-wrap sm:items-center">
          {isEditable && onSyncLogbook ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={onSyncLogbook}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#EEF2FF] px-2.5 py-1 text-[11.5px] font-bold text-[#09198F] transition hover:bg-[#DFE6FF] disabled:opacity-60 sm:min-h-[34px] dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-950"
            >
              <RefreshCw
                className={cn(
                  "h-3.5 w-3.5 shrink-0",
                  isSyncingLogbook && "animate-spin",
                )}
                aria-hidden="true"
              />
              <span>
                {isSyncingLogbook ? "Menyinkronkan..." : "Sinkronkan"}
              </span>
            </button>
          ) : null}
          <a
            href="/api/logbooks/export-pdf"
            download
            className={cn(
              "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#EAEEF8] bg-white px-2.5 py-1 text-[11.5px] font-bold text-[#14213D] transition hover:border-[#09198F] hover:text-[#09198F] sm:min-h-[34px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-400",
              !(isEditable && onSyncLogbook) && "col-span-2",
            )}
          >
            <FileDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Export PDF</span>
          </a>
        </div>
      ) : null}

      {/* Footer: selalu rata bawah */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F3FA] pt-3 dark:border-slate-800">
        {isUploaded ? (
          <>
            <StatusBadge
              tone="success"
              className="bg-[#E2F7EE] px-2.5 py-1 text-[11.5px] font-bold text-[#197552] dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              <Image
                src="/assets/icons/berkas-akhir/check-badge.svg"
                alt=""
                width={13}
                height={13}
                className="h-[13px] w-[13px] shrink-0"
              />
              <span>
                {isLinkSlot ? "Tersimpan" : "Terunggah"} ·{" "}
                {formatUploadedDate(slot.uploadedAt)}
              </span>
            </StatusBadge>

            <div className="flex items-center gap-1.5">
              {slot.fileUrl ? (
                isLinkSlot ? (
                  <a
                    href={slot.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-3 py-1 text-[12px] font-bold text-[#0300B7] hover:bg-brand-soft sm:min-h-[36px] sm:px-2.5 dark:text-blue-400 dark:hover:bg-slate-800"
                  >
                    <span>Buka</span>
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewFile({
                        url: slot.fileUrl!,
                        title: slot.label,
                        fileName:
                          slot.displayFileName ?? extractFileName(slot.fileUrl),
                      })
                    }
                    className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-1 text-[12px] font-bold text-[#0300B7] hover:bg-brand-soft sm:min-h-[36px] sm:px-2.5 dark:text-blue-400 dark:hover:bg-slate-800"
                  >
                    Lihat
                  </button>
                )
              ) : null}

              {isEditable ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    if (isLinkSlot) {
                      setLinkInput(slot.fileUrl ?? "");
                      setLinkError(null);
                      setIsEditingLink(true);
                      return;
                    }
                    inputRef.current?.click();
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-1 text-[12px] font-bold text-[#14213D] hover:bg-brand-soft disabled:opacity-60 sm:min-h-[36px] sm:px-2.5 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  {isUploading
                    ? isLinkSlot
                      ? "Menyimpan..."
                      : "Mengunggah..."
                    : "Ganti"}
                </button>
              ) : null}
            </div>
          </>
        ) : (
          <button
            type="button"
            disabled={!isEditable || isBusy}
            onClick={() => {
              if (isLinkSlot) {
                setLinkInput("");
                setLinkError(null);
                setIsEditingLink(true);
                return;
              }
              inputRef.current?.click();
            }}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 py-1 -ml-2 text-[12.5px] font-bold text-[#0300B7] hover:underline disabled:opacity-50 sm:min-h-[36px] sm:px-1 sm:ml-0 dark:text-blue-400"
          >
            <span>
              {isUploading
                ? isLinkSlot
                  ? "Menyimpan tautan..."
                  : "Mengunggah berkas..."
                : isLinkSlot
                  ? "Masukkan tautan"
                  : "Pilih berkas"}
            </span>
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
