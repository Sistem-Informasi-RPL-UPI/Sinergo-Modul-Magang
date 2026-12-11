"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { BackButton } from "@/components/uis/back-button";
import { CustomSelect } from "@/components/uis/custom-select";
import {
  FilePreviewModal,
  type FilePreviewData,
} from "@/components/uis/file-preview-modal";
import {
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import { useCurrentUserProfileQuery } from "@/features/auths/hooks/use-auth-profile";
import {
  useMasterDosensQuery,
  useMasterMatakuliahsQuery,
} from "@/features/masters/hooks/use-masters";
import { PendataanLockedSummary } from "@/features/pendataans/components/pendataan-locked-summary";
import { PendataanMkPickerModal } from "@/features/pendataans/components/pendataan-mk-picker-modal";
import { PendataanStepper } from "@/features/pendataans/components/pendataan-stepper";
import { PendataanSummarySticky } from "@/features/pendataans/components/pendataan-summary-sticky";
import {
  getProgramShortLabel,
  MODE_KEGIATAN_OPTIONS,
  PROGRAM_MBKM_OPTIONS,
} from "@/features/pendataans/components/program-mbkm-options";
import {
  useOwnPendataanQuery,
  useSavePendataanDraftMutation,
  useSubmitPendataanMutation,
} from "@/features/pendataans/hooks/use-pendataans";
import {
  pendataanWizardFormSchema,
  type PendataanWizardFormValues,
} from "@/features/pendataans/schemas/pendataan-wizard-form.schema";
import { useUploadFileMutation } from "@/features/uploads/hooks/use-upload-file";
import { getApiErrorMessage } from "@/libs/axios";
import {
  usePendataanWizardStore,
  type PendataanWizardStep,
} from "@/stores/use-pendataan-wizard-store";
import { cn } from "@/utils/cn";

const EMPTY_FORM_DEFAULTS: PendataanWizardFormValues = {
  namaInstansi: "",
  posisi: "",
  alamatInstansi: "",
  kontakInstansi: "",
  pembimbingLapangan: "",
  jenisProgram: "MSIB",
  dosenPembimbingNama: "",
  modeKegiatan: "HYBRID",
  tanggalMulai: "",
  tanggalSelesai: "",
  fileLoaAwalUrl: "",
  fileLoaAwalNama: "",
  matakuliahIds: [],
  pernyataanBenar: false,
};

const STEP_1_FIELDS: Array<keyof PendataanWizardFormValues> = [
  "namaInstansi",
  "posisi",
  "alamatInstansi",
  "kontakInstansi",
  "pembimbingLapangan",
];

const STEP_2_FIELDS: Array<keyof PendataanWizardFormValues> = [
  "jenisProgram",
  "fileLoaAwalUrl",
  "fileLoaAwalNama",
  "dosenPembimbingNama",
  "modeKegiatan",
  "tanggalMulai",
  "tanggalSelesai",
];

const STEP_3_FIELDS: Array<keyof PendataanWizardFormValues> = [
  "matakuliahIds",
];

function formatPeriodRange(start?: string, end?: string): string {
  if (!start || !end) {
    return "-";
  }
  const s = new Date(start);
  const e = new Date(end);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
    return `${start} – ${end}`;
  }
  const sameYear = s.getFullYear() === e.getFullYear();
  const startFmt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(s);
  const endFmt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(e);
  return `${startFmt} – ${endFmt}`;
}

