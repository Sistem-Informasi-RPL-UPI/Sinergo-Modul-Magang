"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ConfirmDialog } from "@/components/uis/confirm-dialog";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import { LogbookBuktiModal } from "@/features/logbooks/components/logbook-bukti-modal";
import {
  useCreateLogbookMutation,
  useDeleteLogbookMutation,
  useLogbooksQuery,
  useUpdateLogbookMutation,
} from "@/features/logbooks/hooks/use-logbooks";
import {
  logbookFormSchema,
  type LogbookFormValues,
} from "@/features/logbooks/schemas/logbook-form.schema";
import type { LogbookItemDto } from "@/features/logbooks/types/logbook.type";
import { useUploadFileMutation } from "@/features/uploads/hooks/use-upload-file";
import { getApiErrorMessage } from "@/libs/axios";
import { useLogbookStore } from "@/stores/use-logbook-store";
import { cn } from "@/utils/cn";

const EMPTY_LOGBOOK_DEFAULTS: LogbookFormValues = {
  jenisCatatan: "MINGGUAN",
  tanggal: "",
  mingguKe: 1,
  deskripsiKegiatan: "",
  fotoBuktiUrl: "",
  namaFileBukti: "",
};

const tableDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatTableDate(raw: string): string {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return tableDateFormatter.format(parsed);
}

function formatSemesterBadge(jenisSemester: string | undefined): string {
  if (!jenisSemester) {
    return "Semester Aktif";
  }
  const normalized = jenisSemester.toLowerCase();
  if (normalized.includes("ganjil")) return "Semester Ganjil";
  if (normalized.includes("genap")) return "Semester Genap";
  return `Semester ${jenisSemester}`;
}

