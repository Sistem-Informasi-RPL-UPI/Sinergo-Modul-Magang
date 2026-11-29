"use client";

import { useEffect } from "react";
import { StatusBadge } from "@/components/uis/status-badge";
import type { PenilaianEvaluationDetailDto } from "@/features/penilaians/types/penilaian.type";

export type BuktiModalMode = "logbook" | "berkas" | null;

interface PenilaianBuktiModalProps {
  mode: BuktiModalMode;
  detail: PenilaianEvaluationDetailDto;
  onClose: () => void;
}

const LOGBOOK_STATUS_MAP = {
  TERVALIDASI: { label: "Tervalidasi", tone: "success" as const },
  MENUNGGU_VALIDASI: { label: "Menunggu validasi", tone: "warning" as const },
  PERLU_REVISI: { label: "Perlu revisi", tone: "danger" as const },
};

export function PenilaianBuktiModal({
  mode,
  detail,
  onClose,
}: PenilaianBuktiModalProps) {
  useEffect(() => {
    if (!mode) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mode, onClose]);

  if (!mode) {
    return null;
  }

  const { logbookSummary, berkasAkhir } = detail.buktiPendukung;

  const berkasRows = berkasAkhir
    ? [
        { label: "01 · Letter of Acceptance", url: berkasAkhir.loaUrl },
        { label: "02 · Rubrik Konversi MK", url: berkasAkhir.rubrikKonversiUrl },
        { label: "03 · Laporan Akhir Magang", url: berkasAkhir.laporanAkhirUrl },
        { label: "04 · Draf PKS Instansi", url: berkasAkhir.drafPksUrl },
        {
          label: "05 · Transkrip Nilai Instansi",
          url: berkasAkhir.transkripInstansiUrl,
        },
        { label: "06 · Sertifikat Kegiatan", url: berkasAkhir.sertifikatUrl },
      ]
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bukti-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-[24px] border border-brand-border bg-white p-6 shadow-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2
              id="bukti-modal-title"
              className="font-heading text-lg font-bold text-brand-ink"
            >
              {mode === "logbook"
                ? `Logbook Kegiatan · ${detail.mahasiswa.nama}`
                : `Laporan & Berkas Akhir · ${detail.mahasiswa.nama}`}
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              {mode === "logbook"
                ? `${logbookSummary.totalEntri} entri (${logbookSummary.tervalidasi} tervalidasi, ${logbookSummary.menungguValidasi} menunggu, ${logbookSummary.perluRevisi} revisi)`
                : berkasAkhir
                  ? `Progres unggahan ${berkasAkhir.progresPersen}% (${berkasAkhir.jumlahTerunggah} dokumen terunggah)`
                  : "Mahasiswa belum mengunggah berkas akhir."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {mode === "logbook" ? (
            logbookSummary.items.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                Belum ada entri logbook yang dicatat mahasiswa.
              </p>
            ) : (
              logbookSummary.items.map((entry) => {
                const statusInfo = LOGBOOK_STATUS_MAP[entry.statusValidasi];
                return (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#09198F]">
                        Minggu ke-{entry.mingguKe} · {entry.tanggal}
                      </span>
                      <StatusBadge tone={statusInfo.tone}>
                        {statusInfo.label}
                      </StatusBadge>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">
                      {entry.deskripsiKegiatan}
                    </p>
                    {entry.fotoBuktiUrl ? (
                      <div className="mt-2">
                        <a
                          href={entry.fotoBuktiUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[#09198F] hover:underline"
                        >
                          Lihat bukti ({entry.namaFileBukti || "lampiran"})
                        </a>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )
          ) : berkasRows.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
              Mahasiswa belum mengunggah dokumen berkas akhir.
            </p>
          ) : (
            berkasRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3"
              >
                <span className="text-sm font-medium text-slate-800">
                  {row.label}
                </span>
                {row.url ? (
                  <a
                    href={row.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[40px] items-center rounded-full border border-[#09198F] px-4 text-xs font-semibold text-[#09198F] transition hover:bg-[#EEF2FF]"
                  >
                    Buka PDF
                  </a>
                ) : (
                  <span className="text-xs font-medium text-slate-400">
                    Belum diunggah
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
