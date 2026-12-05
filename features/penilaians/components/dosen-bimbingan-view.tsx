"use client";

import { useEffect, useState } from "react";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import {
  PenilaianBuktiModal,
  type BuktiModalMode,
} from "@/features/penilaians/components/penilaian-bukti-modal";
import { useDosenBimbinganQuery } from "@/features/penilaians/hooks/use-penilaians";
import type { BimbinganItemDto } from "@/features/penilaians/types/penilaian.type";
import { getApiErrorMessage } from "@/libs/axios";

function formatProgramLabel(jenis: string): string {
  return jenis.replace(/_/g, " ");
}

export function DosenBimbinganView() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeModal, setActiveModal] = useState<{
    item: BimbinganItemDto;
    mode: Exclude<BuktiModalMode, null>;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, error, refetch } = useDosenBimbinganQuery(
    debouncedSearch || undefined,
  );

  const selectedModalItem = activeModal
    ? (data?.items.find(
        (item) => item.pendataanId === activeModal.item.pendataanId,
      ) ?? activeModal.item)
    : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#09198F] uppercase dark:text-blue-400">
            Bimbingan &amp; Bukti Pendukung Konversi
          </p>
          <h1 className="font-heading text-[28px] font-medium tracking-tight text-slate-900 dark:text-white">
            Mahasiswa Bimbingan Magang
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tinjau bukti pendukung konversi (logbook, laporan &amp; berkas
            akhir, rubrik konversi, serta dokumen SK) untuk mahasiswa yang Anda
            bimbing.
          </p>
        </div>
        {data?.dosen ? (
          <div className="rounded-2xl border border-brand-border bg-white px-4 py-2.5 text-right shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[11px] text-brand-muted dark:text-slate-400">Dosen Pembimbing</p>
            <p className="text-xs font-bold text-brand-ink dark:text-slate-100">
              {data.dosen.namaBergelar}
            </p>
          </div>
        ) : null}
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-brand-border bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-brand-muted dark:text-slate-400">
            Mahasiswa Bimbingan
          </p>
          <p className="mt-1 font-heading text-2xl font-bold text-brand-ink dark:text-slate-100">
            {data?.stats.totalMahasiswa ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-brand-muted dark:text-slate-400">
            Logbook Menunggu Validasi
          </p>
          <p className="mt-1 font-heading text-2xl font-bold text-amber-600 dark:text-amber-400">
            {data?.stats.totalLogbookMenunggu ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-brand-muted dark:text-slate-400">
            Berkas Akhir Lengkap
          </p>
          <p className="mt-1 font-heading text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {data?.stats.berkasLengkap ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-brand-muted dark:text-slate-400">SK Disahkan</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#09198F] dark:text-blue-400">
            {data?.stats.totalSkDisahkan ?? 0}
          </p>
        </div>
      </section>

      <div className="rounded-2xl border border-brand-border bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <label htmlFor="search-bimbingan" className="sr-only">
          Cari mahasiswa bimbingan
        </label>
        <input
          id="search-bimbingan"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Cari nama mahasiswa, NIM, instansi mitra, atau posisi..."
          className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 text-sm text-brand-ink outline-none transition focus:border-[#09198F] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
        />
      </div>

      {isLoading ? (
        <LoadingStateCard title="Memuat daftar mahasiswa bimbingan..." />
      ) : isError ? (
        <ErrorStateCard
          message={getApiErrorMessage(
            error,
            "Gagal memuat daftar mahasiswa bimbingan.",
          )}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyStateCard
          title="Belum ada mahasiswa bimbingan terverifikasi"
          description="Mahasiswa yang memilih Anda sebagai Dosen Pembimbing (dan pendataannya sudah diverifikasi) akan muncul di sini."
        />
      ) : (
        <div className="space-y-4">
          {data.items.map((item) => {
            const { logbookSummary, berkasAkhir, rubrikKonversiPdfUrl } =
              item.buktiPendukung;

            return (
              <article
                key={item.pendataanId}
                className="rounded-[24px] border border-brand-border bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-lg font-medium text-brand-ink dark:text-slate-100">
                        {item.mahasiswa.nama}
                      </h2>
                      <StatusBadge
                        tone={
                          item.peranPembimbing === "PEMBIMBING_UTAMA"
                            ? "info"
                            : "neutral"
                        }
                      >
                        {item.peranPembimbing === "PEMBIMBING_UTAMA"
                          ? "Pembimbing Utama"
                          : "Dosen Kunjung"}
                      </StatusBadge>
                    </div>
                    <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
                      NIM {item.mahasiswa.nim} · Angkatan{" "}
                      {item.mahasiswa.angkatan} · {item.semester.namaSemester}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {item.pendataan.namaInstansi} — {item.pendataan.posisi} (
                      {formatProgramLabel(item.pendataan.jenisProgram)} ·{" "}
                      {item.pendataan.modeKegiatan})
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Periode: {item.pendataan.tanggalMulai} s.d.{" "}
                      {item.pendataan.tanggalSelesai} · Pembimbing Lapangan:{" "}
                      {item.pendataan.pembimbingLapangan || "-"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {item.pendataan.fileLoaAwalUrl ? (
                      <a
                        href={item.pendataan.fileLoaAwalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[38px] items-center rounded-full border border-slate-200 px-3.5 text-xs font-semibold text-brand-ink transition hover:border-[#09198F] hover:text-[#09198F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-blue-400 dark:hover:text-blue-400"
                      >
                        Lihat LOA
                      </a>
                    ) : null}
                  </div>
                </div>

                {/* Bukti Pendukung Konversi */}
                <div className="mt-4">
                  <p className="text-xs font-bold text-brand-ink dark:text-slate-100">
                    Bukti Pendukung Konversi
                  </p>
                  <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
                    Periksa logbook kegiatan, laporan &amp; berkas akhir, serta
                    rubrik konversi mahasiswa bimbingan Anda.
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveModal({ item, mode: "logbook" })
                      }
                      className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-400 dark:hover:bg-slate-800"
                    >
                      <div>
                        <p className="text-xs font-bold text-brand-ink dark:text-slate-100">
                          Logbook Kegiatan Magang
                        </p>
                        <p className="mt-0.5 text-[11px] text-brand-muted dark:text-slate-400">
                          {logbookSummary.totalEntri} entri ·{" "}
                          {logbookSummary.tervalidasi} tervalidasi ·{" "}
                          {logbookSummary.menungguValidasi} menunggu
                        </p>
                      </div>
                      <span className="text-sm font-bold text-slate-400">
                        &gt;
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveModal({ item, mode: "berkas" })}
                      className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-400 dark:hover:bg-slate-800"
                    >
                      <div>
                        <p className="text-xs font-bold text-brand-ink dark:text-slate-100">
                          Laporan &amp; Berkas Akhir
                        </p>
                        <p className="mt-0.5 text-[11px] text-brand-muted dark:text-slate-400">
                          {berkasAkhir
                            ? `${berkasAkhir.wajibTerunggahCount} dari 5 wajib`
                            : "Belum ada berkas"}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-slate-400">
                        &gt;
                      </span>
                    </button>

                    {rubrikKonversiPdfUrl ? (
                      <a
                        href={rubrikKonversiPdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-left transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-400 dark:hover:bg-slate-800"
                      >
                        <div>
                          <p className="text-xs font-bold text-brand-ink dark:text-slate-100">
                            Rubrik Konversi MK
                          </p>
                          <p className="mt-0.5 text-[11px] text-brand-muted dark:text-slate-400">
                            Buka dokumen PDF pemetaan CPL
                          </p>
                        </div>
                        <span className="text-sm font-bold text-slate-400">
                          &gt;
                        </span>
                      </a>
                    ) : (
                      <div className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/40">
                        <div>
                          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                            Rubrik Konversi MK
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                            Belum diunggah mahasiswa
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Mata Kuliah Konversi & Dokumen SK */}
                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 lg:grid-cols-2 dark:border-slate-800">
                  <div>
                    <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                      Mata Kuliah Konversi ({item.konversiMks.length} MK)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {item.konversiMks.map((mk) => (
                        <span
                          key={mk.id}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <strong className="text-[#09198F] dark:text-blue-400">{mk.kodeMk}</strong>
                          <span>{mk.namaMk}</span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            ({mk.sksKonversi} SKS
                            {mk.nilaiHuruf ? ` · ${mk.nilaiHuruf}` : ""})
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                      Dokumen SK Terkait ({item.dokumenSks.length})
                    </p>
                    {item.dokumenSks.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-400">
                        Belum ada dokumen SK tercatat.
                      </p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {item.dokumenSks.map((sk) => (
                          <a
                            key={sk.id}
                            href={`/api/sks/${sk.id}/unduh`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#09198F] transition hover:border-[#09198F] hover:bg-[#F5F7FF] dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 dark:hover:border-blue-400 dark:hover:bg-slate-800/80"
                          >
                            <span>{sk.nomorSk}</span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              ({sk.statusPengesahan === "DISAHKAN" ? "Resmi" : "Draf"})
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedModalItem && activeModal ? (
        <PenilaianBuktiModal
          mode={activeModal.mode}
          mahasiswaNama={selectedModalItem.mahasiswa.nama}
          buktiPendukung={selectedModalItem.buktiPendukung}
          canValidateLogbook={
            selectedModalItem.peranPembimbing === "PEMBIMBING_UTAMA"
          }
          onClose={() => setActiveModal(null)}
        />
      ) : null}
    </div>
  );
}
