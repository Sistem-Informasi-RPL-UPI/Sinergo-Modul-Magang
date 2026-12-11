"use client";

import { useEffect, useRef } from "react";
import { Download, FileText } from "lucide-react";
import { CloseCrossIcon } from "@/components/layouts/nav-icons";
import { ModalPortal } from "@/components/uis/modal-portal";

export interface FilePreviewData {
  url: string;
  title: string;
  fileName?: string;
  downloadUrl?: string;
  previewType?: "image";
}

export interface FilePreviewModalProps {
  file: FilePreviewData | null;
  onClose: () => void;
}

const IMAGE_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "bmp",
  "svg",
  "avif",
]);

const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "ogg"]);
const OFFICE_DOC_EXTENSIONS = new Set(["docx", "doc", "xlsx", "xls", "pptx", "ppt"]);

function getExtension(value: string): string {
  const clean = value.split("?")[0]?.split("#")[0] ?? "";
  const dotIndex = clean.lastIndexOf(".");
  if (dotIndex === -1) {
    return "";
  }
  return clean.slice(dotIndex + 1).toLowerCase();
}

function matchesExtensionSet(
  set: ReadonlySet<string>,
  url: string,
  fileName?: string,
): boolean {
  if (set.has(getExtension(url))) {
    return true;
  }
  if (fileName && set.has(getExtension(fileName))) {
    return true;
  }
  return false;
}

function isImageFile(url: string, fileName?: string): boolean {
  return matchesExtensionSet(IMAGE_EXTENSIONS, url, fileName);
}

function isVideoFile(url: string, fileName?: string): boolean {
  return matchesExtensionSet(VIDEO_EXTENSIONS, url, fileName);
}

function isOfficeDocFile(url: string, fileName?: string): boolean {
  return matchesExtensionSet(OFFICE_DOC_EXTENSIONS, url, fileName);
}

export function FilePreviewModal({ file, onClose }: FilePreviewModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!file) {
      return;
    }

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [file, onClose]);

  if (!file) {
    return null;
  }

  const isImage =
    file.previewType === "image" || isImageFile(file.url, file.fileName);
  const isVideo = isVideoFile(file.url, file.fileName);
  const isOfficeDoc = isOfficeDocFile(file.url, file.fileName);
  const downloadHref = file.downloadUrl ?? file.url;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-[3px] sm:items-center sm:p-4 md:p-6 dark:bg-slate-950/80"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="file-preview-modal-title"
          className="flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[26px] rounded-b-none border border-brand-border/80 bg-white shadow-2xl sm:h-[88dvh] sm:rounded-[24px] dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-6 sm:py-4 dark:border-slate-800">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#0300B7] sm:flex dark:bg-blue-950/60 dark:text-blue-400">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2
                  id="file-preview-modal-title"
                  className="truncate font-heading text-[15px] font-bold text-brand-ink sm:text-[17px] dark:text-slate-100"
                >
                  {file.title}
                </h2>
                {file.fileName ? (
                  <p className="truncate text-[11.5px] text-brand-muted dark:text-slate-400">
                    {file.fileName}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <a
                href={downloadHref}
                download={file.fileName || true}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-brand-border bg-white px-3.5 py-2 text-[12px] font-bold text-brand-ink transition-colors hover:border-brand-royal hover:text-brand-royal sm:px-4 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-400"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Unduh</span>
              </a>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Tutup pratinjau berkas"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-brand-ink dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100"
              >
                <CloseCrossIcon className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative min-h-0 flex-1 overflow-auto overscroll-contain bg-slate-100/80 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:p-4 dark:bg-slate-950/60">
            {isImage ? (
              <div className="flex h-full w-full items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={file.url}
                  alt={file.title}
                  className="max-h-full max-w-full rounded-xl object-contain shadow-sm"
                />
              </div>
            ) : isVideo ? (
              <div className="flex h-full w-full items-center justify-center">
                <video
                  src={file.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-full w-full max-w-4xl rounded-xl bg-black shadow-sm"
                >
                  Browser Anda tidak mendukung pemutaran video MP4 secara
                  langsung.
                </video>
              </div>
            ) : isOfficeDoc ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-4 rounded-xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400">
                  <FileText className="h-7 w-7" aria-hidden="true" />
                </div>
                <div className="max-w-md space-y-1">
                  <p className="font-heading text-base font-bold text-brand-ink dark:text-slate-100">
                    Pratinjau langsung tidak tersedia untuk dokumen Word (.docx)
                  </p>
                  <p className="text-xs text-brand-muted dark:text-slate-400">
                    Silakan unduh berkas ini untuk membukanya di Microsoft Word,
                    LibreOffice, atau Google Docs.
                  </p>
                </div>
                <a
                  href={downloadHref}
                  download={file.fileName || true}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#09198F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#071474]"
                >
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Unduh Dokumen</span>
                </a>
              </div>
            ) : (
              <iframe
                src={file.url}
                title={file.title}
                className="h-full w-full rounded-xl border border-slate-200 bg-white dark:border-slate-800"
              />
            )}
          </div>

          {!isImage && !isVideo && !isOfficeDoc ? (
            <div className="shrink-0 border-t border-slate-100 px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] text-center sm:px-6 sm:pb-2.5 sm:text-left dark:border-slate-800">
              <p className="text-[11.5px] text-brand-muted dark:text-slate-400">
                Jika dokumen tidak tampil di browser seluler, gunakan tombol
                Unduh di atas.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </ModalPortal>
  );
}
