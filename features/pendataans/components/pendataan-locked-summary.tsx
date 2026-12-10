"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  FilePreviewModal,
  type FilePreviewData,
} from "@/components/uis/file-preview-modal";
import { StatusBadge } from "@/components/uis/status-badge";
import {
  getJenisSkLabel,
  getModeKegiatanLabel,
  getProgramShortLabel,
} from "@/features/pendataans/components/program-mbkm-options";
import type { PendataanDetailDto } from "@/features/pendataans/types/pendataan.type";

interface PendataanLockedSummaryProps {
  pendataan: PendataanDetailDto;
}

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatRange(start: string, end: string): string {
  const s = new Date(start);
  const e = new Date(end);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
    return `${start} s.d. ${end}`;
  }
  return `${dateFormatter.format(s)} - ${dateFormatter.format(e)}`;
}

export function PendataanLockedSummary({
  pendataan,
}: PendataanLockedSummaryProps) {
  const [previewFile, setPreviewFile] = useState<FilePreviewData | null>(null);
  const isVerified = pendataan.statusPendataan === "TERVERIFIKASI";

  return (
    <div className="space-y-5">
      <div
        role="status"
        className={
          isVerified
            ? "flex flex-col gap-3 rounded-[20px] border border-[#A7F3D0] bg-[#ECFDF5] p-5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-800/60 dark:bg-emerald-950/40"
            : "flex flex-col gap-3 rounded-[20px] border border-[#FDE68A] bg-[#FFFBEB] p-5 sm:flex-row sm:items-center sm:justify-between dark:border-amber-800/60 dark:bg-amber-950/40"
        }
      >
        <div className="flex items-start gap-3.5 sm:items-center">
          <span
            aria-hidden="true"
            className={
              isVerified
                ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2B9B71] text-white dark:bg-emerald-600"
                : "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D97706] text-white dark:bg-amber-600"
            }
          >
            {isVerified ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <circle cx="12" cy="12" r="9" />
                <polyline points="12 7 12 12 15 14" />
              </svg>
            )}
          </span>

          <div>
            <p
              className={
                isVerified
                  ? "font-heading text-[16px] font-extrabold text-[#065F46] dark:text-emerald-200"
                  : "font-heading text-[16px] font-extrabold text-[#92400E] dark:text-amber-200"
              }
            >
              {isVerified
                ? "Pendataan Magang Anda Telah Terverifikasi"
                : "Pendataan Sedang Menunggu Verifikasi Admin Prodi"}
            </p>
            <p
              className={
                isVerified
                  ? "mt-1 text-[13px] text-[#047857] dark:text-emerald-300"
                  : "mt-1 text-[13px] text-[#B45309] dark:text-amber-300"
              }
            >
              {isVerified
                ? "Anda kini dapat mengisi Logbook Kegiatan dan melengkapi Berkas Akhir."
                : "Formulir dikunci sementara selama pemeriksaan. Perubahan hanya dapat dilakukan jika Admin Prodi meminta revisi."}
            </p>
          </div>
        </div>

        {isVerified ? (
          <div className="grid w-full shrink-0 grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:gap-2">
            <Link
              href="/mahasiswa/logbooks"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#047857] px-4 py-2 text-[13px] font-bold text-white transition-opacity hover:opacity-95 sm:px-5"
            >
              Isi Logbook
            </Link>
            <Link
              href="/mahasiswa/berkas-akhir"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#047857] bg-white px-4 py-2 text-[13px] font-bold text-[#047857] transition-colors hover:bg-[#D1FAE5] sm:px-5 dark:border-emerald-600 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950/60"
            >
              Berkas Akhir
            </Link>
          </div>
        ) : null}
      </div>

      {isVerified ? (
        <section className="rounded-[24px] border border-brand-border/75 bg-white p-4 shadow-card sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-[18px] font-medium text-brand-ink dark:text-slate-100">
                Dokumen Surat Keputusan (SK) Resmi
              </h2>
              <p className="mt-0.5 text-[13px] text-brand-muted dark:text-slate-400">
                SK yang telah disahkan oleh Kaprodi dapat diunduh langsung dalam
                format PDF.
              </p>
            </div>
            <StatusBadge tone={pendataan.dokumenSks.length > 0 ? "success" : "info"}>
              {pendataan.dokumenSks.length > 0
                ? `${pendataan.dokumenSks.length} SK Disahkan`
                : "Menunggu Pengesahan Kaprodi"}
            </StatusBadge>
          </div>

          {pendataan.dokumenSks.length === 0 ? (
            <div className="rounded-[16px] bg-brand-soft p-4 text-[13px] text-brand-muted dark:bg-slate-800/70 dark:text-slate-400">
              Belum ada dokumen SK yang disahkan oleh Ketua Program Studi.
              Silakan cek kembali secara berkala setelah Admin Prodi menerbitkan
              draf SK dan Kaprodi melakukan pengesahan.
            </div>
          ) : (
            <div className="space-y-3">
              {pendataan.dokumenSks.map((sk) => (
                <div
                  key={sk.id}
                  className="flex flex-col gap-3 rounded-[16px] border border-brand-border bg-brand-soft/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <div>
                    <p className="font-heading text-[14px] font-extrabold text-brand-ink dark:text-slate-100">
                      {getJenisSkLabel(sk.jenisSk)}
                    </p>
                    <p className="mt-0.5 text-[12.5px] font-medium text-brand-muted dark:text-slate-400">
                      Nomor: {sk.nomorSk}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewFile({
                          url: `${sk.fileSkUrl}?download=0`,
                          title: getJenisSkLabel(sk.jenisSk),
                          fileName: `${sk.nomorSk}.pdf`,
                          downloadUrl: `${sk.fileSkUrl}?download=1`,
                        })
                      }
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-brand-border bg-white px-4 py-2 text-[12.5px] font-bold text-brand-ink transition-colors hover:border-brand-royal hover:text-brand-royal dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-400"
                    >
                      Pratinjau PDF
                    </button>
                    <a
                      href={`${sk.fileSkUrl}?download=1`}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-gradient-to-r from-brand-deep to-brand-royal px-5 py-2 text-[12.5px] font-bold text-white shadow-nav-active transition-opacity hover:opacity-95"
                    >
                      Unduh SK (PDF)
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      <section className="space-y-4 rounded-[24px] border border-brand-border/75 bg-white p-4 shadow-card sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[16px] border border-[#E7EBF6] bg-white p-4 transition-colors hover:border-[#0300B7]/25 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-blue-500/35">
            <div className="mb-4 flex items-center gap-2.5">
              <Image
                src="/assets/icons/pendataan/informasi-tempat.svg"
                alt=""
                width={18}
                height={18}
                aria-hidden="true"
                className="h-[18px] w-[18px] shrink-0 dark:brightness-0 dark:invert"
              />
              <h3 className="font-heading text-[14px] font-bold text-[#0300B7] dark:text-blue-400">
                Data Instansi
              </h3>
            </div>
            <dl className="space-y-3 text-[13px] sm:space-y-2.5">
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[92px_1fr] sm:items-baseline sm:gap-3">
                <dt className="text-[11.5px] text-[#71809B] sm:text-[13px] dark:text-slate-400">Instansi</dt>
                <dd className="font-semibold text-[#14213D] dark:text-slate-100">
                  {pendataan.namaInstansi}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[92px_1fr] sm:items-baseline sm:gap-3">
                <dt className="text-[11.5px] text-[#71809B] sm:text-[13px] dark:text-slate-400">Posisi</dt>
                <dd className="font-semibold text-[#14213D] dark:text-slate-100">
                  {pendataan.posisi}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[92px_1fr] sm:items-baseline sm:gap-3">
                <dt className="text-[11.5px] text-[#71809B] sm:text-[13px] dark:text-slate-400">Kontak</dt>
                <dd className="font-semibold text-[#14213D] break-all dark:text-slate-100">
                  {pendataan.kontakInstansi}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[92px_1fr] sm:items-baseline sm:gap-3">
                <dt className="text-[11.5px] text-[#71809B] sm:text-[13px] dark:text-slate-400">Lokasi</dt>
                <dd className="font-semibold text-[#14213D] dark:text-slate-100">
                  {pendataan.alamatInstansi}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-[16px] border border-[#E7EBF6] bg-white p-4 transition-colors hover:border-[#0300B7]/25 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-blue-500/35">
            <div className="mb-4 flex items-center gap-2.5">
              <Image
                src="/assets/icons/pendataan/program-periode.svg"
                alt=""
                width={18}
                height={18}
                aria-hidden="true"
                className="h-[18px] w-[18px] shrink-0 dark:brightness-0 dark:invert"
              />
              <h3 className="font-heading text-[14px] font-bold text-[#0300B7] dark:text-blue-400">
                Program &amp; Periode
              </h3>
            </div>
            <dl className="space-y-3 text-[13px] sm:space-y-2.5">
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[118px_1fr] sm:items-baseline sm:gap-3">
                <dt className="text-[11.5px] text-[#71809B] sm:text-[13px] dark:text-slate-400">Program</dt>
                <dd className="font-semibold text-[#14213D] dark:text-slate-100">
                  {getProgramShortLabel(pendataan.jenisProgram)}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[118px_1fr] sm:items-baseline sm:gap-3">
                <dt className="text-[11.5px] text-[#71809B] sm:text-[13px] dark:text-slate-400">Mode</dt>
                <dd className="font-semibold text-[#14213D] dark:text-slate-100">
                  {getModeKegiatanLabel(pendataan.modeKegiatan)}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[118px_1fr] sm:items-baseline sm:gap-3">
                <dt className="text-[11.5px] text-[#71809B] sm:text-[13px] dark:text-slate-400">Periode</dt>
                <dd className="font-semibold text-[#14213D] dark:text-slate-100">
                  {formatRange(pendataan.tanggalMulai, pendataan.tanggalSelesai)}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[118px_1fr] sm:items-baseline sm:gap-3">
                <dt className="text-[11.5px] text-[#71809B] sm:text-[13px] dark:text-slate-400">
                  Pembimbing UPI
                </dt>
                <dd className="font-semibold text-[#14213D] dark:text-slate-100">
                  {pendataan.dosenPembimbing.namaBergelar}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[118px_1fr] sm:items-baseline sm:gap-3">
                <dt className="text-[11.5px] text-[#71809B] sm:text-[13px] dark:text-slate-400">
                  Pembimbing Lap.
                </dt>
                <dd className="font-semibold text-[#14213D] dark:text-slate-100">
                  {pendataan.pembimbingLapangan || "-"}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[118px_1fr] sm:items-baseline sm:gap-3">
                <dt className="text-[11.5px] text-[#71809B] sm:text-[13px] dark:text-slate-400">
                  Berkas LOA
                </dt>
                <dd className="min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewFile({
                        url: pendataan.fileLoaAwalUrl,
                        title: "Letter of Acceptance (LOA)",
                        fileName: pendataan.fileLoaAwalNama,
                      })
                    }
                    className="max-w-full truncate text-left font-bold text-[#0300B7] hover:underline dark:text-blue-400"
                  >
                    {pendataan.fileLoaAwalNama}
                  </button>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="rounded-[16px] border border-[#E7EBF6] bg-white p-4 transition-colors hover:border-[#0300B7]/25 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-blue-500/35">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Image
                src="/assets/icons/pendataan/pemetaan-mk.svg"
                alt=""
                width={18}
                height={18}
                aria-hidden="true"
                className="h-[18px] w-[18px] shrink-0 dark:brightness-0 dark:invert"
              />
              <h3 className="font-heading text-[14px] font-bold text-[#0300B7] dark:text-blue-400">
                Konversi Mata Kuliah
              </h3>
            </div>
            <span className="rounded-full bg-[#F2F5FF] px-3 py-1 text-[11.5px] font-bold text-[#0300B7] dark:bg-slate-800 dark:text-blue-400">
              {pendataan.totalMkKonversi} MK · {pendataan.totalSksKonversi} SKS
            </span>
          </div>

          <ul className="space-y-2.5">
            {pendataan.konversiMks.map((km) => (
              <li
                key={km.id}
                className="flex flex-col gap-2 rounded-[12px] bg-[#F2F5FF] px-3.5 py-3 text-[13px] transition-colors hover:bg-[#E8EEFF] sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4 dark:bg-slate-800 dark:hover:bg-slate-800/80"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 sm:block">
                    <span className="font-bold text-[#14213D] dark:text-slate-100">
                      {km.kodeMk}
                    </span>
                    <div className="flex shrink-0 items-center gap-2 sm:hidden">
                      {isVerified ? (
                        <StatusBadge
                          tone={
                            km.tingkatKesesuaian === "SANGAT_SESUAI"
                              ? "success"
                              : "info"
                          }
                        >
                          {km.tingkatKesesuaian === "SANGAT_SESUAI"
                            ? "Sangat sesuai"
                            : "Sesuai"}
                        </StatusBadge>
                      ) : null}
                      <span className="font-bold text-[#0300B7] dark:text-blue-400">
                        {km.sksKonversi} SKS
                      </span>
                    </div>
                  </div>
                  <p className="mt-0.5 font-semibold leading-snug text-[#14213D] dark:text-slate-100">
                    {km.namaMk}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#71809B] dark:text-slate-400">
                    {km.dosenPengampu.namaBergelar}
                  </p>
                </div>

                <div className="hidden shrink-0 items-center gap-2.5 sm:flex">
                  {isVerified ? (
                    <StatusBadge
                      tone={
                        km.tingkatKesesuaian === "SANGAT_SESUAI"
                          ? "success"
                          : "info"
                      }
                    >
                      {km.tingkatKesesuaian === "SANGAT_SESUAI"
                        ? "Sangat sesuai"
                        : "Sesuai"}
                    </StatusBadge>
                  ) : null}
                  <span className="font-bold text-[#0300B7] dark:text-blue-400">
                    {km.sksKonversi} SKS
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}