export function MahasiswaLogbooksView() {
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useLogbooksQuery({ limit: 50 });

  const createMutation = useCreateLogbookMutation();
  const updateMutation = useUpdateLogbookMutation();
  const deleteMutation = useDeleteLogbookMutation();
  const uploadMutation = useUploadFileMutation();

  const {
    editingLogbookId,
    previewLogbookId,
    deletingLogbookId,
    setEditingLogbookId,
    setPreviewLogbookId,
    setDeletingLogbookId,
  } = useLogbookStore();

  const [formActionError, setFormActionError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const items = useMemo(() => data?.items ?? [], [data]);
  const pendataanContext = data?.pendataanContext ?? null;
  const stats = data?.stats;

  const editingItem = useMemo(
    () => items.find((item) => item.id === editingLogbookId) ?? null,
    [items, editingLogbookId],
  );
  const previewItem = useMemo(
    () => items.find((item) => item.id === previewLogbookId) ?? null,
    [items, previewLogbookId],
  );
  const deletingItem = useMemo(
    () => items.find((item) => item.id === deletingLogbookId) ?? null,
    [items, deletingLogbookId],
  );

  const defaultWeek = Math.max(1, stats?.mingguBerjalan ?? 1);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<LogbookFormValues>({
    resolver: zodResolver(logbookFormSchema),
    defaultValues: {
      ...EMPTY_LOGBOOK_DEFAULTS,
      mingguKe: defaultWeek,
    },
    mode: "onTouched",
  });

  const watchedJenisCatatan = useWatch({ control, name: "jenisCatatan" });
  const watchedFotoUrl = useWatch({ control, name: "fotoBuktiUrl" });
  const watchedFotoNama = useWatch({ control, name: "namaFileBukti" });

  const { ref: tanggalRegisterRef, ...tanggalRegisterRest } =
    register("tanggal");

  const startNewLogbook = () => {
    setEditingLogbookId(null);
    setFormActionError(null);
    reset({
      ...EMPTY_LOGBOOK_DEFAULTS,
      mingguKe: defaultWeek,
    });
    dateInputRef.current?.focus();
    dateInputRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const startEditLogbook = (item: LogbookItemDto) => {
    setEditingLogbookId(item.id);
    setFormActionError(null);
    reset({
      jenisCatatan: item.jenisCatatan,
      tanggal: item.tanggal,
      mingguKe: item.mingguKe,
      deskripsiKegiatan: item.deskripsiKegiatan,
      fotoBuktiUrl: item.fotoBuktiUrl,
      namaFileBukti: item.namaFileBukti,
    });
    dateInputRef.current?.focus();
    dateInputRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const applyRekapBulananTemplate = () => {
    setValue(
      "deskripsiKegiatan",
      "1. Kegiatan utama minggu 1: \n2. Kegiatan utama minggu 2: \n3. Kegiatan utama minggu 3: \n4. Kegiatan utama minggu 4: ",
      { shouldValidate: true, shouldDirty: true },
    );
  };

  const handleBuktiFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setFormActionError(null);
    try {
      const uploaded = await uploadMutation.mutateAsync({
        file,
        category: "logbook-bukti",
      });
      setValue("fotoBuktiUrl", uploaded.fileUrl, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("namaFileBukti", uploaded.originalName, {
        shouldValidate: true,
        shouldDirty: true,
      });
      showToast(`Foto bukti ${uploaded.originalName} berhasil diunggah.`);
    } catch (err: unknown) {
      setFormActionError(
        getApiErrorMessage(
          err,
          "Gagal mengunggah foto bukti. Gunakan PNG atau JPG maksimal 4 MB.",
        ),
      );
    }
  };

  const onValidSubmit = async (values: LogbookFormValues) => {
    setFormActionError(null);
    try {
      if (editingItem) {
        await updateMutation.mutateAsync({
          id: editingItem.id,
          payload: values,
        });
        setEditingLogbookId(null);
        showToast("Catatan logbook berhasil diperbarui dan dikirim ulang.");
      } else {
        await createMutation.mutateAsync(values);
        showToast("Catatan logbook berhasil disimpan.");
      }
      reset({
        ...EMPTY_LOGBOOK_DEFAULTS,
        mingguKe: defaultWeek,
      });
    } catch (err: unknown) {
      setFormActionError(
        getApiErrorMessage(err, "Gagal menyimpan catatan logbook."),
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) {
      return;
    }
    try {
      await deleteMutation.mutateAsync(deletingItem.id);
      if (editingLogbookId === deletingItem.id) {
        setEditingLogbookId(null);
        reset({
          ...EMPTY_LOGBOOK_DEFAULTS,
          mingguKe: defaultWeek,
        });
      }
      setDeletingLogbookId(null);
      showToast("Catatan logbook berhasil dihapus.");
    } catch (err: unknown) {
      setDeletingLogbookId(null);
      setFormActionError(
        getApiErrorMessage(err, "Gagal menghapus catatan logbook."),
      );
    }
  };

  const isVerifiedPendataan =
    pendataanContext?.statusPendataan === "TERVERIFIKASI";
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-[28px] font-extrabold tracking-[-0.02em] text-brand-ink dark:text-slate-100">
            Logbook Kegiatan
          </h1>
          <p className="mt-0.5 text-[13.5px] text-brand-muted dark:text-slate-400">
            Catat progres kegiatan dan pantau validasi dosen pembimbing.
          </p>
        </div>

        {isVerifiedPendataan ? (
          <button
            type="button"
            onClick={startNewLogbook}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-r from-brand-deep to-brand-royal px-5 py-2.5 text-[13px] font-bold text-white shadow-nav-active transition-opacity hover:opacity-95"
          >
            <span aria-hidden="true">+</span>
            <span>Tambah logbook</span>
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <LoadingStateCard title="Memuat logbook kegiatan" rows={4} />
      ) : isError ? (
        <ErrorStateCard
          title="Gagal memuat logbook kegiatan"
          message={getApiErrorMessage(
            error,
            "Terjadi kendala saat mengambil riwayat logbook Anda.",
          )}
          onRetry={() => void refetch()}
        />
      ) : !isVerifiedPendataan ? (
        <EmptyStateCard
          title="Logbook Kegiatan Belum Terbuka"
          description="Pengisian logbook kegiatan hanya dapat dilakukan setelah pengajuan Pendataan Magang Anda pada semester aktif berstatus Terverifikasi."
          action={
            <Link
              href="/mahasiswa/pendataan"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-gradient-to-r from-brand-deep to-brand-royal px-6 py-2.5 text-[13.5px] font-bold text-white shadow-nav-active"
            >
              Buka Pendataan Magang
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
          {/* Left Card: Catat Kegiatan */}
          <form
            onSubmit={(event) => {
              void handleSubmit(onValidSubmit)(event);
            }}
            noValidate
            className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-royal dark:bg-slate-800 dark:text-blue-400"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                  >
                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                  </svg>
                </div>
                <div>
                  <h2 className="font-heading text-[18px] font-extrabold text-brand-ink dark:text-slate-100">
                    {editingItem ? "Ubah Kegiatan" : "Catat Kegiatan"}
                  </h2>
                  <p className="text-[12px] text-brand-muted dark:text-slate-400">
                    {editingItem
                      ? `Memperbaiki catatan Minggu ${editingItem.mingguKe}`
                      : "Bagikan progresmu minggu ini."}
                  </p>
                </div>
              </div>

              {editingItem ? (
                <button
                  type="button"
                  onClick={startNewLogbook}
                  className="text-[12px] font-bold text-brand-royal hover:underline dark:text-blue-400"
                >
                  Batal
                </button>
              ) : null}
            </div>

            {/* Segmented Toggle Mingguan / Rekap Bulanan */}
            <div
              role="tablist"
              aria-label="Jenis catatan logbook"
              className="mt-5 grid grid-cols-2 rounded-full bg-brand-soft p-1 dark:bg-slate-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={watchedJenisCatatan === "MINGGUAN"}
                onClick={() =>
                  setValue("jenisCatatan", "MINGGUAN", {
                    shouldValidate: true,
                  })
                }
                className={cn(
                  "min-h-[40px] rounded-full px-3 py-1.5 text-[12.5px] font-bold transition-all",
                  watchedJenisCatatan === "MINGGUAN"
                    ? "bg-white text-brand-royal shadow-sm dark:bg-slate-900 dark:text-blue-400"
                    : "text-brand-muted hover:text-brand-ink dark:text-slate-400 dark:hover:text-slate-100",
                )}
              >
                Mingguan
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={watchedJenisCatatan === "REKAP_BULANAN"}
                onClick={() =>
                  setValue("jenisCatatan", "REKAP_BULANAN", {
                    shouldValidate: true,
                  })
                }
                className={cn(
                  "min-h-[40px] rounded-full px-3 py-1.5 text-[12.5px] font-bold transition-all",
                  watchedJenisCatatan === "REKAP_BULANAN"
                    ? "bg-white text-brand-royal shadow-sm dark:bg-slate-900 dark:text-blue-400"
                    : "text-brand-muted hover:text-brand-ink dark:text-slate-400 dark:hover:text-slate-100",
                )}
              >
                Rekap Bulanan
              </button>
            </div>

            {formActionError ? (
              <div
                role="alert"
                className="mt-4 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] font-medium text-[#991B1B] dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300"
              >
                {formActionError}
              </div>
            ) : null}

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="logbook-tanggal"
                  className="mb-1.5 block text-[12px] font-bold text-brand-ink dark:text-slate-100"
                >
                  {watchedJenisCatatan === "REKAP_BULANAN"
                    ? "Tanggal rekap bulanan"
                    : "Tanggal"}
                </label>
                <input
                  id="logbook-tanggal"
                  type="date"
                  min={pendataanContext.tanggalMulai}
                  max={pendataanContext.tanggalSelesai}
                  {...tanggalRegisterRest}
                  ref={(el) => {
                    tanggalRegisterRef(el);
                    dateInputRef.current = el;
                  }}
                  className="w-full rounded-[14px] border border-brand-border bg-white px-3.5 py-2.5 text-[13px] font-semibold text-brand-ink outline-none focus:border-brand-royal dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-400"
                />
                {errors.tanggal ? (
                  <p className="mt-1 text-[11.5px] font-medium text-[#B91C1C] dark:text-rose-400">
                    {errors.tanggal.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="logbook-minggu"
                  className="mb-1.5 block text-[12px] font-bold text-brand-ink dark:text-slate-100"
                >
                  {watchedJenisCatatan === "REKAP_BULANAN"
                    ? "Bulan ke-"
                    : "Minggu ke-"}
                </label>
                <input
                  id="logbook-minggu"
                  type="number"
                  min={1}
                  max={watchedJenisCatatan === "REKAP_BULANAN" ? 12 : 30}
                  {...register("mingguKe", { valueAsNumber: true })}
                  className="w-full rounded-[14px] border border-brand-border bg-white px-3.5 py-2.5 text-[13px] font-bold text-brand-ink outline-none focus:border-brand-royal dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-400"
                />
                {errors.mingguKe ? (
                  <p className="mt-1 text-[11.5px] font-medium text-[#B91C1C] dark:text-rose-400">
                    {errors.mingguKe.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="logbook-deskripsi"
                  className="block text-[12px] font-bold text-brand-ink dark:text-slate-100"
                >
                  Deskripsi kegiatan
                </label>
                {watchedJenisCatatan === "REKAP_BULANAN" ? (
                  <button
                    type="button"
                    onClick={applyRekapBulananTemplate}
                    className="text-[11.5px] font-bold text-brand-royal hover:underline dark:text-blue-400"
                  >
                    Isi template 4 poin
                  </button>
                ) : null}
              </div>
              <textarea
                id="logbook-deskripsi"
                rows={4}
                placeholder={
                  watchedJenisCatatan === "REKAP_BULANAN"
                    ? "Tuliskan 4 poin kegiatan utama bulanan setiap hari Jumat..."
                    : "Ceritakan kegiatan, progres, atau kendala yang dihadapi..."
                }
                {...register("deskripsiKegiatan")}
                className="w-full rounded-[14px] border border-brand-border bg-white px-3.5 py-2.5 text-[13px] text-brand-ink outline-none placeholder:text-brand-muted focus:border-brand-royal dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400"
              />
              {errors.deskripsiKegiatan ? (
                <p className="mt-1 text-[11.5px] font-medium text-[#B91C1C] dark:text-rose-400">
                  {errors.deskripsiKegiatan.message}
                </p>
              ) : null}
            </div>

            <div className="mt-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg"
                onChange={handleBuktiFileChange}
                className="sr-only"
              />

              <button
                type="button"
                disabled={uploadMutation.isPending}
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[16px] border border-dashed border-slate-300 bg-white px-4 py-3 text-left transition-colors hover:border-brand-royal hover:bg-brand-soft/30 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-blue-400 dark:hover:bg-slate-800/80"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-royal dark:bg-slate-900 dark:text-blue-400"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                    >
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                  </span>
                  <span className="min-w-0 truncate text-[12.5px] font-bold text-brand-ink dark:text-slate-100">
                    {uploadMutation.isPending
                      ? "Mengunggah foto..."
                      : watchedFotoNama || "Unggah foto bukti"}
                  </span>
                </div>
                <span className="shrink-0 text-[11px] font-medium text-brand-muted dark:text-slate-400">
                  {watchedFotoUrl ? "Ganti foto" : "PNG atau JPG, maksimal 4 MB"}
                </span>
              </button>
              {errors.fotoBuktiUrl ? (
                <p className="mt-1 text-[11.5px] font-medium text-[#B91C1C] dark:text-rose-400">
                  {errors.fotoBuktiUrl.message}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || uploadMutation.isPending}
              className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-deep to-brand-royal px-6 py-2.5 text-[13.5px] font-bold text-white shadow-nav-active transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              {isSubmitting
                ? "Menyimpan..."
                : editingItem
                  ? "Simpan perubahan"
                  : "Simpan kegiatan"}
            </button>
          </form>

          {/* Right Card: Riwayat Kegiatan */}
          <section
            aria-label="Riwayat Kegiatan Logbook"
            className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-[18px] font-extrabold text-brand-ink dark:text-slate-100">
                  Riwayat Kegiatan
                </h2>
                <p className="mt-0.5 text-[12.5px] text-brand-muted dark:text-slate-400">
                  {stats?.totalEntri ?? items.length} aktivitas tercatat ·{" "}
                  {stats?.tervalidasi ?? 0} tervalidasi
                </p>
              </div>

              <StatusBadge tone="info">
                {formatSemesterBadge(pendataanContext.semester.jenisSemester)}
              </StatusBadge>
            </div>

            <div className="grid grid-cols-[120px_minmax(0,1fr)_60px] gap-3 rounded-[12px] bg-brand-soft px-4 py-2.5 text-[11.5px] font-bold text-brand-muted dark:bg-slate-800 dark:text-slate-400">
              <span>Tanggal</span>
              <span>Kegiatan</span>
              <span className="text-right">Bukti</span>
            </div>

            {items.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <p className="font-heading text-[15px] font-bold text-brand-ink dark:text-slate-100">
                  Belum ada catatan logbook
                </p>
                <p className="mt-1 text-[13px] text-brand-muted dark:text-slate-400">
                  Gunakan formulir Catat Kegiatan di sebelah kiri untuk mencatat
                  aktivitas pertama Anda.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item) => {
                  const statusMeta =
                    item.statusValidasi === "TERVALIDASI"
                      ? { label: "Tervalidasi", tone: "success" as const }
                      : item.statusValidasi === "PERLU_REVISI"
                        ? { label: "Perlu revisi", tone: "danger" as const }
                        : {
                            label: "Menunggu validasi",
                            tone: "warning" as const,
                          };

                  return (
                    <li
                      key={item.id}
                      className="grid grid-cols-1 items-start gap-3 px-2 py-4 sm:grid-cols-[120px_minmax(0,1fr)_60px] sm:px-4"
                    >
                      <div>
                        <p className="text-[12.5px] font-extrabold text-brand-ink dark:text-slate-100">
                          {formatTableDate(item.tanggal)}
                        </p>
                        <p className="mt-0.5 text-[11.5px] font-medium text-brand-muted dark:text-slate-400">
                          {item.jenisCatatan === "REKAP_BULANAN"
                            ? `Bulan ${item.mingguKe}`
                            : `Minggu ${item.mingguKe}`}
                        </p>
                      </div>

                      <div className="min-w-0">
                        <p className="line-clamp-2 text-[13px] leading-relaxed text-brand-ink dark:text-slate-200">
                          {item.deskripsiKegiatan}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <StatusBadge tone={statusMeta.tone}>
                            {statusMeta.label}
                          </StatusBadge>

                          {item.jenisCatatan === "REKAP_BULANAN" ? (
                            <StatusBadge tone="neutral">
                              Rekap Bulanan
                            </StatusBadge>
                          ) : null}

                          {item.isEditable ? (
                            <>
                              <button
                                type="button"
                                onClick={() => startEditLogbook(item)}
                                className="px-2 py-1 text-[11.5px] font-bold text-brand-royal hover:underline dark:text-blue-400"
                              >
                                Ubah
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingLogbookId(item.id)}
                                className="px-2 py-1 text-[11.5px] font-bold text-[#B91C1C] hover:underline dark:text-rose-400"
                              >
                                Hapus
                              </button>
                            </>
                          ) : null}
                        </div>

                        {item.catatanPembimbing ? (
                          <p className="mt-2 rounded-[10px] bg-brand-soft px-3 py-2 text-[12px] text-brand-muted dark:bg-slate-800 dark:text-slate-300">
                            <strong className="text-brand-ink dark:text-slate-100">
                              Catatan pembimbing:
                            </strong>{" "}
                            {item.catatanPembimbing}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setPreviewLogbookId(item.id)}
                          aria-label={`Lihat bukti kegiatan Minggu ${item.mingguKe}`}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand-royal transition-colors hover:bg-brand-royal hover:text-white dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-blue-600 dark:hover:text-white"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-[18px] w-[18px]"
                            aria-hidden="true"
                          >
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                          </svg>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      <LogbookBuktiModal
        logbook={previewItem}
        onClose={() => setPreviewLogbookId(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingItem)}
        title="Hapus Catatan Logbook?"
        description={
          deletingItem
            ? `Catatan logbook Minggu ${deletingItem.mingguKe} (${formatTableDate(deletingItem.tanggal)}) akan dihapus permanen.`
            : ""
        }
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        tone="danger"
        isLoading={deleteMutation.isPending}
        onClose={() => setDeletingLogbookId(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-[80] max-w-sm rounded-[14px] bg-brand-ink px-[18px] py-3 text-[13px] font-semibold text-white shadow-[0_10px_25px_rgba(0,0,0,0.2)] dark:border dark:border-slate-700 dark:bg-slate-800"
        >
          {toastMessage}
        </div>
      ) : null}
    </div>
  );
}
