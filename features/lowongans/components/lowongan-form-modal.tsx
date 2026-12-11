"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { CompanyLogoBox } from "@/components/uis/company-logo-box";
import { CustomSelect } from "@/components/uis/custom-select";
import { ModalPortal } from "@/components/uis/modal-portal";
import { LoadingStateCard } from "@/components/uis/page-state";
import {
  useCreateLowonganMutation,
  useLowonganDetailQuery,
  useUpdateLowonganMutation,
} from "@/features/lowongans/hooks/use-lowongans";
import {
  formatLokasiModeKerja,
  lowonganFormSchema,
  parseLokasiModeKerja,
  type LowonganFormValues,
} from "@/features/lowongans/schemas/lowongan-form.schema";
import { useMasterDosensQuery } from "@/features/masters/hooks/use-masters";
import { MODE_KEGIATAN_OPTIONS } from "@/features/pendataans/components/program-mbkm-options";
import { useUploadFileMutation } from "@/features/uploads/hooks/use-upload-file";
import { getApiErrorMessage } from "@/libs/axios";
import { cn } from "@/utils/cn";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const MAX_POSTER_BYTES = 4 * 1024 * 1024;

interface LowonganFormModalProps {
  isOpen: boolean;
  editingLowonganId: string | null;
  onClose: () => void;
  onSuccessMessage: (message: string) => void;
}

const EMPTY_FORM_VALUES: LowonganFormValues = {
  judulLowongan: "",
  namaInstansi: "",
  posisiBidang: "",
  lokasiKota: "",
  modeKerja: "HYBRID",
  sumberLowongan: "MITRA_KAMPUS",
  kontakInstansi: "",
  deskripsi: "",
  persyaratan: "",
  logoUrl: "",
  posterUrl: "",
  tautanPendaftaran: "",
  dosenPjId: "",
  statusLowongan: "AKTIF",
};