export function MahasiswaPendataanView() {
  const { data: session } = useSession();
  const { data: profile } = useCurrentUserProfileQuery(true);

  const {
    data: ownData,
    isLoading: isPendataanLoading,
    isError: isPendataanError,
    error: pendataanError,
    refetch: refetchPendataan,
  } = useOwnPendataanQuery();

  const { data: dosensData } = useMasterDosensQuery();
  const { data: matakuliahsData } = useMasterMatakuliahsQuery({
    includeRubrik: "0",
  });

  const saveDraftMutation = useSavePendataanDraftMutation();
  const submitPendataanMutation = useSubmitPendataanMutation();
  const uploadMutation = useUploadFileMutation();

  const {
    currentStep,
    isMkPickerOpen,
    mkSearchQuery,
    setCurrentStep,
    goPrevStep,
    setMkPickerOpen,
    setMkSearchQuery,
  } = usePendataanWizardStore();

  const existingPendataan = ownData?.pendataan ?? null;

  const [maxReachableStep, setMaxReachableStep] =
    useState<PendataanWizardStep>(
      existingPendataan
        ? existingPendataan.konversiMks.length > 0
          ? 4
          : 3
        : 1,
    );
  const [formActionError, setFormActionError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<FilePreviewData | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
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

  const serverFormValues = useMemo<PendataanWizardFormValues>(
    () =>
      existingPendataan
        ? {
            namaInstansi: existingPendataan.namaInstansi,
            posisi: existingPendataan.posisi,
            alamatInstansi: existingPendataan.alamatInstansi,
            kontakInstansi: existingPendataan.kontakInstansi,
            pembimbingLapangan: existingPendataan.pembimbingLapangan ?? "",
            jenisProgram: existingPendataan.jenisProgram,
            dosenPembimbingNama:
              existingPendataan.dosenPembimbing.namaBergelar !== "-"
                ? existingPendataan.dosenPembimbing.namaBergelar
                : "",
            modeKegiatan: existingPendataan.modeKegiatan,
            tanggalMulai: existingPendataan.tanggalMulai,
            tanggalSelesai: existingPendataan.tanggalSelesai,
            fileLoaAwalUrl: existingPendataan.fileLoaAwalUrl,
            fileLoaAwalNama: existingPendataan.fileLoaAwalNama,
            matakuliahIds: existingPendataan.konversiMks.map(
              (km) => km.matakuliahId,
            ),
            pernyataanBenar: existingPendataan.pernyataanBenar,
          }
        : EMPTY_FORM_DEFAULTS,
    [existingPendataan],
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    trigger,
    formState: { errors },
  } = useForm<PendataanWizardFormValues>({
    resolver: zodResolver(pendataanWizardFormSchema),
    defaultValues: EMPTY_FORM_DEFAULTS,
    values: serverFormValues,
    resetOptions: {
      keepDirtyValues: true,
    },
    mode: "onTouched",
  });

  const watchedJenisProgram = useWatch({ control, name: "jenisProgram" });
  const watchedLoaUrl = useWatch({ control, name: "fileLoaAwalUrl" });
  const watchedLoaNama = useWatch({ control, name: "fileLoaAwalNama" });
  const rawWatchedMkIds = useWatch({ control, name: "matakuliahIds" });
  const watchedMkIds = useMemo(
    () => rawWatchedMkIds ?? [],
    [rawWatchedMkIds],
  );
  const watchedPernyataan = useWatch({ control, name: "pernyataanBenar" });
  const watchedValues = useWatch({ control });

  const allCourses = useMemo(
    () => matakuliahsData?.items ?? [],
    [matakuliahsData],
  );
  const allDosens = useMemo(() => dosensData?.items ?? [], [dosensData]);

  const selectedCourses = useMemo(
    () => allCourses.filter((mk) => watchedMkIds.includes(mk.id)),
    [allCourses, watchedMkIds],
  );

  const totalSks = useMemo(
    () => selectedCourses.reduce((sum, mk) => sum + mk.sks, 0),
    [selectedCourses],
  );

  const studentName =
    profile?.user.nama ?? session?.user?.name ?? "Mahasiswa RPL";
  const studentNim =
    profile?.mahasiswa?.nim ?? session?.user?.nipNim ?? "-";

  const isLocked = Boolean(
    existingPendataan && !existingPendataan.isEditable,
  );
  const effectiveMaxReachableStep: PendataanWizardStep = existingPendataan
    ? existingPendataan.konversiMks.length > 0
      ? 4
      : 3
    : maxReachableStep;

  const persistDraftToServer = async (
    values: PendataanWizardFormValues,
  ): Promise<boolean> => {
    if (!values.dosenPembimbingNama?.trim() || !values.fileLoaAwalUrl) {
      return true;
    }

    try {
      await saveDraftMutation.mutateAsync({
        semesterId: ownData?.semester?.id,
        namaInstansi: values.namaInstansi,
        posisi: values.posisi,
        alamatInstansi: values.alamatInstansi,
        kontakInstansi: values.kontakInstansi,
        pembimbingLapangan: values.pembimbingLapangan,
        jenisProgram: values.jenisProgram,
        dosenPembimbingNama: values.dosenPembimbingNama,
        modeKegiatan: values.modeKegiatan,
        tanggalMulai: values.tanggalMulai,
        tanggalSelesai: values.tanggalSelesai,
        fileLoaAwalUrl: values.fileLoaAwalUrl,
        fileLoaAwalNama: values.fileLoaAwalNama,
        matakuliahIds: values.matakuliahIds,
        pernyataanBenar: values.pernyataanBenar,
      });
      return true;
    } catch (err: unknown) {
      setFormActionError(
        getApiErrorMessage(err, "Gagal menyimpan draf pendataan magang."),
      );
      return false;
    }
  };

  const handleNextFromStep1 = async () => {
    setFormActionError(null);
    const valid = await trigger(STEP_1_FIELDS);
    if (!valid) {
      return;
    }
    setMaxReachableStep((prev) => (prev < 2 ? 2 : prev));
    setCurrentStep(2);
  };

  const handleNextFromStep2 = async () => {
    setFormActionError(null);
    const valid = await trigger(STEP_2_FIELDS);
    if (!valid) {
      return;
    }
    const saved = await persistDraftToServer(getValues());
    if (!saved) {
      return;
    }
    setMaxReachableStep((prev) => (prev < 3 ? 3 : prev));
    setCurrentStep(3);
    showToast("Draf informasi program dan LOA tersimpan.");
  };

  const handleNextFromStep3 = async () => {
    setFormActionError(null);
    const valid = await trigger(STEP_3_FIELDS);
    if (!valid) {
      return;
    }
    const saved = await persistDraftToServer(getValues());
    if (!saved) {
      return;
    }
    setMaxReachableStep(4);
    setCurrentStep(4);
    showToast("Draf pemetaan mata kuliah konversi tersimpan.");
  };

  const handleLoaFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setFormActionError(null);
    try {
      const uploaded = await uploadMutation.mutateAsync({
        file,
        category: "loa-awal",
      });
      setValue("fileLoaAwalUrl", uploaded.fileUrl, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("fileLoaAwalNama", uploaded.originalName, {
        shouldValidate: true,
        shouldDirty: true,
      });
      showToast(`Berkas ${uploaded.originalName} berhasil diunggah.`);
    } catch (err: unknown) {
      setFormActionError(
        getApiErrorMessage(
          err,
          "Gagal mengunggah LOA. Pastikan format PDF/JPG/PNG maksimal 4 MB.",
        ),
      );
    }
  };

  const handleToggleCourse = (courseId: string) => {
    const current = getValues("matakuliahIds");
    const next = current.includes(courseId)
      ? current.filter((id) => id !== courseId)
      : [...current, courseId];
    setValue("matakuliahIds", next, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const onValidSubmit = async (values: PendataanWizardFormValues) => {
    setFormActionError(null);
    if (!values.pernyataanBenar) {
      setFormActionError(
        "Anda wajib mencentang pernyataan keabsahan data sebelum mengirim pendataan.",
      );
      return;
    }

    try {
      await submitPendataanMutation.mutateAsync({
        semesterId: ownData?.semester?.id,
        namaInstansi: values.namaInstansi,
        posisi: values.posisi,
        alamatInstansi: values.alamatInstansi,
        kontakInstansi: values.kontakInstansi,
        pembimbingLapangan: values.pembimbingLapangan,
        jenisProgram: values.jenisProgram,
        dosenPembimbingNama: values.dosenPembimbingNama,
        modeKegiatan: values.modeKegiatan,
        tanggalMulai: values.tanggalMulai,
        tanggalSelesai: values.tanggalSelesai,
        fileLoaAwalUrl: values.fileLoaAwalUrl,
        fileLoaAwalNama: values.fileLoaAwalNama,
        matakuliahIds: values.matakuliahIds,
        pernyataanBenar: true,
      });
      showToast("Pendataan magang berhasil dikirim untuk diverifikasi Admin Prodi.");
    } catch (err: unknown) {
      setFormActionError(
        getApiErrorMessage(err, "Gagal mengirimkan pendataan magang."),
      );
    }
  };

  const selectedDosenName = watchedValues.dosenPembimbingNama?.trim() || "-";

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-heading text-[22px] font-medium tracking-tight text-slate-900 sm:text-[26px] md:text-[28px] dark:text-white">
          Pendataan Magang
        </h1>
        <p className="mt-0.5 text-[13.5px] text-slate-500 dark:text-slate-400">
          Lengkapi informasi program dan pemetaan mata kuliahmu.
        </p>
      </div>

      {isPendataanLoading ? (
        <LoadingStateCard title="Memuat data pendataan magang" rows={4} />
      ) : isPendataanError ? (
        <ErrorStateCard
          title="Gagal memuat data pendataan"
          message={getApiErrorMessage(
            pendataanError,
            "Terjadi kendala saat mengambil status pendataan magang Anda.",
          )}
          onRetry={() => void refetchPendataan()}
        />
      ) : !ownData?.semester ? (
        <ErrorStateCard
          title="Periode semester aktif belum tersedia"
          message="Admin atau Kaprodi belum mengaktifkan periode semester berjalan pada sistem."
        />
      ) : isLocked && existingPendataan ? (
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_270px] xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0 space-y-6">
            <PendataanLockedSummary pendataan={existingPendataan} />
          </div>
          <div className="min-w-0 lg:h-full">
            <PendataanSummarySticky
              studentName={studentName}
              studentNim={studentNim}
              semesterName={ownData.semester.namaSemester}
              totalCourses={existingPendataan.totalMkKonversi}
              totalSks={existingPendataan.totalSksKonversi}
              statusPendataan={existingPendataan.statusPendataan}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_270px] xl:grid-cols-[minmax(0,1fr)_280px]">
          {existingPendataan?.statusPendataan === "PERLU_REVISI" &&
          existingPendataan.catatanRevisi ? (
            <div
              role="alert"
              className="col-span-full rounded-[18px] border border-[#FECACA] bg-[#FEF2F2] px-5 py-4 dark:border-rose-900/60 dark:bg-rose-950/40"
            >
              <p className="text-[13.5px] font-bold text-[#991B1B] dark:text-rose-200">
                Catatan Revisi dari{" "}
                {existingPendataan.verifiedBy?.role === "KAPRODI"
                  ? "Kaprodi"
                  : "Admin Prodi"}
                {existingPendataan.verifiedBy?.nama
                  ? ` (${existingPendataan.verifiedBy.nama})`
                  : ""}
              </p>
              <p className="mt-1 text-[13px] text-[#7F1D1D] dark:text-rose-300">
                {existingPendataan.catatanRevisi}
              </p>
            </div>
          ) : null}

          <div className="col-span-full">
            <PendataanStepper
              currentStep={currentStep}
              maxReachableStep={effectiveMaxReachableStep}
              onSelectStep={setCurrentStep}
            />
          </div>

          <div className="min-w-0 space-y-6 lg:h-full">
            <form
              onSubmit={(event) => {
                void handleSubmit(onValidSubmit)(event);
              }}
              noValidate
              className="rounded-[20px] border border-[#E1E5F2]/85 bg-white p-[22px] shadow-[0px_10px_18px_rgba(32,45,104,0.07)] sm:p-6 lg:flex lg:h-full lg:flex-col dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
            >
              {formActionError ? (
                <div
                  role="alert"
                  className="mb-5 rounded-[14px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] font-medium text-[#991B1B] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
                >
                  {formActionError}
                </div>
              ) : null}

              {/* STEP 1: DATA INSTANSI */}
              {currentStep === 1 ? (
                <div className="space-y-5 lg:flex lg:flex-1 lg:flex-col">
                  <div className="flex items-center gap-3.5">
                    <div
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#EDEDFF] dark:bg-blue-950/60"
                    >
                      <Image
                        src="/assets/icons/pendataan/informasi-tempat.svg"
                        alt=""
                        width={20}
                        height={20}
                        className="h-5 w-5 shrink-0 dark:brightness-0 dark:invert"
                      />
                    </div>
                    <div>
                      <h2 className="font-heading text-[18px] font-medium text-brand-ink dark:text-slate-100">
                        Informasi Tempat Magang
                      </h2>
                      <p className="text-[12.5px] text-brand-muted dark:text-slate-400">
                        Masukkan data sesuai Letter of Acceptance.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor="namaInstansi"
                        className="mb-1.5 block text-[12.5px] font-bold text-[#4E5A73] dark:text-slate-300"
                      >
                        Nama instansi
                      </label>
                      <input
                        id="namaInstansi"
                        type="text"
                        placeholder="Contoh: PT Telkom Indonesia"
                        {...register("namaInstansi")}
                        className="w-full rounded-[12px] border border-[#E7EBF6] bg-[#FBFCFF] px-4 py-3 text-[13.5px] font-semibold text-[#14213D] outline-none transition-colors placeholder:font-normal placeholder:text-slate-400 focus:border-[#0300B7] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-500 dark:focus:bg-slate-800"
                      />
                      {errors.namaInstansi ? (
                        <p className="mt-1 text-[12px] font-medium text-[#B91C1C] dark:text-rose-400">
                          {errors.namaInstansi.message}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="posisi"
                        className="mb-1.5 block text-[12.5px] font-bold text-[#4E5A73] dark:text-slate-300"
                      >
                        Posisi
                      </label>
                      <input
                        id="posisi"
                        type="text"
                        placeholder="Contoh: UI/UX Designer Intern"
                        {...register("posisi")}
                        className="w-full rounded-[12px] border border-[#E7EBF6] bg-[#FBFCFF] px-4 py-3 text-[13.5px] font-semibold text-[#14213D] outline-none transition-colors placeholder:font-normal placeholder:text-slate-400 focus:border-[#0300B7] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-500 dark:focus:bg-slate-800"
                      />
                      {errors.posisi ? (
                        <p className="mt-1 text-[12px] font-medium text-[#B91C1C] dark:text-rose-400">
                          {errors.posisi.message}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="alamatInstansi"
                        className="mb-1.5 block text-[12.5px] font-bold text-[#4E5A73] dark:text-slate-300"
                      >
                        Alamat instansi
                      </label>
                      <textarea
                        id="alamatInstansi"
                        rows={3}
                        placeholder="Jl. Japati No. 1, Bandung, Jawa Barat"
                        {...register("alamatInstansi")}
                        className="w-full resize-none rounded-[12px] border border-[#E7EBF6] bg-[#FBFCFF] px-4 py-3 text-[13.5px] font-semibold text-[#14213D] outline-none transition-colors placeholder:font-normal placeholder:text-slate-400 focus:border-[#0300B7] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-500 dark:focus:bg-slate-800"
                      />
                      {errors.alamatInstansi ? (
                        <p className="mt-1 text-[12px] font-medium text-[#B91C1C] dark:text-rose-400">
                          {errors.alamatInstansi.message}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="kontakInstansi"
                        className="mb-1.5 block text-[12.5px] font-bold text-[#4E5A73] dark:text-slate-300"
                      >
                        Kontak instansi
                      </label>
                      <input
                        id="kontakInstansi"
                        type="text"
                        placeholder="talent@perusahaan.co.id atau nomor HRD"
                        {...register("kontakInstansi")}
                        className="w-full rounded-[12px] border border-[#E7EBF6] bg-[#FBFCFF] px-4 py-3 text-[13.5px] font-semibold text-[#14213D] outline-none transition-colors placeholder:font-normal placeholder:text-slate-400 focus:border-[#0300B7] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-500 dark:focus:bg-slate-800"
                      />
                      {errors.kontakInstansi ? (
                        <p className="mt-1 text-[12px] font-medium text-[#B91C1C] dark:text-rose-400">
                          {errors.kontakInstansi.message}
                        </p>
                      ) : null}
                    </div>

                    <div className="md:col-span-2">
                      <label
                        htmlFor="pembimbingLapangan"
                        className="mb-1.5 block text-[12.5px] font-bold text-[#4E5A73] dark:text-slate-300"
                      >
                        Pembimbing lapangan / mentor instansi (opsional)
                      </label>
                      <input
                        id="pembimbingLapangan"
                        type="text"
                        placeholder="Contoh: Bapak Arif Budiman, S.T."
                        {...register("pembimbingLapangan")}
                        className="w-full rounded-[12px] border border-[#E7EBF6] bg-[#FBFCFF] px-4 py-3 text-[13.5px] font-semibold text-[#14213D] outline-none transition-colors placeholder:font-normal placeholder:text-slate-400 focus:border-[#0300B7] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-500 dark:focus:bg-slate-800"
                      />
                      {errors.pembimbingLapangan ? (
                        <p className="mt-1 text-[12px] font-medium text-[#B91C1C] dark:text-rose-400">
                          {errors.pembimbingLapangan.message}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-5 flex justify-end border-t border-[#E7EBF6] pt-4 lg:mt-auto dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => void handleNextFromStep1()}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0300B7] px-5 py-2.5 text-[13px] font-bold text-white shadow-[0_8px_18px_rgba(3,0,183,0.22)] transition-colors hover:bg-[#02009A] dark:bg-blue-600 dark:shadow-none dark:hover:bg-blue-500"
                    >
                      <span>Simpan &amp; lanjutkan</span>
                      <Image
  src="/assets/icons/pendataan/chevron-right.svg"
  alt=""
  width={16}
  height={16}
  className="h-4 w-4 shrink-0"
/>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* STEP 2: PROGRAM & PERIODE */}
              {currentStep === 2 ? (
                <div className="space-y-6 lg:flex lg:flex-1 lg:flex-col">
                  <div className="flex items-center gap-3.5">
                    <div
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#EDEDFF] dark:bg-blue-950/60"
                    >
                      <Image
                        src="/assets/icons/pendataan/program-periode.svg"
                        alt=""
                        width={20}
                        height={20}
                        className="h-5 w-5 shrink-0 dark:brightness-0 dark:invert"
                      />
                    </div>
                    <div>
                      <h2 className="font-heading text-[18px] font-medium text-brand-ink dark:text-slate-100">
                        Program &amp; Periode Magang
                      </h2>
                      <p className="text-[12.5px] text-brand-muted dark:text-slate-400">
                        Tentukan skema program, pembimbing, dan durasi
                        kegiatan.
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="mb-2.5 text-[12.5px] font-bold text-brand-ink dark:text-slate-200">
                      Pilih Program
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {PROGRAM_MBKM_OPTIONS.map((option) => {
                        const isSelected = watchedJenisProgram === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() =>
                              setValue("jenisProgram", option.value, {
                                shouldValidate: true,
                                shouldDirty: true,
                              })
                            }
                            aria-pressed={isSelected}
                            className={cn(
                              "flex items-start gap-3 rounded-[16px] border p-4 text-left transition-all",
                              isSelected
                                ? "border-brand-royal bg-brand-soft/60 ring-1 ring-brand-royal dark:border-blue-500 dark:bg-blue-950/50 dark:ring-blue-500"
                                : "border-brand-border bg-white hover:border-brand-royal/50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-blue-500/50",
                            )}
                          >
                            <span
                              className={cn(
                                "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold",
                                isSelected
                                  ? "bg-brand-royal text-white dark:bg-blue-600"
                                  : "bg-brand-soft text-brand-royal dark:bg-blue-950/60 dark:text-blue-400",
                              )}
                            >
                              {option.code}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-[13px] font-bold text-brand-ink dark:text-slate-100">
                                {option.title}
                              </p>
                              <p className="mt-1 line-clamp-3 text-[11.5px] leading-relaxed text-brand-muted dark:text-slate-400">
                                {option.description}
                              </p>
                            </div>
                            <span
                              aria-hidden="true"
                              className={cn(
                                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                                isSelected
                                  ? "border-brand-royal bg-brand-royal text-white dark:border-blue-500 dark:bg-blue-600"
                                  : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800",
                              )}
                            >
                              {isSelected ? (
                                <svg
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth={3}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  className="h-3 w-3"
                                >
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                              ) : null}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Upload LOA */}
                  <div className="rounded-[15px] border border-[#E7EBF6] bg-white p-4 sm:p-5 dark:border-slate-700 dark:bg-slate-800/50">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          aria-hidden="true"
                          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[11px] bg-[#EDEDFF] dark:bg-blue-950/60"
                        >
                          <Image
                            src="/assets/icons/pendataan/loa-doc.svg"
                            alt=""
                            width={18}
                            height={18}
                            className="h-[18px] w-[18px] shrink-0 dark:brightness-0 dark:invert"
                          />
                        </div>
                        <div>
                          <p className="text-[13.5px] font-bold text-[#14213D] dark:text-slate-100">
                            Letter of Acceptance
                          </p>
                          <p className="text-[11.5px] text-[#71809B] dark:text-slate-400">
                            Bukti resmi bahwa kamu telah diterima pada program.
                          </p>
                        </div>
                      </div>
                      <StatusBadge
                        tone={watchedLoaUrl ? "success" : "warning"}
                        className={
                          watchedLoaUrl
                            ? undefined
                            : "bg-[#FFCE55] text-[#775400] dark:bg-[#FFCE55] dark:text-[#5E4200]"
                        }
                      >
                        {watchedLoaUrl ? "Terunggah" : "Wajib diunggah"}
                      </StatusBadge>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleLoaFileChange}
                      className="sr-only"
                    />

                    <div className="flex flex-col items-start justify-between gap-3 rounded-[13px] border border-dashed border-[#B7C1DA] bg-[#FBFCFF] px-3.5 py-3 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-800/80">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          aria-hidden="true"
                          className="flex h-[39px] w-[39px] shrink-0 items-center justify-center rounded-[12px] bg-[#E9EAFF] dark:bg-blue-950/60"
                        >
                          <Image
                            src="/assets/icons/pendataan/loa-upload.svg"
                            alt=""
                            width={22}
                            height={22}
                            className="h-[22px] w-[22px] shrink-0 dark:brightness-0 dark:invert"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-bold text-[#14213D] dark:text-slate-100">
                            {watchedLoaNama
                              ? watchedLoaNama
                              : "Klik atau letakkan Letter of Acceptance di sini"}
                          </p>
                          <p className="text-[11.5px] text-[#71809B] dark:text-slate-400">
                            {watchedLoaUrl
                              ? "Berkas LOA siap digunakan untuk verifikasi dan pratinjau."
                              : "PDF, JPG, atau PNG · Maksimal 4 MB"}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {watchedLoaUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewFile({
                                url: watchedLoaUrl,
                                title: "Letter of Acceptance (LOA)",
                                fileName: watchedLoaNama || "LOA",
                              })
                            }
                            className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-[#E7EBF6] bg-white px-4 py-2 text-[12.5px] font-bold text-[#14213D] hover:border-[#0300B7] hover:text-[#0300B7] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-400"
                          >
                            Lihat
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={uploadMutation.isPending}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#E9EAFF] px-4 py-2 text-[12.5px] font-bold text-[#0300B7] transition-colors hover:bg-[#0300B7] hover:text-white disabled:opacity-60 dark:bg-blue-950/60 dark:text-blue-400 dark:hover:bg-blue-600 dark:hover:text-white"
                        >
                          {uploadMutation.isPending
                            ? "Mengunggah..."
                            : watchedLoaUrl
                              ? "Ganti berkas"
                              : "Pilih berkas"}
                        </button>
                      </div>
                    </div>
                    {errors.fileLoaAwalUrl ? (
                      <p className="mt-1.5 text-[12px] font-medium text-[#B91C1C] dark:text-rose-400">
                        {errors.fileLoaAwalUrl.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor="dosenPembimbingNama"
                        className="mb-1.5 block text-[12.5px] font-bold text-[#4E5A73] dark:text-slate-300"
                      >
                        Dosen pembimbing (Dosen Wali)
                      </label>
                      <input
                        id="dosenPembimbingNama"
                        type="text"
                        placeholder="Contoh: Dr. Budi Santoso, M.T."
                        {...register("dosenPembimbingNama")}
                        className="w-full rounded-[12px] border border-[#E7EBF6] bg-[#FBFCFF] px-4 py-3 text-[13.5px] font-semibold text-[#14213D] outline-none transition placeholder:font-normal placeholder:text-[#9AA5BB] focus:border-[#0300B7] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400"
                      />
                      <p className="mt-1 text-[11px] text-[#71809B] dark:text-slate-400">
                        Isi nama lengkap beserta gelar Dosen Wali Anda (otomatis sebagai Dosen Pembimbing).
                      </p>
                      {errors.dosenPembimbingNama ? (
                        <p className="mt-1 text-[12px] font-medium text-[#B91C1C] dark:text-rose-400">
                          {errors.dosenPembimbingNama.message}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="modeKegiatan"
                        className="mb-1.5 block text-[12.5px] font-bold text-[#4E5A73] dark:text-slate-300"
                      >
                        Mode kegiatan
                      </label>
                      <CustomSelect
                        id="modeKegiatan"
                        ariaLabel="Mode kegiatan"
                        value={watchedValues.modeKegiatan ?? "HYBRID"}
                        onChange={(nextVal) =>
                          setValue(
                            "modeKegiatan",
                            nextVal as PendataanWizardFormValues["modeKegiatan"],
                            { shouldValidate: true, shouldDirty: true },
                          )
                        }
                        triggerClassName="rounded-[12px] border-[#E7EBF6] bg-[#FBFCFF] py-3 pl-4 pr-3.5 text-[13.5px] font-semibold text-[#14213D] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        options={MODE_KEGIATAN_OPTIONS}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="tanggalMulai"
                        className="mb-1.5 block text-[12.5px] font-bold text-[#4E5A73] dark:text-slate-300"
                      >
                        Tanggal mulai
                      </label>
                      <input
                        id="tanggalMulai"
                        type="date"
                        {...register("tanggalMulai")}
                        className="w-full rounded-[12px] border border-[#E7EBF6] bg-[#FBFCFF] px-4 py-3 text-[13.5px] font-semibold text-[#14213D] outline-none transition-colors focus:border-[#0300B7] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:bg-slate-800"
                      />
                      {errors.tanggalMulai ? (
                        <p className="mt-1 text-[12px] font-medium text-[#B91C1C] dark:text-rose-400">
                          {errors.tanggalMulai.message}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="tanggalSelesai"
                        className="mb-1.5 block text-[12.5px] font-bold text-[#4E5A73] dark:text-slate-300"
                      >
                        Tanggal selesai
                      </label>
                      <input
                        id="tanggalSelesai"
                        type="date"
                        {...register("tanggalSelesai")}
                        className="w-full rounded-[12px] border border-[#E7EBF6] bg-[#FBFCFF] px-4 py-3 text-[13.5px] font-semibold text-[#14213D] outline-none transition-colors focus:border-[#0300B7] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:bg-slate-800"
                      />
                      {errors.tanggalSelesai ? (
                        <p className="mt-1 text-[12px] font-medium text-[#B91C1C] dark:text-rose-400">
                          {errors.tanggalSelesai.message}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-[#E7EBF6] pt-4 sm:justify-end lg:mt-auto dark:border-slate-800">
                    <BackButton onClick={goPrevStep} label="Kembali" />
                    <button
                      type="button"
                      disabled={saveDraftMutation.isPending}
                      onClick={() => void handleNextFromStep2()}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0300B7] px-5 py-2.5 text-[13px] font-bold text-white shadow-[0_8px_18px_rgba(3,0,183,0.22)] transition-colors hover:bg-[#02009A] disabled:opacity-60 dark:bg-blue-600 dark:shadow-none dark:hover:bg-blue-500"
                    >
                      <span>
                        {saveDraftMutation.isPending
                          ? "Menyimpan..."
                          : "Simpan & lanjutkan"}
                      </span>
                      <Image
  src="/assets/icons/pendataan/chevron-right.svg"
  alt=""
  width={16}
  height={16}
  className="h-4 w-4 shrink-0"
/>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* STEP 3: KONVERSI MATA KULIAH */}
              {currentStep === 3 ? (
                <div className="space-y-5 lg:flex lg:flex-1 lg:flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#EDEDFF] dark:bg-blue-950/60"
                      >
                        <Image
                          src="/assets/icons/pendataan/pemetaan-mk.svg"
                          alt=""
                          width={20}
                          height={20}
                          className="h-5 w-5 shrink-0 dark:brightness-0 dark:invert"
                        />
                      </div>
                      <div>
                        <h2 className="font-heading text-[18px] font-medium text-brand-ink dark:text-slate-100">
                          Pemetaan Konversi Mata Kuliah
                        </h2>
                        <p className="text-[12.5px] text-brand-muted dark:text-slate-400">
                          Pilih mata kuliah yang relevan dengan aktivitas
                          magang.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setMkPickerOpen(true)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-brand-border bg-white px-4 py-2 text-[13px] font-bold text-brand-ink transition-colors hover:border-brand-royal hover:text-brand-royal dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-400"
                    >
                      <span>+</span>
                      <span>Tambah MK</span>
                    </button>
                  </div>

                  <div className="overflow-hidden rounded-[16px] border border-brand-border/80 dark:border-slate-800">
                    <div className="grid grid-cols-[minmax(0,1fr)_64px_44px] items-center gap-2 bg-brand-soft px-4 py-2.5 text-[11.5px] font-bold text-brand-muted sm:grid-cols-[minmax(0,1fr)_80px_48px] dark:bg-slate-800 dark:text-slate-400">
                      <span>Mata kuliah</span>
                      <span>SKS</span>
                      <span className="sr-only">Hapus</span>
                    </div>

                    {selectedCourses.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <p className="text-[13.5px] font-semibold text-brand-ink dark:text-slate-100">
                          Belum ada mata kuliah konversi yang dipilih
                        </p>
                        <p className="mt-1 text-[12.5px] text-brand-muted dark:text-slate-400">
                          Tekan tombol + Tambah MK di kanan atas untuk memilih
                          minimal 1 mata kuliah.
                        </p>
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {selectedCourses.map((mk) => (
                          <li
                            key={mk.id}
                            className="grid grid-cols-[minmax(0,1fr)_64px_44px] items-center gap-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_80px_48px]"
                          >
                            <div className="min-w-0 lg:h-full">
                              <p className="font-heading text-[13.5px] font-extrabold text-brand-ink dark:text-slate-100">
                                {mk.kodeMk}
                              </p>
                              <p className="line-clamp-2 text-[12px] leading-snug text-brand-muted sm:truncate dark:text-slate-400">
                                {mk.namaMk} · {mk.dosenPengampu.namaBergelar}
                              </p>
                            </div>
                            <span className="whitespace-nowrap text-[12.5px] font-bold text-brand-ink sm:text-[13px] dark:text-slate-100">
                              {mk.sks} SKS
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggleCourse(mk.id)}
                              aria-label={`Hapus ${mk.kodeMk} ${mk.namaMk}`}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E7EBF6] bg-white transition-colors hover:border-rose-300 hover:bg-rose-50 sm:h-9 sm:w-9 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-rose-500/60 dark:hover:bg-rose-950/50"
                            >
                              <Image
                                src="/assets/icons/pendataan/trash.svg"
                                alt=""
                                width={15}
                                height={15}
                                className="h-[15px] w-[15px] shrink-0"
                              />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {errors.matakuliahIds ? (
                    <p className="text-[12px] font-medium text-[#B91C1C] dark:text-rose-400">
                      {errors.matakuliahIds.message}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] bg-brand-soft px-5 py-3.5 sm:justify-end sm:gap-8 dark:bg-slate-800/80">
                    <div>
                      <span className="block text-[11px] font-medium text-brand-muted dark:text-slate-400">
                        Total mata kuliah
                      </span>
                      <strong className="font-heading text-[14px] font-extrabold text-brand-ink dark:text-slate-100">
                        {selectedCourses.length} mata kuliah
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[11px] font-medium text-brand-muted dark:text-slate-400">
                        Total konversi
                      </span>
                      <strong className="font-heading text-[14px] font-extrabold text-brand-ink dark:text-slate-100">
                        {totalSks} SKS
                      </strong>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-[#E7EBF6] pt-4 sm:justify-end lg:mt-auto dark:border-slate-800">
                    <BackButton onClick={goPrevStep} label="Kembali" />
                    <button
                      type="button"
                      disabled={saveDraftMutation.isPending}
                      onClick={() => void handleNextFromStep3()}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0300B7] px-5 py-2.5 text-[13px] font-bold text-white shadow-[0_8px_18px_rgba(3,0,183,0.22)] transition-colors hover:bg-[#02009A] disabled:opacity-60 dark:bg-blue-600 dark:shadow-none dark:hover:bg-blue-500"
                    >
                      <span>
                        {saveDraftMutation.isPending
                          ? "Menyimpan..."
                          : "Simpan & lanjutkan"}
                      </span>
                      <Image
  src="/assets/icons/pendataan/chevron-right.svg"
  alt=""
  width={16}
  height={16}
  className="h-4 w-4 shrink-0"
/>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* STEP 4: KONFIRMASI PENDATAAN */}
              {currentStep === 4 ? (
                <div className="space-y-5 lg:flex lg:flex-1 lg:flex-col">
                  <div className="flex items-center gap-3.5">
                    <div
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#EDEDFF] dark:bg-blue-950/60"
                    >
                      <Image
                        src="/assets/icons/pendataan/konfirmasi-pendataan.svg"
                        alt=""
                        width={20}
                        height={20}
                        className="h-5 w-5 shrink-0 dark:brightness-0 dark:invert"
                      />
                    </div>
                    <div>
                      <h2 className="font-heading text-[18px] font-medium text-brand-ink dark:text-slate-100">
                        Konfirmasi Pendataan
                      </h2>
                      <p className="text-[12.5px] text-brand-muted dark:text-slate-400">
                        Periksa kembali informasi sebelum dikirim untuk
                        verifikasi.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-[16px] border border-transparent bg-[#ECFDF5] px-4 py-3.5 dark:border-emerald-800/60 dark:bg-emerald-950/40">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#047857] text-white"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                    <div>
                      <p className="text-[13.5px] font-bold text-[#065F46] dark:text-emerald-200">
                        Seluruh data wajib sudah terisi
                      </p>
                      <p className="text-[12px] text-[#047857] dark:text-emerald-300">
                        Setelah dikirim, perubahan memerlukan persetujuan Admin
                        Prodi.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-[16px] border border-[#E7EBF6] bg-white p-5 transition-colors hover:border-[#0300B7]/25 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-blue-500/35">
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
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
                        <button
                          type="button"
                          onClick={() => setCurrentStep(1)}
                          className="inline-flex min-h-[40px] items-center rounded-md px-3 py-1 text-[12px] font-bold text-[#0300B7] transition-colors hover:bg-[#F2F5FF] sm:min-h-[34px] sm:px-2 dark:text-blue-400 dark:hover:bg-blue-950/50"
                        >
                          Ubah
                        </button>
                      </div>
                      <dl className="space-y-2.5 text-[13px]">
                        <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[96px_1fr] sm:items-baseline sm:gap-3">
                          <dt className="text-[#71809B] dark:text-slate-400">
                            Instansi
                          </dt>
                          <dd className="min-w-0 break-words font-semibold text-[#14213D] dark:text-slate-100">
                            {watchedValues.namaInstansi || "-"}
                          </dd>
                        </div>
                        <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[96px_1fr] sm:items-baseline sm:gap-3">
                          <dt className="text-[#71809B] dark:text-slate-400">
                            Posisi
                          </dt>
                          <dd className="min-w-0 break-words font-semibold text-[#14213D] dark:text-slate-100">
                            {watchedValues.posisi || "-"}
                          </dd>
                        </div>
                        {watchedValues.kontakInstansi ? (
                          <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[96px_1fr] sm:items-baseline sm:gap-3">
                            <dt className="text-[#71809B] dark:text-slate-400">
                              Kontak
                            </dt>
                            <dd className="min-w-0 break-all font-semibold text-[#14213D] dark:text-slate-100">
                              {watchedValues.kontakInstansi}
                            </dd>
                          </div>
                        ) : null}
                        <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[96px_1fr] sm:items-baseline sm:gap-3">
                          <dt className="text-[#71809B] dark:text-slate-400">
                            Lokasi
                          </dt>
                          <dd className="min-w-0 break-words font-semibold text-[#14213D] dark:text-slate-100">
                            {watchedValues.alamatInstansi || "-"}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="rounded-[16px] border border-[#E7EBF6] bg-white p-5 transition-colors hover:border-[#0300B7]/25 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-blue-500/35">
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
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
                        <button
                          type="button"
                          onClick={() => setCurrentStep(2)}
                          className="inline-flex min-h-[40px] items-center rounded-md px-3 py-1 text-[12px] font-bold text-[#0300B7] transition-colors hover:bg-[#F2F5FF] sm:min-h-[34px] sm:px-2 dark:text-blue-400 dark:hover:bg-blue-950/50"
                        >
                          Ubah
                        </button>
                      </div>
                      <dl className="space-y-2.5 text-[13px]">
                        <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[100px_1fr] sm:items-baseline sm:gap-3">
                          <dt className="text-[#71809B] dark:text-slate-400">
                            Program
                          </dt>
                          <dd className="min-w-0 break-words font-semibold text-[#14213D] dark:text-slate-100">
                            {watchedValues.jenisProgram
                              ? getProgramShortLabel(watchedValues.jenisProgram)
                              : "-"}
                          </dd>
                        </div>
                        <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[100px_1fr] sm:items-baseline sm:gap-3">
                          <dt className="text-[#71809B] dark:text-slate-400">
                            Periode
                          </dt>
                          <dd className="min-w-0 break-words font-semibold text-[#14213D] dark:text-slate-100">
                            {formatPeriodRange(
                              watchedValues.tanggalMulai,
                              watchedValues.tanggalSelesai,
                            )}
                          </dd>
                        </div>
                        <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[100px_1fr] sm:items-baseline sm:gap-3">
                          <dt className="text-[#71809B] dark:text-slate-400">
                            Pembimbing
                          </dt>
                          <dd className="min-w-0 break-words font-semibold text-[#14213D] dark:text-slate-100">
                            {selectedDosenName}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-[#E7EBF6] bg-white p-5 transition-colors hover:border-[#0300B7]/25 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-blue-500/35">
                    <div className="mb-4 flex items-center justify-between gap-2">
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
                      <button
                        type="button"
                        onClick={() => setCurrentStep(3)}
                        className="inline-flex min-h-[40px] items-center rounded-md px-3 py-1 text-[12px] font-bold text-[#0300B7] transition-colors hover:bg-[#F2F5FF] sm:min-h-[34px] sm:px-2 dark:text-blue-400 dark:hover:bg-blue-950/50"
                      >
                        Ubah
                      </button>
                    </div>
                    <ul className="space-y-2.5">
                      {selectedCourses.map((mk) => (
                        <li
                          key={mk.id}
                          className="flex flex-col gap-1 rounded-[10px] bg-[#F2F5FF] px-4 py-3 text-[13px] transition-colors hover:bg-[#E8EEFF] sm:flex-row sm:items-center sm:justify-between sm:gap-4 dark:bg-slate-800 dark:hover:bg-slate-800/80"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2 sm:inline">
                              <strong className="font-bold text-[#14213D] sm:mr-2.5 dark:text-slate-100">
                                {mk.kodeMk}
                              </strong>
                              <span className="shrink-0 text-xs font-bold text-[#0300B7] sm:hidden dark:text-blue-400">
                                {mk.sks} SKS
                              </span>
                            </div>
                            <span className="mt-0.5 block leading-snug text-[#71809B] sm:mt-0 sm:inline dark:text-slate-300">
                              {mk.namaMk} - {mk.dosenPengampu.namaBergelar}
                            </span>
                          </div>
                          <span className="hidden shrink-0 font-bold text-[#0300B7] sm:inline dark:text-blue-400">
                            {mk.sks} SKS
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <label
                    htmlFor="pernyataanBenar"
                    className="flex min-h-[48px] items-center gap-3 rounded-[14px] border border-transparent bg-[#FFFBEB] px-4 py-3 text-[13px] font-semibold text-brand-ink dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-slate-100"
                  >
                    <input
                      id="pernyataanBenar"
                      type="checkbox"
                      {...register("pernyataanBenar")}
                      className="h-4 w-4 shrink-0 accent-brand-royal"
                    />
                    <span>
                      Saya menyatakan data yang diisi benar dan dapat
                      dipertanggungjawabkan.
                    </span>
                  </label>

                  <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-[#E7EBF6] pt-4 sm:justify-end lg:mt-auto dark:border-slate-800">
                    <BackButton onClick={goPrevStep} label="Kembali" />
                    <button
                      type="submit"
                      disabled={
                        !watchedPernyataan || submitPendataanMutation.isPending
                      }
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0300B7] px-5 py-2.5 text-[13px] font-bold text-white shadow-[0_8px_18px_rgba(3,0,183,0.22)] transition-colors hover:bg-[#02009A] disabled:opacity-50 dark:bg-blue-600 dark:shadow-none dark:hover:bg-blue-500"
                    >
                      <span>
                        {submitPendataanMutation.isPending
                          ? "Mengirim..."
                          : "Kirim pendataan"}
                      </span>
                      <span aria-hidden="true">✓</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </form>
          </div>

          <div className="min-w-0 lg:h-full">
            <PendataanSummarySticky
              studentName={studentName}
              studentNim={studentNim}
              semesterName={ownData.semester.namaSemester}
              totalCourses={selectedCourses.length}
              totalSks={totalSks}
              statusPendataan={existingPendataan?.statusPendataan}
            />
          </div>
        </div>
      )}

      <PendataanMkPickerModal
        isOpen={isMkPickerOpen}
        courses={allCourses}
        selectedIds={watchedMkIds}
        searchQuery={mkSearchQuery}
        onSearchChange={setMkSearchQuery}
        onToggleCourse={handleToggleCourse}
        onClose={() => setMkPickerOpen(false)}
      />

      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-[80] rounded-[14px] bg-brand-ink px-[18px] py-3 text-[13px] font-semibold text-white shadow-[0_10px_25px_rgba(0,0,0,0.2)] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:max-w-sm dark:border dark:border-slate-700 dark:bg-slate-800"
        >
          {toastMessage}
        </div>
      ) : null}
      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}
