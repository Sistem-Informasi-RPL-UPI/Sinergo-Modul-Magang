"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { LoadingStateCard } from "@/components/uis/page-state";
import {
  useCreateLowonganMutation,
  useLowonganDetailQuery,
  useUpdateLowonganMutation,
} from "@/features/lowongans/hooks/use-lowongans";
import {
  lowonganFormSchema,
  type LowonganFormValues,
} from "@/features/lowongans/schemas/lowongan-form.schema";
import { useMasterDosensQuery } from "@/features/masters/hooks/use-masters";
import { getApiErrorMessage } from "@/libs/axios";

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
  lokasiModeKerja: "",
  sumberLowongan: "MITRA_KAMPUS",
  kontakInstansi: "",
  deskripsi: "",
  persyaratan: "",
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
    return {
      judulLowongan: detail.judulLowongan,
      namaInstansi: detail.namaInstansi,
      posisiBidang: detail.posisiBidang,
      lokasiModeKerja: detail.lokasiModeKerja,
      sumberLowongan: detail.sumberLowongan,
      kontakInstansi: detail.kontakInstansi,
      deskripsi: detail.deskripsi,
      persyaratan: detail.persyaratan,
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
  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const dosens = dosensData?.items ?? [];

  if (!isOpen) {
    return null;
  }

  const submitForm = async (values: LowonganFormValues) => {
    setSubmitError(null);
    const dosenPjId = values.dosenPjId?.trim() ? values.dosenPjId.trim() : null;

    try {
      if (isEditing && editingLowonganId) {
        await updateMutation.mutateAsync({
          id: editingLowonganId,
          payload: {
            judulLowongan: values.judulLowongan,
            namaInstansi: values.namaInstansi,
            posisiBidang: values.posisiBidang,
            lokasiModeKerja: values.lokasiModeKerja,
            sumberLowongan: values.sumberLowongan,
            kontakInstansi: values.kontakInstansi,
            deskripsi: values.deskripsi,
            persyaratan: values.persyaratan,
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
          lokasiModeKerja: values.lokasiModeKerja,
          sumberLowongan: values.sumberLowongan,
          kontakInstansi: values.kontakInstansi,
          deskripsi: values.deskripsi,
          persyaratan: values.persyaratan,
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lowongan-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[24px] bg-white shadow-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#09198F] to-[#1D30C0] px-6 py-5 text-white">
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

        <div className="p-6">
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
                  className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
                >
                  {submitError}
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="judulLowongan"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Judul lowongan
                  </label>
                  <input
                    id="judulLowongan"
                    type="text"
                    placeholder="Contoh: UI/UX Designer Intern"
                    {...register("judulLowongan")}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white"
                  />
                  {errors.judulLowongan ? (
                    <p className="text-xs text-rose-600">
                      {errors.judulLowongan.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="namaInstansi"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Nama instansi
                  </label>
                  <input
                    id="namaInstansi"
                    type="text"
                    placeholder="Nama perusahaan atau unit"
                    {...register("namaInstansi")}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white"
                  />
                  {errors.namaInstansi ? (
                    <p className="text-xs text-rose-600">
                      {errors.namaInstansi.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="posisiBidang"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Posisi / bidang
                  </label>
                  <input
                    id="posisiBidang"
                    type="text"
                    placeholder="Product Design"
                    {...register("posisiBidang")}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white"
                  />
                  {errors.posisiBidang ? (
                    <p className="text-xs text-rose-600">
                      {errors.posisiBidang.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="lokasiModeKerja"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Lokasi &amp; mode kerja
                  </label>
                  <input
                    id="lokasiModeKerja"
                    type="text"
                    placeholder="Bandung · Hybrid"
                    {...register("lokasiModeKerja")}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white"
                  />
                  {errors.lokasiModeKerja ? (
                    <p className="text-xs text-rose-600">
                      {errors.lokasiModeKerja.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="sumberLowongan"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Sumber lowongan
                  </label>
                  <select
                    id="sumberLowongan"
                    {...register("sumberLowongan")}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white"
                  >
                    <option value="MITRA_KAMPUS">Mitra Kampus</option>
                    <option value="BINAAN_DOSEN">Tawaran Dosen</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="kontakInstansi"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Kontak
                  </label>
                  <input
                    id="kontakInstansi"
                    type="text"
                    placeholder="talent@perusahaan.id"
                    {...register("kontakInstansi")}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white"
                  />
                  {errors.kontakInstansi ? (
                    <p className="text-xs text-rose-600">
                      {errors.kontakInstansi.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="deskripsi"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Deskripsi
                  </label>
                  <textarea
                    id="deskripsi"
                    rows={3}
                    placeholder="Jelaskan lingkup pekerjaan..."
                    {...register("deskripsi")}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white"
                  />
                  {errors.deskripsi ? (
                    <p className="text-xs text-rose-600">
                      {errors.deskripsi.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="persyaratan"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Persyaratan
                  </label>
                  <textarea
                    id="persyaratan"
                    rows={3}
                    placeholder="Tuliskan kemampuan yang dibutuhkan..."
                    {...register("persyaratan")}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white"
                  />
                  {errors.persyaratan ? (
                    <p className="text-xs text-rose-600">
                      {errors.persyaratan.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="dosenPjId"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Dosen penanggung jawab{" "}
                    {sumberLowongan === "BINAAN_DOSEN"
                      ? "(wajib untuk Tawaran Dosen)"
                      : "(opsional)"}
                  </label>
                  <select
                    id="dosenPjId"
                    {...register("dosenPjId")}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white"
                  >
                    <option value="">Pilih dosen</option>
                    {dosens.map((dosen) => (
                      <option key={dosen.id} value={dosen.id}>
                        {dosen.namaBergelar} ({dosen.nip})
                      </option>
                    ))}
                  </select>
                  {errors.dosenPjId ? (
                    <p className="text-xs text-rose-600">
                      {errors.dosenPjId.message}
                    </p>
                  ) : null}
                </div>

                {isEditing ? (
                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="statusLowongan"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Status publikasi
                    </label>
                    <select
                      id="statusLowongan"
                      {...register("statusLowongan")}
                      className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-900 outline-none transition focus:border-[#09198F] focus:bg-white"
                    >
                      <option value="AKTIF">Aktif (Tampil di Portal)</option>
                      <option value="DRAF">Draf</option>
                      <option value="TUTUP">Tutup</option>
                    </select>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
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
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#09198F] bg-white px-5 text-xs font-semibold text-[#09198F] transition hover:bg-[#EEF2FF] disabled:cursor-not-allowed disabled:opacity-60"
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
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#09198F] px-6 text-xs font-semibold text-white transition hover:bg-[#071474] disabled:cursor-not-allowed disabled:opacity-60"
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
  );
}
