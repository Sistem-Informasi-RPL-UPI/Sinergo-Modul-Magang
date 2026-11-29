"use client";

import Link from "next/link";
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
  const isVerified = pendataan.statusPendataan === "TERVERIFIKASI";

  return (
    <div className="space-y-5">
      <div
        role="status"
        className={
          isVerified
            ? "flex flex-col gap-3 rounded-[20px] border border-[#A7F3D0] bg-[#ECFDF5] p-5 sm:flex-row sm:items-center sm:justify-between"
            : "flex flex-col gap-3 rounded-[20px] border border-[#FDE68A] bg-[#FFFBEB] p-5 sm:flex-row sm:items-center sm:justify-between"
        }
      >
        <div>
          <p
            className={
              isVerified
                ? "font-heading text-[16px] font-extrabold text-[#065F46]"
                : "font-heading text-[16px] font-extrabold text-[#92400E]"
            }
          >
            {isVerified
              ? "Pendataan Magang Anda Telah Terverifikasi"
              : "Pendataan Sedang Menunggu Verifikasi Admin Prodi"}
          </p>
          <p
            className={
              isVerified
                ? "mt-1 text-[13px] text-[#047857]"
                : "mt-1 text-[13px] text-[#B45309]"
            }
          >
            {isVerified
              ? "Anda kini dapat mengisi Logbook Kegiatan dan melengkapi Berkas Akhir."
              : "Formulir dikunci sementara selama pemeriksaan. Perubahan hanya dapat dilakukan jika Admin Prodi meminta revisi."}
          </p>
        </div>

        {isVerified ? (
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href="/mahasiswa/logbooks"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#047857] px-5 py-2 text-[13px] font-bold text-white transition-opacity hover:opacity-95"
            >
              Isi Logbook
            </Link>
            <Link
              href="/mahasiswa/berkas-akhir"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#047857] bg-white px-5 py-2 text-[13px] font-bold text-[#047857] transition-colors hover:bg-[#D1FAE5]"
            >
              Berkas Akhir
            </Link>
          </div>
        ) : null}
      </div>

      {isVerified ? (
        <section className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-[18px] font-extrabold text-brand-ink">
                Dokumen Surat Keputusan (SK) Resmi
              </h2>
              <p className="mt-0.5 text-[13px] text-brand-muted">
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
            <div className="rounded-[16px] bg-brand-soft p-4 text-[13px] text-brand-muted">
              Belum ada dokumen SK yang disahkan oleh Ketua Program Studi.
              Silakan cek kembali secara berkala setelah Admin Prodi menerbitkan
              draf SK dan Kaprodi melakukan pengesahan.
            </div>
          ) : (
            <div className="space-y-3">
              {pendataan.dokumenSks.map((sk) => (
                <div
                  key={sk.id}
                  className="flex flex-col gap-3 rounded-[16px] border border-brand-border bg-brand-soft/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-heading text-[14px] font-extrabold text-brand-ink">
                      {getJenisSkLabel(sk.jenisSk)}
                    </p>
                    <p className="mt-0.5 text-[12.5px] font-medium text-brand-muted">
                      Nomor: {sk.nomorSk}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`${sk.fileSkUrl}?download=0`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-brand-border bg-white px-4 py-2 text-[12.5px] font-bold text-brand-ink transition-colors hover:border-brand-royal hover:text-brand-royal"
                    >
                      Pratinjau PDF
                    </a>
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

      <section className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[16px] border border-brand-border/75 bg-brand-soft/40 p-4">
            <h3 className="font-heading text-[14px] font-extrabold text-brand-ink">
              Data Instansi
            </h3>
            <dl className="mt-3 space-y-2 text-[13px]">
              <div className="flex justify-between gap-3">
                <dt className="text-brand-muted">Instansi</dt>
                <dd className="text-right font-bold text-brand-ink">
                  {pendataan.namaInstansi}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-brand-muted">Posisi</dt>
                <dd className="text-right font-bold text-brand-ink">
                  {pendataan.posisi}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-brand-muted">Kontak</dt>
                <dd className="text-right font-semibold text-brand-ink break-all">
                  {pendataan.kontakInstansi}
                </dd>
              </div>
              <div>
                <dt className="text-brand-muted">Alamat</dt>
                <dd className="mt-0.5 font-medium text-brand-ink">
                  {pendataan.alamatInstansi}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-[16px] border border-brand-border/75 bg-brand-soft/40 p-4">
            <h3 className="font-heading text-[14px] font-extrabold text-brand-ink">
              Program &amp; Pembimbing
            </h3>
            <dl className="mt-3 space-y-2 text-[13px]">
              <div className="flex justify-between gap-3">
                <dt className="text-brand-muted">Program</dt>
                <dd className="text-right font-bold text-brand-ink">
                  {getProgramShortLabel(pendataan.jenisProgram)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-brand-muted">Mode</dt>
                <dd className="text-right font-bold text-brand-ink">
                  {getModeKegiatanLabel(pendataan.modeKegiatan)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-brand-muted">Periode</dt>
                <dd className="text-right font-bold text-brand-ink">
                  {formatRange(pendataan.tanggalMulai, pendataan.tanggalSelesai)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-brand-muted">Pembimbing UPI</dt>
                <dd className="text-right font-bold text-brand-ink">
                  {pendataan.dosenPembimbing.namaBergelar}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-brand-muted">Pembimbing Lapangan</dt>
                <dd className="text-right font-bold text-brand-ink">
                  {pendataan.dosenKunjung?.namaBergelar ?? "Belum ditetapkan"}
                </dd>
              </div>
              <div className="flex justify-between gap-3 pt-1">
                <dt className="text-brand-muted">Berkas LOA</dt>
                <dd>
                  <a
                    href={pendataan.fileLoaAwalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-brand-royal hover:underline"
                  >
                    {pendataan.fileLoaAwalNama}
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="font-heading text-[14px] font-extrabold text-brand-ink">
            Konversi Mata Kuliah ({pendataan.totalMkKonversi} MK ·{" "}
            {pendataan.totalSksKonversi} SKS)
          </h3>
          <div className="mt-3 space-y-2">
            {pendataan.konversiMks.map((km) => (
              <div
                key={km.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-brand-soft px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-brand-ink">
                    {km.kodeMk} · {km.namaMk}
                  </p>
                  <p className="text-[11.5px] text-brand-muted">
                    Pengampu: {km.dosenPengampu.namaBergelar}
                  </p>
                </div>
                <div className="flex items-center gap-2">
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
                  <span className="text-[13px] font-extrabold text-brand-royal">
                    {km.sksKonversi} SKS
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
