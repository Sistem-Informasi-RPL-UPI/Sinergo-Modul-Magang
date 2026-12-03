"use client";

import { useEffect, useState } from "react";
import { ErrorStateCard, LoadingStateCard } from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import { useMasterDosensQuery } from "@/features/masters/hooks/use-masters";
import {
  useDecideVerifikasiMutation,
  useRekapPendataanDetailQuery,
} from "@/features/pendataans/hooks/use-pendataans";
import { usePlotDosenKunjungMutation } from "@/features/pendataans/hooks/use-sks";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";

interface VerifikasiPendataanDetailModalProps {
  pendataanId: string | null;
  onClose: () => void;
  onSuccessMessage: (message: string) => void;
  onOpenSkForStudent?: (pendataanId: string) => void;
}

const STATUS_BADGE_MAP = {
  DRAF: { label: "Draf", tone: "neutral" as const },
  MENUNGGU: { label: "Menunggu", tone: "warning" as const },
  PERLU_REVISI: { label: "Perlu revisi", tone: "danger" as const },
  TERVERIFIKASI: { label: "Terverifikasi", tone: "success" as const },
};

export function VerifikasiPendataanDetailModal({
  pendataanId,
  onClose,
  onSuccessMessage,
  onOpenSkForStudent,
}: VerifikasiPendataanDetailModalProps) {
  const { data, isLoading, isError, error, refetch } =
    useRekapPendataanDetailQuery(pendataanId);
  const dosensQuery = useMasterDosensQuery();
  const decideMutation = useDecideVerifikasiMutation();
  const plotDosenKunjungMutation = usePlotDosenKunjungMutation();

  const [catatanRevisi, setCatatanRevisi] = useState("");
  const [draftDosenKunjung, setDraftDosenKunjung] = useState<{
    pendataanId: string;
    value: string;
  } | null>(null);
  const [dosenKunjungFeedback, setDosenKunjungFeedback] = useState<{
    pendataanId: string;
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const selectedDosenKunjungId =
    draftDosenKunjung && draftDosenKunjung.pendataanId === data?.id
      ? draftDosenKunjung.value
      : (data?.dosenKunjung?.id ?? "");
  const activeDosenKunjungFeedback =
    dosenKunjungFeedback && dosenKunjungFeedback.pendataanId === data?.id
      ? dosenKunjungFeedback
      : null;

  useEffect(() => {
    if (!pendataanId) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendataanId, onClose]);

  if (!pendataanId) {
    return null;
  }

  const handleVerifyApprove = async () => {
    setActionError(null);
    try {
      await decideMutation.mutateAsync({
        id: pendataanId,
        payload: {
          statusPendataan: "TERVERIFIKASI",
        },
      });
      onSuccessMessage("Pendataan magang mahasiswa berhasil diverifikasi.");
      onClose();
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Gagal memverifikasi pendataan mahasiswa."),
      );
    }
  };

  const handleSaveDosenKunjung = async () => {
    if (!pendataanId) {
      return;
    }
    setDosenKunjungFeedback(null);
    try {
      const updated = await plotDosenKunjungMutation.mutateAsync({
        pendataanId,
        payload: {
          dosenKunjungId: selectedDosenKunjungId || null,
        },
      });
      setDosenKunjungFeedback({
        pendataanId,
        type: "success",
        message: updated.dosenKunjung
          ? `Dosen Kunjung ditetapkan ke ${updated.dosenKunjung.namaBergelar}.`
          : "Plotting Dosen Kunjung berhasil dikosongkan.",
      });
      setDraftDosenKunjung(null);
    } catch (err) {
      setDosenKunjungFeedback({
        pendataanId,
        type: "error",
        message: getApiErrorMessage(
          err,
          "Gagal menyimpan plotting Dosen Kunjung.",
        ),
      });
    }
  };

  const handleRequestRevision = async () => {
    setActionError(null);
    const trimmed = catatanRevisi.trim();
    if (trimmed.length < 5) {
      setActionError("Tuliskan catatan revisi minimal 5 karakter.");
      return;
    }
    try {
      await decideMutation.mutateAsync({
        id: pendataanId,
        payload: {
          statusPendataan: "PERLU_REVISI",
          catatanRevisi: trimmed,
        },
      });
      onSuccessMessage("Permintaan revisi pendataan berhasil dikirim.");
      setCatatanRevisi("");
      onClose();
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Gagal mengirim permintaan revisi."),
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verifikasi-detail-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[24px] bg-white shadow-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#09198F] to-[#1D30C0] px-6 py-5 text-white">
          <div>
            <h2
              id="verifikasi-detail-modal-title"
              className="font-heading text-xl font-bold"
            >
              Detail Pendataan &amp; Verifikasi
            </h2>
            <p className="mt-0.5 text-xs text-white/80">
              Tinjau data pengajuan magang, pembimbing lapangan, mata kuliah
              konversi, LOA, dan status SK mahasiswa.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal detail pendataan"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            ✕
          </button>
        </div>

        <div className="space-y-5 p-6">
          {isLoading ? (
            <LoadingStateCard title="Memuat detail pendataan" rows={4} />
          ) : isError || !data ? (
            <ErrorStateCard
              title="Gagal memuat detail pendataan"
              message={getApiErrorMessage(
                error,
                "Data detail pendataan mahasiswa tidak tersedia.",
              )}
              onRetry={() => void refetch()}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div>
                  <p className="text-base font-bold text-brand-ink">
                    {data.mahasiswa.nama}
                  </p>
                  <p className="text-xs text-brand-muted">
                    NIM {data.mahasiswa.nim} · Angkatan{" "}
                    {data.mahasiswa.angkatan} · {data.mahasiswa.prodi}
                  </p>
                </div>
                <StatusBadge tone={STATUS_BADGE_MAP[data.statusPendataan].tone}>
                  {STATUS_BADGE_MAP[data.statusPendataan].label}
                </StatusBadge>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Instansi &amp; Posisi
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-brand-ink">
                    {data.namaInstansi} · {data.posisi}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {data.alamatInstansi}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Pembimbing &amp; LOA
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-brand-ink">
                    UPI: {data.dosenPembimbing.namaBergelar}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Lapangan: {data.pembimbingLapangan || "-"}
                  </p>
                  {data.fileLoaAwalUrl ? (
                    <a
                      href={data.fileLoaAwalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-block text-xs font-semibold text-[#09198F] hover:underline"
                    >
                      Lihat LOA ({data.fileLoaAwalNama || "PDF"})
                    </a>
                  ) : null}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">
                      Plotting Dosen Kunjung (Opsional)
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-brand-ink">
                      {data.dosenKunjung
                        ? data.dosenKunjung.namaBergelar
                        : "Belum diplotting"}
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <select
                    aria-label="Pilih Dosen Kunjung"
                    value={selectedDosenKunjungId}
                    onChange={(e) =>
                      setDraftDosenKunjung({
                        pendataanId: data.id,
                        value: e.target.value,
                      })
                    }
                    disabled={
                      dosensQuery.isLoading || plotDosenKunjungMutation.isPending
                    }
                    className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs text-brand-ink outline-none focus:border-[#09198F]"
                  >
                    <option value="">-- Belum diplotting / Kosongkan --</option>
                    {(dosensQuery.data?.items ?? []).map((dosen) => (
                      <option key={dosen.id} value={dosen.id}>
                        {dosen.namaBergelar} ({dosen.nip})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={
                      dosensQuery.isLoading || plotDosenKunjungMutation.isPending
                    }
                    onClick={() => {
                      void handleSaveDosenKunjung();
                    }}
                    className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full bg-[#09198F] px-4 text-xs font-semibold text-white transition hover:bg-[#071470] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {plotDosenKunjungMutation.isPending
                      ? "Menyimpan..."
                      : "Simpan Dosen Kunjung"}
                  </button>
                </div>
                {activeDosenKunjungFeedback ? (
                  <p
                    className={`mt-2 text-xs font-medium ${
                      activeDosenKunjungFeedback.type === "success"
                        ? "text-emerald-700"
                        : "text-rose-700"
                    }`}
                  >
                    {activeDosenKunjungFeedback.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold tracking-wide text-slate-600 uppercase">
                  Mata Kuliah Konversi ({data.totalMkKonversi} MK ·{" "}
                  {data.totalSksKonversi} SKS)
                </h3>
                <div className="space-y-2">
                  {data.konversiMks.map((mk) => (
                    <div
                      key={mk.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-brand-ink">
                          {mk.kodeMk} · {mk.namaMk}
                        </p>
                        <p className="text-brand-muted">
                          Pengampu: {mk.dosenPengampu.namaBergelar}
                        </p>
                      </div>
                      <StatusBadge tone="info">{mk.sksKonversi} SKS</StatusBadge>
                    </div>
                  ))}
                </div>
              </div>

              {data.dokumenSks.length > 0 ? (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold tracking-wide text-slate-600 uppercase">
                    Dokumen SK Terkait
                  </h3>
                  <div className="space-y-2">
                    {data.dokumenSks.map((sk) => (
                      <div
                        key={sk.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-bold text-[#09198F]">
                            {sk.nomorSk}
                          </span>{" "}
                          <span className="text-slate-600">({sk.jenisSk})</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge
                            tone={
                              sk.statusPengesahan === "DISAHKAN"
                                ? "success"
                                : "warning"
                            }
                          >
                            {sk.statusPengesahan === "DISAHKAN"
                              ? "Disahkan"
                              : "Menunggu Pengesahan"}
                          </StatusBadge>
                          <a
                            href={`/api/sks/${sk.id}/unduh`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-[#09198F] hover:underline"
                          >
                            Unduh
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {actionError ? (
                <div
                  role="alert"
                  className={cn(
                    "rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700",
                  )}
                >
                  {actionError}
                </div>
              ) : null}

              {data.statusPendataan === "MENUNGGU" ? (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="catatanRevisiModal"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Catatan revisi (wajib diisi jika meminta revisi)
                    </label>
                    <textarea
                      id="catatanRevisiModal"
                      rows={2}
                      value={catatanRevisi}
                      onChange={(event) => setCatatanRevisi(event.target.value)}
                      placeholder="Tuliskan alasan revisi jika ada dokumen/data yang perlu diperbaiki..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 outline-none focus:border-[#09198F] focus:bg-white"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    <button
                      type="button"
                      disabled={decideMutation.isPending}
                      onClick={() => {
                        void handleRequestRevision();
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-rose-200 bg-rose-50 px-5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                    >
                      Minta Revisi
                    </button>
                    <button
                      type="button"
                      disabled={decideMutation.isPending}
                      onClick={() => {
                        void handleVerifyApprove();
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#09198F] px-6 text-xs font-semibold text-white transition hover:bg-[#071474] disabled:opacity-60"
                    >
                      {decideMutation.isPending
                        ? "Memproses..."
                        : "Setujui & Verifikasi"}
                    </button>
                  </div>
                </div>
              ) : data.statusPendataan === "TERVERIFIKASI" &&
                onOpenSkForStudent ? (
                <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSkForStudent(pendataanId);
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#09198F] px-5 text-xs font-semibold text-white transition hover:bg-[#071474]"
                  >
                    Catat / Unggah SK Mahasiswa Ini
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