export function LowonganFormModal({
  isOpen,
  editingLowonganId,
  onClose,
  onSuccessMessage,
}: LowonganFormModalProps) {
  const isEditing = Boolean(editingLowonganId);
  const { data: detail, isLoading: isLoadingDetail } = useLowonganDetailQuery(
    isOpen ? editingLowonganId : null,
  );
  const { data: dosensData } = useMasterDosensQuery();
  const createMutation = useCreateLowonganMutation();
  const updateMutation = useUpdateLowonganMutation();
  const uploadMutation = useUploadFileMutation();

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const posterInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingField, setUploadingField] = useState<
    "logo" | "poster" | null
  >(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const formValues = useMemo<LowonganFormValues>(() => {
    if (!isEditing || !detail) {
      return EMPTY_FORM_VALUES;
    }
    const parsedLokasi = parseLokasiModeKerja(detail.lokasiModeKerja);
    return {
      judulLowongan: detail.judulLowongan,
      namaInstansi: detail.namaInstansi,
      posisiBidang: detail.posisiBidang,
      lokasiKota: parsedLokasi.lokasiKota,
      modeKerja: parsedLokasi.modeKerja,
      sumberLowongan: detail.sumberLowongan,
      kontakInstansi: detail.kontakInstansi,
      deskripsi: detail.deskripsi,
      persyaratan: detail.persyaratan,
      logoUrl: detail.logoUrl ?? "",
      posterUrl: detail.posterUrl ?? "",
      tautanPendaftaran: detail.tautanPendaftaran ?? "",
      dosenPjId: detail.dosenPj?.id ?? "",
      statusLowongan: detail.statusLowongan,
    };
  }, [isEditing, detail]);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LowonganFormValues>({
    resolver: zodResolver(lowonganFormSchema),
    values: formValues,
  });

  const sumberLowongan = useWatch({ control, name: "sumberLowongan" });
  const watchedLokasiKota = useWatch({ control, name: "lokasiKota" });
  const watchedModeKerja = useWatch({ control, name: "modeKerja" });
  const watchedNamaInstansi = useWatch({ control, name: "namaInstansi" });
  const watchedLogoUrl = useWatch({ control, name: "logoUrl" });
  const watchedPosterUrl = useWatch({ control, name: "posterUrl" });
  const watchedDosenPjId = useWatch({ control, name: "dosenPjId" });
  const watchedStatusLowongan = useWatch({ control, name: "statusLowongan" });

  const hasValidLokasi = (watchedLokasiKota?.trim().length ?? 0) >= 2;
  const previewLokasiMode = hasValidLokasi
    ? formatLokasiModeKerja(watchedLokasiKota, watchedModeKerja ?? "HYBRID")
    : "";

  const isSubmitting =
    createMutation.isPending ||
    updateMutation.isPending ||
    uploadMutation.isPending;
  const dosens = dosensData?.items ?? [];

  if (!isOpen) {
    return null;
  }

  const handleLogoSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setSubmitError(null);
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setSubmitError("Format logo instansi wajib berupa JPG, PNG, atau WEBP.");
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setSubmitError("Ukuran logo instansi maksimal 2 MB.");
      return;
    }

    try {
      setUploadingField("logo");
      const uploaded = await uploadMutation.mutateAsync({
        file,
        category: "logo-instansi",
      });
      setValue("logoUrl", uploaded.fileUrl, {
        shouldDirty: true,
        shouldValidate: true,
      });
    } catch (err) {
      setSubmitError(
        getApiErrorMessage(err, "Gagal mengunggah logo instansi."),
      );
    } finally {
      setUploadingField(null);
    }
  };

  const handlePosterSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setSubmitError(null);
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setSubmitError("Format poster lowongan wajib berupa JPG, PNG, atau WEBP.");
      return;
    }
    if (file.size > MAX_POSTER_BYTES) {
      setSubmitError("Ukuran poster lowongan maksimal 4 MB.");
      return;
    }

    try {
      setUploadingField("poster");
      const uploaded = await uploadMutation.mutateAsync({
        file,
        category: "poster-lowongan",
      });
      setValue("posterUrl", uploaded.fileUrl, {
        shouldDirty: true,
        shouldValidate: true,
      });
    } catch (err) {
      setSubmitError(
        getApiErrorMessage(err, "Gagal mengunggah poster lowongan."),
      );
    } finally {
      setUploadingField(null);
    }
  };

  const submitForm = async (values: LowonganFormValues) => {
    setSubmitError(null);
    const dosenPjId =
      values.sumberLowongan === "BINAAN_DOSEN" && values.dosenPjId?.trim()
        ? values.dosenPjId.trim()
        : null;
    const logoUrl = values.logoUrl?.trim() ? values.logoUrl.trim() : null;
    const posterUrl = values.posterUrl?.trim() ? values.posterUrl.trim() : null;
    const tautanPendaftaran = values.tautanPendaftaran?.trim()
      ? values.tautanPendaftaran.trim()
      : null;
    const lokasiModeKerja = formatLokasiModeKerja(
      values.lokasiKota,
      values.modeKerja,
    );

    try {
      if (isEditing && editingLowonganId) {
        await updateMutation.mutateAsync({
          id: editingLowonganId,
          payload: {
            judulLowongan: values.judulLowongan,
            namaInstansi: values.namaInstansi,
            posisiBidang: values.posisiBidang,
            lokasiModeKerja,
            sumberLowongan: values.sumberLowongan,
            kontakInstansi: values.kontakInstansi,
            deskripsi: values.deskripsi,
            persyaratan: values.persyaratan,
            logoUrl,
            posterUrl,
            tautanPendaftaran,
            dosenPjId,
            statusLowongan: values.statusLowongan,
          },
        });
        onSuccessMessage(
          `Lowongan "${values.judulLowongan}" berhasil diperbarui.`,
        );
      } else {
        await createMutation.mutateAsync({
          judulLowongan: values.judulLowongan,
          namaInstansi: values.namaInstansi,
          posisiBidang: values.posisiBidang,
          lokasiModeKerja,
          sumberLowongan: values.sumberLowongan,
          kontakInstansi: values.kontakInstansi,
          deskripsi: values.deskripsi,
          persyaratan: values.persyaratan,
          logoUrl,
          posterUrl,
          tautanPendaftaran,
          dosenPjId,
          statusLowongan: values.statusLowongan === "DRAF" ? "DRAF" : "AKTIF",
        });
        onSuccessMessage(
          values.statusLowongan === "DRAF"
            ? `Draf lowongan "${values.judulLowongan}" berhasil disimpan.`
            : `Lowongan "${values.judulLowongan}" berhasil dipublikasikan.`,
        );
      }
      onClose();
    } catch (err) {
      setSubmitError(
        getApiErrorMessage(err, "Gagal menyimpan informasi lowongan."),
      );
    }
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4 dark:bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lowongan-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[26px] rounded-b-none bg-white shadow-modal sm:max-h-[90dvh] sm:rounded-[24px] dark:border dark:border-slate-800 dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 bg-gradient-to-r from-[#09198F] to-[#1D30C0] px-5 py-4 text-white sm:px-6 sm:py-5">
          <div>
            <h2
              id="lowongan-modal-title"
              className="font-heading text-xl font-bold"
            >
              {isEditing ? "Edit Lowongan Magang" : "Tambah Lowongan Baru"}
            </h2>
            <p className="mt-0.5 text-xs text-white/80">
              Lengkapi informasi yang akan ditampilkan di portal mahasiswa.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal lowongan"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
          {isEditing && isLoadingDetail ? (
            <LoadingStateCard title="Memuat detail lowongan" rows={4} />
          ) : (
            <form
              onSubmit={(event) => {
                void handleSubmit(submitForm)(event);
              }}
              className="space-y-4"
            >
              {submitError ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300"
                >
                  {submitError}
                </div>
              ) : null}

              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/50">
                <div className="flex items-center gap-3.5">
                  <CompanyLogoBox
                    companyName={watchedNamaInstansi?.trim() || "Mitra"}
                    logoUrl={watchedLogoUrl || null}
                    size="lg"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Logo Instansi / Mitra
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Format JPG, PNG, atau WEBP (maksimal 2 MB).
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) => {
                      void handleLogoSelect(event);
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadMutation.isPending}
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-[#09198F] bg-white px-4 text-xs font-semibold text-[#09198F] transition hover:bg-[#EEF2FF] disabled:opacity-60 dark:border-blue-400 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-blue-950/60"
                  >
                    {uploadingField === "logo"
                      ? "Mengunggah..."
                      : watchedLogoUrl
                        ? "Ganti logo"
                        : "Unggah logo"}
                  </button>
                  {watchedLogoUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setValue("logoUrl", "", {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/60"
                    >
                      Hapus
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Poster Lowongan (Opsional)
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Unggah poster informasi magang berformat JPG, PNG, atau WEBP (maksimal 4 MB).
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={posterInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(event) => {
                        void handlePosterSelect(event);
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadMutation.isPending}
                      onClick={() => posterInputRef.current?.click()}
                      className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-[#09198F] bg-white px-4 text-xs font-semibold text-[#09198F] transition hover:bg-[#EEF2FF] disabled:opacity-60 dark:border-blue-400 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-blue-950/60"
                    >
                      {uploadingField === "poster"
                        ? "Mengunggah..."
                        : watchedPosterUrl
                          ? "Ganti poster"
                          : "Unggah poster"}
                    </button>
                    {watchedPosterUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setValue("posterUrl", "", {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                        className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/60"
                      >
                        Hapus
                      </button>
                    ) : null}
                  </div>
                </div>

                {watchedPosterUrl ? (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                    <img
                      src={watchedPosterUrl}
                      alt="Pratinjau poster lowongan"
                      className="max-h-56 w-full object-contain bg-slate-100/80 dark:bg-slate-950/60"
                    />
                  </div>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="judulLowongan"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Judul lowongan
                  </label>
                  <input
                    id="judulLowongan"
                    type="text"
                    placeholder="Contoh: UI/UX Designer Intern"
                    {...register("judulLowongan")}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
                  />
                  {errors.judulLowongan ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {errors.judulLowongan.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="namaInstansi"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Nama instansi
                  </label>
                  <input
                    id="namaInstansi"
                    type="text"
                    placeholder="Nama perusahaan atau unit"
                    {...register("namaInstansi")}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
                  />
                  {errors.namaInstansi ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {errors.namaInstansi.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="posisiBidang"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Posisi / bidang
                  </label>
                  <input
                    id="posisiBidang"
                    type="text"
                    placeholder="Product Design"
                    {...register("posisiBidang")}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
                  />
                  {errors.posisiBidang ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {errors.posisiBidang.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="lokasiKota"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Lokasi &amp; mode kerja
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      id="lokasiKota"
                      type="text"
                      placeholder="Ketik lokasi (cth: Bandung)"
                      {...register("lokasiKota")}
                      className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-base text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "hidden shrink-0 text-sm font-extrabold transition sm:inline",
                        hasValidLokasi
                          ? "text-[#09198F] dark:text-blue-400"
                          : "text-slate-300 dark:text-slate-600",
                      )}
                    >
                      -
                    </span>
                    <CustomSelect
                      id="modeKerja"
                      ariaLabel="Pilih mode kerja"
                      disabled={!hasValidLokasi}
                      value={watchedModeKerja ?? "HYBRID"}
                      onChange={(nextVal) =>
                        setValue(
                          "modeKerja",
                          nextVal as LowonganFormValues["modeKerja"],
                          { shouldValidate: true, shouldDirty: true },
                        )
                      }
                      className="w-full shrink-0 sm:w-[140px]"
                      triggerClassName="px-3 text-xs font-semibold"
                      options={MODE_KEGIATAN_OPTIONS}
                    />
                  </div>
                  {hasValidLokasi ? (
                    <p className="text-[11px] font-semibold text-[#09198F] dark:text-blue-400">
                      Hasil akhir: {previewLokasiMode}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      Tulis lokasi terlebih dahulu untuk memilih mode kerja.
                    </p>
                  )}
                  {errors.lokasiKota ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {errors.lokasiKota.message}
                    </p>
                  ) : errors.modeKerja ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {errors.modeKerja.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="sumberLowongan"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Sumber lowongan
                  </label>
                  <CustomSelect
                    id="sumberLowongan"
                    ariaLabel="Sumber lowongan"
                    value={sumberLowongan ?? "MITRA_KAMPUS"}
                    onChange={(nextVal) => {
                      const typed =
                        nextVal as LowonganFormValues["sumberLowongan"];
                      setValue("sumberLowongan", typed, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                      if (typed === "MITRA_KAMPUS") {
                        setValue("dosenPjId", "", {
                          shouldValidate: true,
                        });
                      }
                    }}
                    options={[
                      { value: "MITRA_KAMPUS", label: "Mitra Kampus" },
                      { value: "BINAAN_DOSEN", label: "Tawaran Dosen" },
                    ]}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="kontakInstansi"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Kontak instansi
                  </label>
                  <input
                    id="kontakInstansi"
                    type="text"
                    placeholder="talent@perusahaan.id atau 0812..."
                    {...register("kontakInstansi")}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
                  />
                  {errors.kontakInstansi ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {errors.kontakInstansi.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="tautanPendaftaran"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Tautan pendaftaran mandiri (Opsional)
                  </label>
                  <input
                    id="tautanPendaftaran"
                    type="url"
                    placeholder="https://karir.perusahaan.id/magang"
                    {...register("tautanPendaftaran")}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Mahasiswa akan diarahkan ke tautan ini untuk mendaftar secara mandiri di luar portal hingga memperoleh LOA.
                  </p>
                  {errors.tautanPendaftaran ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {errors.tautanPendaftaran.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="deskripsi"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Deskripsi
                  </label>
                  <textarea
                    id="deskripsi"
                    rows={3}
                    placeholder="Jelaskan lingkup pekerjaan..."
                    {...register("deskripsi")}
                    className="min-h-[96px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-base text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
                  />
                  {errors.deskripsi ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {errors.deskripsi.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="persyaratan"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Persyaratan
                  </label>
                  <textarea
                    id="persyaratan"
                    rows={3}
                    placeholder="Tuliskan kemampuan yang dibutuhkan..."
                    {...register("persyaratan")}
                    className="min-h-[96px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-base text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:bg-slate-800"
                  />
                  {errors.persyaratan ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {errors.persyaratan.message}
                    </p>
                  ) : null}
                </div>

                {sumberLowongan === "BINAAN_DOSEN" ? (
                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="dosenPjId"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Dosen penanggung jawab
                    </label>
                    <CustomSelect
                      id="dosenPjId"
                      ariaLabel="Dosen penanggung jawab"
                      placeholder="Pilih dosen"
                      value={watchedDosenPjId ?? ""}
                      onChange={(nextVal) =>
                        setValue("dosenPjId", nextVal, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      options={[
                        { value: "", label: "Pilih dosen" },
                        ...dosens.map((dosen) => ({
                          value: dosen.id,
                          label: `${dosen.namaBergelar} (${dosen.nip})`,
                        })),
                      ]}
                    />
                    {errors.dosenPjId ? (
                      <p className="text-xs text-rose-600 dark:text-rose-400">
                        {errors.dosenPjId.message}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {isEditing ? (
                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="statusLowongan"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Status publikasi
                    </label>
                    <CustomSelect
                      id="statusLowongan"
                      ariaLabel="Status publikasi"
                      value={watchedStatusLowongan ?? "AKTIF"}
                      onChange={(nextVal) =>
                        setValue(
                          "statusLowongan",
                          nextVal as LowonganFormValues["statusLowongan"],
                          { shouldValidate: true, shouldDirty: true },
                        )
                      }
                      options={[
                        { value: "AKTIF", label: "Aktif (Tampil di Portal)" },
                        { value: "DRAF", label: "Draf" },
                        { value: "TUTUP", label: "Ditutup" },
                      ]}
                    />
                  </div>
                ) : null}
              </div>

              <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 pb-[env(safe-area-inset-bottom)] sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:pb-0 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Batal
                </button>

                {!isEditing ? (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setValue("statusLowongan", "DRAF");
                      void handleSubmit(submitForm)();
                    }}
                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#09198F] bg-white px-5 text-xs font-semibold text-[#09198F] transition hover:bg-[#EEF2FF] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto dark:border-blue-400 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-blue-950/60"
                  >
                    Simpan draf
                  </button>
                ) : null}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  onClick={() => {
                    if (!isEditing) {
                      setValue("statusLowongan", "AKTIF");
                    }
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#09198F] px-6 text-xs font-semibold text-white transition hover:bg-[#071474] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {isSubmitting
                    ? "Menyimpan..."
                    : isEditing
                      ? "Simpan perubahan"
                      : "Publikasikan lowongan"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}
