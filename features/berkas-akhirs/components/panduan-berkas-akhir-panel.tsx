"use client";

import { Fragment, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Pencil,
} from "lucide-react";
import {
  FilePreviewModal,
  type FilePreviewData,
} from "@/components/uis/file-preview-modal";
import { PanduanCatatanEditModal } from "@/features/berkas-akhirs/components/panduan-catatan-edit-modal";
import { usePanduanBerkasQuery } from "@/features/berkas-akhirs/hooks/use-berkas-akhirs";
import { DEFAULT_PANDUAN_BERKAS } from "@/features/berkas-akhirs/schemas/panduan-berkas.schema";

const URL_SPLIT_REGEX = /(https?:\/\/[^\s)]+)/g;

function isPdfDocument(url: string, fileName: string): boolean {
  return (
    url.toLowerCase().includes(".pdf") ||
    fileName.toLowerCase().endsWith(".pdf")
  );
}

function renderNoteWithLinks(text: string) {
  const parts = text.split(URL_SPLIT_REGEX);
  return parts.map((part, index) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={`${part}-${index}`}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#09198F] underline decoration-[#09198F]/40 underline-offset-2 break-all hover:text-[#071474] dark:text-blue-400 dark:decoration-blue-400/40"
        >
          {part}
        </a>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

interface PanduanBerkasAkhirPanelProps {
  canEditNotes?: boolean;
}

export function PanduanBerkasAkhirPanel({
  canEditNotes = false,
}: PanduanBerkasAkhirPanelProps) {
  const { data } = usePanduanBerkasQuery();
  const panduan = data ?? DEFAULT_PANDUAN_BERKAS;

  const [isExpanded, setIsExpanded] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<FilePreviewData | null>(null);

  return (
    <section
      aria-label="Panduan dan ketentuan pengumpulan berkas akhir"
      className="rounded-[20px] border border-[#EAEEF8] bg-white p-5 shadow-card sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-start justify-between gap-4 sm:items-center">
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#EEF2FF] text-[#09198F] dark:bg-blue-950/60 dark:text-blue-400">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-heading text-[15px] font-semibold leading-snug text-[#14213D] dark:text-slate-100">
              Panduan &amp; Ketentuan Pengumpulan Berkas
            </h2>
            <p className="mt-0.5 text-xs text-[#71809B] dark:text-slate-400">
              Ketentuan transkrip nilai, PKS, serta lampiran pedoman dan contoh
              dokumen resmi.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {canEditNotes ? (
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              aria-label="Edit catatan panduan"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3.5 py-1.5 text-xs font-semibold text-[#09198F] transition-colors hover:bg-[#DFE6FF] lg:min-h-[36px] dark:bg-blue-950/60 dark:text-blue-300"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Edit Catatan</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-[#EAEEF8] bg-[#F8FAFF] px-3.5 py-1.5 text-xs font-semibold text-[#14213D] transition-colors hover:border-[#09198F]/30 hover:bg-[#EEF2FF] sm:min-h-[36px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <span className="hidden sm:inline">
              {isExpanded ? "Sembunyikan" : "Lihat panduan"}
            </span>
            <span className="sm:hidden">{isExpanded ? "Tutup" : "Panduan"}</span>
            {isExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {isExpanded ? (
        <div className="mt-5 space-y-5 border-t border-[#EAEEF8] pt-5 dark:border-slate-800">
          {/* Lampiran Dokumen Resmi */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#71809B] dark:text-slate-400">
              Lampiran Dokumen &amp; Template Resmi
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Kartu 1: Dokumen Pedoman */}
              {(() => {
                const isPedomanPdf = isPdfDocument(
                  panduan.pedomanUrl,
                  panduan.pedomanNama,
                );
                return (
                  <div className="group flex flex-col overflow-hidden rounded-2xl border border-[#EAEEF8] bg-white shadow-[0_4px_14px_rgba(20,33,61,0.04)] transition-all hover:border-[#09198F]/30 hover:shadow-[0_10px_24px_rgba(9,25,143,0.08)] dark:border-slate-800 dark:bg-slate-900">
                    {isPedomanPdf ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewFile({
                            url: panduan.pedomanUrl,
                            title: panduan.pedomanNama,
                            fileName: panduan.pedomanNama,
                          })
                        }
                        aria-label={`Pratinjau ${panduan.pedomanNama}`}
                        className="relative h-[148px] w-full overflow-hidden border-b border-[#EAEEF8] bg-[#F1F5FB] text-left focus:outline-none sm:h-[164px] dark:border-slate-800 dark:bg-slate-800/70"
                      >
                        <div className="mx-auto mt-3 hidden h-[220px] w-[86%] overflow-hidden rounded-t-xl border border-[#DCE4F5] bg-white shadow-sm transition-transform duration-300 group-hover:-translate-y-1 sm:block dark:border-slate-700 dark:bg-slate-950">
                          <iframe
                            src={`${panduan.pedomanUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                            title={panduan.pedomanNama}
                            tabIndex={-1}
                            aria-hidden="true"
                            className="pointer-events-none h-[280px] w-full border-0 bg-white"
                          />
                        </div>
                        <div
                          aria-hidden="true"
                          className="mx-auto mt-3 flex h-[136px] w-[86%] flex-col items-center justify-center rounded-t-xl border border-[#DCE4F5] bg-white px-4 text-center shadow-sm sm:hidden dark:border-slate-700 dark:bg-slate-950"
                        >
                          <FileText className="h-7 w-7 text-rose-600 dark:text-rose-400" />
                          <p className="mt-2 line-clamp-2 text-[11px] font-bold text-[#14213D] dark:text-slate-200">
                            {panduan.pedomanNama}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[#71809B] dark:text-slate-400">
                            Ketuk untuk membuka pratinjau
                          </p>
                        </div>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#F1F5FB] via-[#F1F5FB]/70 to-transparent dark:from-slate-900 dark:via-slate-900/70"
                        />
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-rose-200/80 bg-white/95 px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide text-rose-600 shadow-sm backdrop-blur-sm dark:border-rose-900/60 dark:bg-slate-900/90 dark:text-rose-400">
                          <FileText className="h-3 w-3" aria-hidden="true" />
                          PDF
                        </span>
                      </button>
                    ) : (
                      <div className="relative h-[148px] w-full overflow-hidden border-b border-[#EAEEF8] bg-[#EFF3FC] sm:h-[164px] dark:border-slate-800 dark:bg-slate-800/70">
                        <div
                          aria-hidden="true"
                          className="mx-auto mt-3 flex h-[210px] w-[86%] flex-col items-center justify-start rounded-t-xl border border-[#DCE4F5] bg-white px-5 pt-6 text-center shadow-sm transition-transform duration-300 group-hover:-translate-y-1 dark:border-slate-700 dark:bg-slate-950"
                        >
                          <FileText className="h-7 w-7 text-[#09198F] dark:text-blue-400" />
                          <p className="mt-2 line-clamp-2 text-[10px] font-bold text-[#14213D] dark:text-slate-200">
                            {panduan.pedomanNama}
                          </p>
                        </div>
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-blue-200/80 bg-white/95 px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide text-[#09198F] shadow-sm backdrop-blur-sm dark:border-blue-900/60 dark:bg-slate-900/90 dark:text-blue-400">
                          <FileSpreadsheet className="h-3 w-3" aria-hidden="true" />
                          DOCX
                        </span>
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold leading-snug text-[#14213D] dark:text-slate-100">
                          {panduan.pedomanNama}
                        </p>
                        <p className="mt-1 text-[12px] text-[#71809B] dark:text-slate-400">
                          {panduan.pedomanDeskripsi}
                        </p>
                      </div>

                      <div
                        className={
                          isPedomanPdf
                            ? "grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-end"
                            : "flex sm:justify-end"
                        }
                      >
                        {isPedomanPdf ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewFile({
                                url: panduan.pedomanUrl,
                                title: panduan.pedomanNama,
                                fileName: panduan.pedomanNama,
                              })
                            }
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#EAEEF8] bg-[#F8FAFF] px-3.5 py-1.5 text-xs font-semibold text-[#14213D] transition hover:border-[#09198F] hover:bg-[#EEF2FF] hover:text-[#09198F] sm:min-h-[36px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-400"
                          >
                            <Eye
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Lihat</span>
                          </button>
                        ) : null}
                        <a
                          href={panduan.pedomanUrl}
                          download={panduan.pedomanNama}
                          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full bg-[#09198F] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#071474] sm:w-auto lg:min-h-[36px]"
                        >
                          <Download
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Unduh</span>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Kartu 2: Contoh Template PKS / MoU (DOCX atau PDF) */}
              {(() => {
                const isContohPksPdf = isPdfDocument(
                  panduan.contohPksUrl,
                  panduan.contohPksNama,
                );
                return (
                  <div className="group flex flex-col overflow-hidden rounded-2xl border border-[#EAEEF8] bg-white shadow-[0_4px_14px_rgba(20,33,61,0.04)] transition-all hover:border-[#09198F]/30 hover:shadow-[0_10px_24px_rgba(9,25,143,0.08)] dark:border-slate-800 dark:bg-slate-900">
                    {isContohPksPdf ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewFile({
                            url: panduan.contohPksUrl,
                            title: panduan.contohPksNama,
                            fileName: panduan.contohPksNama,
                          })
                        }
                        aria-label={`Pratinjau ${panduan.contohPksNama}`}
                        className="relative h-[148px] w-full overflow-hidden border-b border-[#EAEEF8] bg-[#F1F5FB] text-left focus:outline-none sm:h-[164px] dark:border-slate-800 dark:bg-slate-800/70"
                      >
                        <div className="mx-auto mt-3 hidden h-[220px] w-[86%] overflow-hidden rounded-t-xl border border-[#DCE4F5] bg-white shadow-sm transition-transform duration-300 group-hover:-translate-y-1 sm:block dark:border-slate-700 dark:bg-slate-950">
                          <iframe
                            src={`${panduan.contohPksUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                            title={panduan.contohPksNama}
                            tabIndex={-1}
                            aria-hidden="true"
                            className="pointer-events-none h-[280px] w-full border-0 bg-white"
                          />
                        </div>
                        <div
                          aria-hidden="true"
                          className="mx-auto mt-3 flex h-[136px] w-[86%] flex-col items-center justify-center rounded-t-xl border border-[#DCE4F5] bg-white px-4 text-center shadow-sm sm:hidden dark:border-slate-700 dark:bg-slate-950"
                        >
                          <FileText className="h-7 w-7 text-rose-600 dark:text-rose-400" />
                          <p className="mt-2 line-clamp-2 text-[11px] font-bold text-[#14213D] dark:text-slate-200">
                            {panduan.contohPksNama}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[#71809B] dark:text-slate-400">
                            Ketuk untuk membuka pratinjau
                          </p>
                        </div>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#F1F5FB] via-[#F1F5FB]/70 to-transparent dark:from-slate-900 dark:via-slate-900/70"
                        />
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-rose-200/80 bg-white/95 px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide text-rose-600 shadow-sm backdrop-blur-sm dark:border-rose-900/60 dark:bg-slate-900/90 dark:text-rose-400">
                          <FileText className="h-3 w-3" aria-hidden="true" />
                          PDF
                        </span>
                      </button>
                    ) : (
                      <div className="relative h-[148px] w-full overflow-hidden border-b border-[#EAEEF8] bg-[#EFF3FC] sm:h-[164px] dark:border-slate-800 dark:bg-slate-800/70">
                        <div
                          aria-hidden="true"
                          className="mx-auto mt-3 h-[210px] w-[86%] rounded-t-xl border border-[#DCE4F5] bg-white px-5 pt-4 text-center shadow-sm transition-transform duration-300 group-hover:-translate-y-1 dark:border-slate-700 dark:bg-slate-950"
                        >
                          <p className="text-[9.5px] font-bold tracking-wider text-[#14213D] dark:text-slate-200">
                            PERJANJIAN KERJA SAMA
                          </p>
                          <p className="mt-0.5 text-[7.5px] font-semibold uppercase tracking-wide text-[#52607A] dark:text-slate-400">
                            Program Studi Rekayasa Perangkat Lunak · UPI Cibiru
                          </p>
                          <div className="mx-auto my-2 h-px w-16 bg-[#DCE4F5] dark:bg-slate-800" />
                          <div className="space-y-1.5 text-left text-[7.5px] leading-relaxed text-[#71809B] dark:text-slate-400">
                            <p>
                              <span className="font-semibold text-[#14213D] dark:text-slate-300">
                                PIHAK KESATU:
                              </span>{" "}
                              Direktur Kampus UPI di Cibiru
                            </p>
                            <p>
                              <span className="font-semibold text-[#14213D] dark:text-slate-300">
                                PIHAK KEDUA:
                              </span>{" "}
                              [Nama Pimpinan &amp; Instansi Mitra]
                            </p>
                            <p className="pt-0.5 text-[7px] text-[#94A3B8]">
                              Pasal 1 Maksud &amp; Tujuan · Pasal 2 Ruang
                              Lingkup · Pasal 3 Jangka Waktu...
                            </p>
                          </div>
                        </div>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#EFF3FC] via-[#EFF3FC]/75 to-transparent dark:from-slate-900 dark:via-slate-900/75"
                        />
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-blue-200/80 bg-white/95 px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide text-[#09198F] shadow-sm backdrop-blur-sm dark:border-blue-900/60 dark:bg-slate-900/90 dark:text-blue-400">
                          <FileSpreadsheet
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                          DOCX
                        </span>
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold leading-snug text-[#14213D] dark:text-slate-100">
                          {panduan.contohPksNama}
                        </p>
                        <p className="mt-1 text-[12px] text-[#71809B] dark:text-slate-400">
                          {panduan.contohPksDeskripsi}
                        </p>
                      </div>

                      <div
                        className={
                          isContohPksPdf
                            ? "grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-end"
                            : "flex sm:justify-end"
                        }
                      >
                        {isContohPksPdf ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewFile({
                                url: panduan.contohPksUrl,
                                title: panduan.contohPksNama,
                                fileName: panduan.contohPksNama,
                              })
                            }
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#EAEEF8] bg-[#F8FAFF] px-3.5 py-1.5 text-xs font-semibold text-[#14213D] transition hover:border-[#09198F] hover:bg-[#EEF2FF] hover:text-[#09198F] sm:min-h-[36px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-400"
                          >
                            <Eye
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Lihat</span>
                          </button>
                        ) : null}
                        <a
                          href={panduan.contohPksUrl}
                          download={panduan.contohPksNama}
                          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full bg-[#09198F] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#071474] sm:min-h-[36px] sm:w-auto"
                        >
                          <Download
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Unduh</span>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Catatan Ketentuan */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#EAEEF8] bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <h3 className="text-[13px] font-bold text-[#14213D] dark:text-slate-100">
                {panduan.judulTranskrip}
              </h3>
              <ol className="mt-3 space-y-2.5">
                {panduan.catatanTranskrip.map((note, idx) => (
                  <li
                    key={`${idx}-${note.slice(0, 20)}`}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-[#52607A] dark:text-slate-300"
                  >
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[11px] font-bold text-[#09198F] dark:bg-blue-950/70 dark:text-blue-300">
                      {idx + 1}
                    </span>
                    <span>{renderNoteWithLinks(note)}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border border-[#EAEEF8] bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <h3 className="text-[13px] font-bold text-[#14213D] dark:text-slate-100">
                {panduan.judulPks}
              </h3>
              <ol className="mt-3 space-y-2.5">
                {panduan.catatanPks.map((note, idx) => (
                  <li
                    key={`${idx}-${note.slice(0, 20)}`}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-[#52607A] dark:text-slate-300"
                  >
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[11px] font-bold text-[#09198F] dark:bg-blue-950/70 dark:text-blue-300">
                      {idx + 1}
                    </span>
                    <span>{renderNoteWithLinks(note)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      ) : null}

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />

      {canEditNotes && isEditModalOpen ? (
        <PanduanCatatanEditModal
          isOpen={isEditModalOpen}
          initialData={panduan}
          onClose={() => setIsEditModalOpen(false)}
        />
      ) : null}
    </section>
  );
}
