"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  FileDown,
  Image as ImageIcon,
  Layers,
  MessageSquareText,
  Pencil,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
} from "react";
import { useForm, useWatch } from "react-hook-form";
import { ConfirmDialog } from "@/components/uis/confirm-dialog";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/uis/page-state";
import { StatusBadge } from "@/components/uis/status-badge";
import { LogbookBuktiModal } from "@/features/logbooks/components/logbook-bukti-modal";
import { LogbookStatusBadge } from "@/features/logbooks/components/logbook-status-badge";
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
import { useAdaptiveStickyMaxHeight } from "@/hooks/use-adaptive-sticky-max-height";
import type {
  JenisCatatanLogbook,
  StatusValidasiLogbook,
} from "@prisma/client";
import type { LogbookItemDto } from "@/features/logbooks/types/logbook.type";
import {
  formatPeriodDateRangeLabel,
  getDefaultDateForPeriod,
  getInternshipPeriodMetrics,
  getMonthDateRange,
  getPeriodDateRange,
  getPeriodNumberForDate,
  getSuggestedPeriodNumber,
  validateLogbookPeriodConsistency,
  validateLogbookPeriodSequence,
} from "@/features/logbooks/utils/logbook-period";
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
  } = useLogbooksQuery({ limit: 100 });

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
  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);
  const [isFormHighlighted, setIsFormHighlighted] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | StatusValidasiLogbook
  >("ALL");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const periodDropdownRef = useRef<HTMLDivElement | null>(null);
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

  useEffect(() => {
    if (!isPeriodDropdownOpen) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        periodDropdownRef.current &&
        !periodDropdownRef.current.contains(event.target as Node)
      ) {
        setIsPeriodDropdownOpen(false);
      }
    };

    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsPeriodDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscapeKey);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, [isPeriodDropdownOpen]);

  const items = useMemo(() => data?.items ?? [], [data]);
  const pendataanContext = data?.pendataanContext ?? null;
  const stats = data?.stats;

  const statusCounts = useMemo(() => {
    let tervalidasi = 0;
    let menunggu = 0;
    let revisi = 0;
    for (const item of items) {
      if (item.statusValidasi === "TERVALIDASI") {
        tervalidasi += 1;
      } else if (item.statusValidasi === "PERLU_REVISI") {
        revisi += 1;
      } else {
        menunggu += 1;
      }
    }
    return {
      total: stats?.totalEntri ?? items.length,
      tervalidasi: stats?.tervalidasi ?? tervalidasi,
      menunggu: stats?.menungguValidasi ?? menunggu,
      revisi: stats?.perluRevisi ?? revisi,
    };
  }, [items, stats]);

  const filteredItems = useMemo(() => {
    if (statusFilter === "ALL") {
      return items;
    }
    return items.filter((item) => item.statusValidasi === statusFilter);
  }, [items, statusFilter]);

  const validationProgressPercent =
    statusCounts.total > 0
      ? Math.round((statusCounts.tervalidasi / statusCounts.total) * 100)
      : 0;

  const editingItem = useMemo(
    () => items.find((item) => item.id === editingLogbookId) ?? null,
    [items, editingLogbookId],
  );
  const previewItem = useMemo(
    () => items.find((item) => item.id === previewLogbookId) ?? null,
    [items, previewLogbookId],
  );
  const { ref: stickyFormRef, maxHeightPx: stickyFormMaxHeight } =
    useAdaptiveStickyMaxHeight<HTMLFormElement>();

  const deletingItem = useMemo(
    () => items.find((item) => item.id === deletingLogbookId) ?? null,
    [items, deletingLogbookId],
  );

  const periodMetrics = useMemo(() => {
    if (!pendataanContext) {
      return null;
    }
    return getInternshipPeriodMetrics(
      pendataanContext.tanggalMulai,
      pendataanContext.tanggalSelesai,
    );
  }, [pendataanContext]);

  const usedPeriodsByJenis = useMemo(() => {
    const mingguan = new Set<number>();
    const rekapBulanan = new Set<number>();

    for (const item of items) {
      if (item.id === editingLogbookId) {
        continue;
      }
      if (item.jenisCatatan === "REKAP_BULANAN") {
        rekapBulanan.add(item.mingguKe);
      } else {
        mingguan.add(item.mingguKe);
      }
    }

    return {
      MINGGUAN: mingguan,
      REKAP_BULANAN: rekapBulanan,
    };
  }, [items, editingLogbookId]);

  const getInitialPeriodValues = (jenisCatatan: JenisCatatanLogbook) => {
    if (!pendataanContext) {
      return {
        tanggal: "",
        mingguKe: Math.max(1, stats?.mingguBerjalan ?? 1),
      };
    }

    const usedSet = usedPeriodsByJenis[jenisCatatan];
    const suggestedPeriod =
      getSuggestedPeriodNumber(
        jenisCatatan,
        pendataanContext.tanggalMulai,
        pendataanContext.tanggalSelesai,
        usedSet,
      ) ?? 1;

    return {
      tanggal: getDefaultDateForPeriod(
        jenisCatatan,
        pendataanContext.tanggalMulai,
        pendataanContext.tanggalSelesai,
        suggestedPeriod,
      ),
      mingguKe: suggestedPeriod,
    };
  };

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<LogbookFormValues>({
    resolver: zodResolver(logbookFormSchema),
    defaultValues: {
      ...EMPTY_LOGBOOK_DEFAULTS,
      mingguKe: Math.max(1, stats?.mingguBerjalan ?? 1),
    },
    mode: "onTouched",
  });

  const watchedJenisCatatan = useWatch({ control, name: "jenisCatatan" });
  const watchedTanggal = useWatch({ control, name: "tanggal" });
  const watchedMingguKe = useWatch({ control, name: "mingguKe" });
  const watchedFotoUrl = useWatch({ control, name: "fotoBuktiUrl" });
  const watchedFotoNama = useWatch({ control, name: "namaFileBukti" });

  const hasInitializedPeriodRef = useRef(false);

  useEffect(() => {
    if (!pendataanContext || editingLogbookId || hasInitializedPeriodRef.current) {
      return;
    }
    const usedSet = usedPeriodsByJenis.MINGGUAN;
    const suggestedPeriod =
      getSuggestedPeriodNumber(
        "MINGGUAN",
        pendataanContext.tanggalMulai,
        pendataanContext.tanggalSelesai,
        usedSet,
      ) ?? 1;
    const defaultDate = getDefaultDateForPeriod(
      "MINGGUAN",
      pendataanContext.tanggalMulai,
      pendataanContext.tanggalSelesai,
      suggestedPeriod,
    );

    setValue("mingguKe", suggestedPeriod, { shouldValidate: false });
    setValue("tanggal", defaultDate, { shouldValidate: false });
    hasInitializedPeriodRef.current = true;
  }, [pendataanContext, editingLogbookId, usedPeriodsByJenis, setValue]);

  const activeUsedPeriods = usedPeriodsByJenis[watchedJenisCatatan];

  const periodOptions = useMemo(() => {
    if (!pendataanContext || !periodMetrics) {
      return [];
    }

    const maxPeriod =
      watchedJenisCatatan === "REKAP_BULANAN"
        ? periodMetrics.totalMonths
        : periodMetrics.totalWeeks;

    return Array.from({ length: maxPeriod }, (_, idx) => {
      const value = idx + 1;
      const isUsed = activeUsedPeriods.has(value);
      const sequenceCheck = validateLogbookPeriodSequence({
        jenisCatatan: watchedJenisCatatan,
        mingguKe: value,
        existingPeriods: activeUsedPeriods,
      });
      const missingPreviousPeriod = sequenceCheck.valid
        ? null
        : sequenceCheck.missingPeriod;
      if (watchedJenisCatatan === "REKAP_BULANAN") {
        const range = getMonthDateRange(
          pendataanContext.tanggalMulai,
          pendataanContext.tanggalSelesai,
          value,
        );
        return {
          value,
          label: `Bulan ke-${value}${range?.monthLabel ? ` (${range.monthLabel})` : ""}`,
          rangeLabel: range?.label ?? "",
          isUsed,
          missingPreviousPeriod,
        };
      }
      const range = getPeriodDateRange(
        "MINGGUAN",
        pendataanContext.tanggalMulai,
        pendataanContext.tanggalSelesai,
        value,
      );
      return {
        value,
        label: `Minggu ke-${value}`,
        rangeLabel: range?.label ?? "",
        isUsed,
        missingPreviousPeriod,
      };
    });
  }, [pendataanContext, periodMetrics, watchedJenisCatatan, activeUsedPeriods]);

  const selectedPeriodRange = useMemo(() => {
    if (!pendataanContext || !Number.isInteger(Number(watchedMingguKe))) {
      return null;
    }
    return getPeriodDateRange(
      watchedJenisCatatan,
      pendataanContext.tanggalMulai,
      pendataanContext.tanggalSelesai,
      Number(watchedMingguKe),
    );
  }, [pendataanContext, watchedJenisCatatan, watchedMingguKe]);

  const periodConsistencyCheck = useMemo(() => {
    if (!pendataanContext || !watchedTanggal) {
      return null;
    }
    return validateLogbookPeriodConsistency({
      jenisCatatan: watchedJenisCatatan,
      tanggal: watchedTanggal,
      mingguKe: Number(watchedMingguKe),
      tanggalMulai: pendataanContext.tanggalMulai,
      tanggalSelesai: pendataanContext.tanggalSelesai,
    });
  }, [
    pendataanContext,
    watchedJenisCatatan,
    watchedTanggal,
    watchedMingguKe,
  ]);

  const periodSequenceCheck = useMemo(() => {
    const periodNumber = Number(watchedMingguKe);
    if (!Number.isInteger(periodNumber) || periodNumber < 1) {
      return null;
    }
    return validateLogbookPeriodSequence({
      jenisCatatan: watchedJenisCatatan,
      mingguKe: periodNumber,
      existingPeriods: activeUsedPeriods,
    });
  }, [watchedJenisCatatan, watchedMingguKe, activeUsedPeriods]);

  const isDuplicatePeriod = activeUsedPeriods.has(Number(watchedMingguKe));
  const allPeriodsFilled =
    !editingItem &&
    periodOptions.length > 0 &&
    periodOptions.every((option) => option.isUsed);

  const {
    ref: tanggalRegisterRef,
    onChange: tanggalRegisterOnChange,
    ...tanggalRegisterRest
  } = register("tanggal");

  const selectedPeriodOption = useMemo(
    () =>
      periodOptions.find(
        (option) => option.value === Number(watchedMingguKe),
      ) ?? periodOptions[0] ?? null,
    [periodOptions, watchedMingguKe],
  );

  const handleJenisCatatanChange = (nextJenis: JenisCatatanLogbook) => {
    if (nextJenis === watchedJenisCatatan) {
      return;
    }
    setIsPeriodDropdownOpen(false);
    setFormActionError(null);
    clearErrors(["tanggal", "mingguKe"]);
    setValue("jenisCatatan", nextJenis, { shouldValidate: true });

    if (pendataanContext) {
      const initial = getInitialPeriodValues(nextJenis);
      setValue("mingguKe", initial.mingguKe, { shouldValidate: true });
      setValue("tanggal", initial.tanggal, { shouldValidate: true });
    }
  };

  const handleTanggalChange = (event: ChangeEvent<HTMLInputElement>) => {
    void tanggalRegisterOnChange(event);
    const nextTanggal = event.target.value;
    setFormActionError(null);
    clearErrors(["tanggal", "mingguKe"]);

    if (pendataanContext && nextTanggal) {
      const matchedPeriod = getPeriodNumberForDate(
        watchedJenisCatatan,
        pendataanContext.tanggalMulai,
        pendataanContext.tanggalSelesai,
        nextTanggal,
      );
      if (matchedPeriod !== null) {
        setValue("mingguKe", matchedPeriod, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    }
  };

  const handleSelectPeriodNumber = (nextPeriod: number) => {
    setIsPeriodDropdownOpen(false);
    setValue("mingguKe", nextPeriod, {
      shouldValidate: true,
      shouldDirty: true,
    });
    setFormActionError(null);
    clearErrors(["tanggal", "mingguKe"]);

    if (pendataanContext && Number.isInteger(nextPeriod) && nextPeriod >= 1) {
      const range = getPeriodDateRange(
        watchedJenisCatatan,
        pendataanContext.tanggalMulai,
        pendataanContext.tanggalSelesai,
        nextPeriod,
      );
      if (
        range &&
        (!watchedTanggal ||
          watchedTanggal < range.start ||
          watchedTanggal > range.end)
      ) {
        const nextDate = getDefaultDateForPeriod(
          watchedJenisCatatan,
          pendataanContext.tanggalMulai,
          pendataanContext.tanggalSelesai,
          nextPeriod,
        );
        setValue("tanggal", nextDate, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    }
  };

  const startNewLogbook = (options?: { highlight?: boolean }) => {
    setIsPeriodDropdownOpen(false);
    setEditingLogbookId(null);
    setFormActionError(null);
    const initial = getInitialPeriodValues("MINGGUAN");
    reset({
      ...EMPTY_LOGBOOK_DEFAULTS,
      tanggal: initial.tanggal,
      mingguKe: initial.mingguKe,
    });
    setIsFormHighlighted(Boolean(options?.highlight));
  };

  const startEditLogbook = (item: LogbookItemDto) => {
    setIsPeriodDropdownOpen(false);
    setIsFormHighlighted(false);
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

    if (pendataanContext) {
      const consistency = validateLogbookPeriodConsistency({
        jenisCatatan: values.jenisCatatan,
        tanggal: values.tanggal,
        mingguKe: values.mingguKe,
        tanggalMulai: pendataanContext.tanggalMulai,
        tanggalSelesai: pendataanContext.tanggalSelesai,
      });

      if (!consistency.valid) {
        setError(consistency.field, {
          type: "manual",
          message: consistency.fieldMessage,
        });
        setFormActionError(consistency.message);
        return;
      }

      const usedForJenis = usedPeriodsByJenis[values.jenisCatatan];
      if (usedForJenis.has(values.mingguKe)) {
        const periodeLabel =
          values.jenisCatatan === "REKAP_BULANAN"
            ? `Rekap Bulanan untuk Bulan ke-${values.mingguKe}`
            : `Catatan Mingguan untuk Minggu ke-${values.mingguKe}`;
        const duplicateMsg = `${periodeLabel} sudah pernah dicatat. Pilih periode lain atau ubah catatan yang ada.`;
        setError("mingguKe", {
          type: "manual",
          message: duplicateMsg,
        });
        setFormActionError(duplicateMsg);
        return;
      }

      const sequenceCheck = validateLogbookPeriodSequence({
        jenisCatatan: values.jenisCatatan,
        mingguKe: values.mingguKe,
        existingPeriods: usedForJenis,
      });
      if (!sequenceCheck.valid) {
        setError("mingguKe", {
          type: "manual",
          message: sequenceCheck.fieldMessage,
        });
        setFormActionError(sequenceCheck.message);
        return;
      }
    }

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

      const nextUsedSet = new Set(usedPeriodsByJenis[values.jenisCatatan]);
      nextUsedSet.add(values.mingguKe);
      const nextPeriod = pendataanContext
        ? (getSuggestedPeriodNumber(
            values.jenisCatatan,
            pendataanContext.tanggalMulai,
            pendataanContext.tanggalSelesai,
            nextUsedSet,
          ) ?? 1)
        : 1;
      const nextDate = pendataanContext
        ? getDefaultDateForPeriod(
            values.jenisCatatan,
            pendataanContext.tanggalMulai,
            pendataanContext.tanggalSelesai,
            nextPeriod,
          )
        : "";

      reset({
        ...EMPTY_LOGBOOK_DEFAULTS,
        jenisCatatan: values.jenisCatatan,
        tanggal: nextDate,
        mingguKe: nextPeriod,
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
        const initial = getInitialPeriodValues("MINGGUAN");
        reset({
          ...EMPTY_LOGBOOK_DEFAULTS,
          tanggal: initial.tanggal,
          mingguKe: initial.mingguKe,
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
          <h1 className="font-heading text-[22px] font-medium tracking-tight text-slate-900 sm:text-[26px] md:text-[28px] dark:text-white">
            Logbook Kegiatan
          </h1>
          <p className="mt-0.5 text-[13.5px] text-slate-500 dark:text-slate-400">
            Catat progres kegiatan dan pantau validasi dosen pembimbing.
          </p>
        </div>

        {isVerifiedPendataan ? (
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <a
              href="/api/logbooks/export-pdf"
              download
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-brand-border bg-white px-4 py-2.5 text-[13px] font-bold text-brand-ink transition-colors hover:border-brand-royal hover:text-brand-royal sm:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-blue-400 dark:hover:text-blue-400"
            >
              <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Export PDF</span>
            </a>
            <button
              type="button"
              onClick={() => startNewLogbook({ highlight: true })}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-deep to-brand-royal px-5 py-2.5 text-[13px] font-bold text-white shadow-nav-active transition-opacity hover:opacity-95 sm:w-auto"
            >
              <img
                src="/assets/icons/lowongan/plus.svg"
                alt=""
                className="h-4 w-4 object-contain"
                aria-hidden="true"
              />
              <span>Tambah logbook</span>
            </button>
          </div>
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
          icon="lock"
          title="Logbook Kegiatan Belum Terbuka"
          description="Pengisian logbook kegiatan hanya dapat dilakukan setelah pengajuan Pendataan Magang Anda pada semester aktif berstatus Terverifikasi."
          action={
            <Link
              href="/mahasiswa/pendataan"
              className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white rounded-full px-6 py-2.5 text-sm font-semibold transition-colors"
            >
              Buka Pendataan Magang
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
          {/* Left Card: Catat Kegiatan */}
          <div className="min-w-0 lg:h-full">
            <form
              ref={stickyFormRef}
              style={
                stickyFormMaxHeight
                  ? ({
                      "--sticky-max-h": `${stickyFormMaxHeight}px`,
                    } as CSSProperties)
                  : undefined
              }
              onSubmit={(event) => {
                void handleSubmit(onValidSubmit)(event);
              }}
              onPointerDownCapture={() => {
                if (isFormHighlighted) {
                  setIsFormHighlighted(false);
                }
              }}
              onFocusCapture={() => {
                if (isFormHighlighted) {
                  setIsFormHighlighted(false);
                }
              }}
              noValidate
              className={cn(
                "relative flex flex-col rounded-[20px] border bg-white p-4 transition-all duration-300 sm:p-6 lg:sticky lg:top-[106px] lg:h-full lg:min-h-fit lg:max-h-[var(--sticky-max-h)] lg:overflow-y-auto dark:bg-slate-900",
                isFormHighlighted
                  ? "border-brand-royal ring-4 ring-brand-royal/15 shadow-[0_12px_32px_rgba(0,0,163,0.14)] dark:border-blue-400 dark:ring-blue-400/20"
                  : "border-[#E1E5F2]/85 shadow-[0_10px_18px_rgba(32,45,104,0.07)] dark:border-slate-800",
              )}
            >
              {isFormHighlighted ? (
                <div
                  role="status"
                  className="pointer-events-none absolute -top-3.5 left-6 z-20 inline-flex items-center gap-1.5 rounded-full bg-brand-royal px-3.5 py-1 text-[11.5px] font-bold text-white shadow-md dark:bg-blue-500"
                >
                  <span>Isi form Catat Kegiatan di sini</span>
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 left-5 h-2.5 w-2.5 rotate-45 bg-brand-royal dark:bg-blue-500"
                  />
                </div>
              ) : null}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-[#EDEDFF] text-[#0300B7] dark:bg-slate-800 dark:text-blue-400"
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
                  <h2 className="font-heading text-[18px] font-normal text-[#14213D] dark:text-slate-100">
                    {editingItem ? "Ubah Kegiatan" : "Catat Kegiatan"}
                  </h2>
                  <p className="text-[12px] text-[#71809B] dark:text-slate-400">
                    {editingItem
                      ? `Memperbaiki catatan ${
                          editingItem.jenisCatatan === "REKAP_BULANAN"
                            ? `Bulan ${editingItem.mingguKe}`
                            : `Minggu ${editingItem.mingguKe}`
                        }`
                      : "Bagikan progresmu minggu ini."}
                  </p>
                </div>
              </div>

              {editingItem ? (
                <button
                  type="button"
                  onClick={() => startNewLogbook()}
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
              className="mt-5 grid grid-cols-2 rounded-full bg-[#F2F5FF] p-1 dark:bg-slate-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={watchedJenisCatatan === "MINGGUAN"}
                onClick={() => handleJenisCatatanChange("MINGGUAN")}
                className={cn(
                  "min-h-[38px] rounded-full px-3 py-1.5 text-[12.5px] font-bold transition-all",
                  watchedJenisCatatan === "MINGGUAN"
                    ? "bg-white text-[#0300B7] shadow-[0_4px_6px_rgba(44,53,104,0.08)] dark:bg-slate-900 dark:text-blue-400"
                    : "text-[#71809B] hover:text-[#14213D] dark:text-slate-400 dark:hover:text-slate-100",
                )}
              >
                Mingguan
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={watchedJenisCatatan === "REKAP_BULANAN"}
                onClick={() => handleJenisCatatanChange("REKAP_BULANAN")}
                className={cn(
                  "min-h-[38px] rounded-full px-3 py-1.5 text-[12.5px] font-bold transition-all",
                  watchedJenisCatatan === "REKAP_BULANAN"
                    ? "bg-white text-[#0300B7] shadow-[0_4px_6px_rgba(44,53,104,0.08)] dark:bg-slate-900 dark:text-blue-400"
                    : "text-[#71809B] hover:text-[#14213D] dark:text-slate-400 dark:hover:text-slate-100",
                )}
              >
                Rekap Bulanan
              </button>
            </div>

            {periodMetrics ? (
              <p className="mt-3 rounded-[12px] bg-[#F2F5FF]/80 px-2.5 py-1.5 text-[10.5px] font-medium text-[#71809B] dark:bg-slate-800/80 dark:text-slate-300">
                Periode magang:{" "}
                <span className="font-bold text-[#14213D] dark:text-slate-100">
                  {formatPeriodDateRangeLabel(
                    periodMetrics.startStr,
                    periodMetrics.endStr,
                  )}
                </span>{" "}
                ({periodMetrics.totalWeeks} minggu · {periodMetrics.totalMonths}{" "}
                bulan)
              </p>
            ) : null}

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
                  className="mb-1.5 block text-[12px] font-bold text-[#4E5A73] dark:text-slate-100"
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
                  onChange={handleTanggalChange}
                  ref={(el) => {
                    tanggalRegisterRef(el);
                    dateInputRef.current = el;
                  }}
                  className="w-full rounded-[12px] border border-[#E7EBF6] bg-[#FBFCFF] px-3.5 py-2.5 text-[13px] font-semibold text-[#14213D] outline-none focus:border-[#0300B7] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-400"
                />
                {errors.tanggal ? (
                  <p className="mt-1 text-[11.5px] font-medium text-[#B91C1C] dark:text-rose-400">
                    {errors.tanggal.message}
                  </p>
                ) : periodConsistencyCheck &&
                  !periodConsistencyCheck.valid &&
                  periodConsistencyCheck.field === "tanggal" ? (
                  <p className="mt-1 text-[11.5px] font-medium text-[#B91C1C] dark:text-rose-400">
                    {periodConsistencyCheck.fieldMessage}
                  </p>
                ) : null}
              </div>

              <div ref={periodDropdownRef} className="relative">
                <label
                  htmlFor="logbook-minggu"
                  className="mb-1.5 block text-[12px] font-bold text-[#4E5A73] dark:text-slate-100"
                >
                  {watchedJenisCatatan === "REKAP_BULANAN"
                    ? "Bulan ke-"
                    : "Minggu ke-"}
                </label>
                <button
                  id="logbook-minggu"
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={isPeriodDropdownOpen}
                  onClick={() => setIsPeriodDropdownOpen((prev) => !prev)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2.5 rounded-[12px] border bg-[#FBFCFF] px-3.5 py-2.5 text-left text-[13px] font-bold text-[#14213D] outline-none transition-colors dark:bg-slate-800 dark:text-slate-100",
                    isPeriodDropdownOpen
                      ? "border-[#0300B7] dark:border-blue-400"
                      : "border-[#E7EBF6] hover:border-[#0300B7]/60 focus:border-[#0300B7] dark:border-slate-700 dark:focus:border-blue-400",
                  )}
                >
                  <span className="truncate">
                    {selectedPeriodOption
                      ? selectedPeriodOption.label
                      : watchedJenisCatatan === "REKAP_BULANAN"
                        ? "Pilih bulan"
                        : "Pilih minggu"}
                  </span>
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className={cn(
                      "h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 dark:text-slate-400",
                      isPeriodDropdownOpen ? "rotate-180" : "",
                    )}
                  >
                    <path d="M5 7.5L10 12.5L15 7.5" />
                  </svg>
                </button>

                {isPeriodDropdownOpen ? (
                  <ul
                    role="listbox"
                    aria-label={
                      watchedJenisCatatan === "REKAP_BULANAN"
                        ? "Pilih Bulan ke-"
                        : "Pilih Minggu ke-"
                    }
                    className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-56 overflow-y-auto rounded-[14px] border border-brand-border bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-800"
                  >
                    {periodOptions.map((option) => {
                      const isSelected = option.value === Number(watchedMingguKe);
                      const isLockedBySequence =
                        option.missingPreviousPeriod !== null;
                      const isDisabled = option.isUsed || isLockedBySequence;
                      const lockTitle = isLockedBySequence
                        ? `Harus mengisi ${
                            watchedJenisCatatan === "REKAP_BULANAN"
                              ? `Bulan ke-${option.missingPreviousPeriod}`
                              : `Minggu ke-${option.missingPreviousPeriod}`
                          } terlebih dahulu`
                        : undefined;
                      return (
                        <li
                          key={option.value}
                          role="option"
                          aria-selected={isSelected}
                          aria-disabled={isDisabled}
                        >
                          <button
                            type="button"
                            disabled={isDisabled}
                            title={lockTitle}
                            onClick={() => handleSelectPeriodNumber(option.value)}
                            className={cn(
                              "flex min-h-[42px] w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left text-[12.5px] transition-colors sm:min-h-[36px]",
                              isDisabled
                                ? "cursor-not-allowed text-slate-400 opacity-60 dark:text-slate-500"
                                : isSelected
                                  ? "bg-brand-soft font-bold text-brand-royal dark:bg-slate-700 dark:text-blue-400"
                                  : "font-semibold text-brand-ink hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-700/60",
                            )}
                          >
                            <span className="truncate">{option.label}</span>
                            {option.isUsed ? (
                              <span className="shrink-0 text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
                                Sudah diisi
                              </span>
                            ) : isLockedBySequence ? (
                              <span className="shrink-0 text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
                                Isi{" "}
                                {watchedJenisCatatan === "REKAP_BULANAN"
                                  ? `Bln ${option.missingPreviousPeriod}`
                                  : `Mgg ${option.missingPreviousPeriod}`}{" "}
                                dulu
                              </span>
                            ) : isSelected ? (
                              <svg
                                viewBox="0 0 20 20"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2.2}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                                className="h-3.5 w-3.5 shrink-0"
                              >
                                <path d="M4.5 10.5L8 14L15.5 6.5" />
                              </svg>
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
                {errors.mingguKe ? (
                  <p className="mt-1 text-[11.5px] font-medium text-[#B91C1C] dark:text-rose-400">
                    {errors.mingguKe.message}
                  </p>
                ) : isDuplicatePeriod ? (
                  <p className="mt-1 text-[11.5px] font-medium text-[#B91C1C] dark:text-rose-400">
                    {watchedJenisCatatan === "REKAP_BULANAN"
                      ? `Bulan ke-${watchedMingguKe} sudah pernah dicatat.`
                      : `Minggu ke-${watchedMingguKe} sudah pernah dicatat.`}
                  </p>
                ) : periodConsistencyCheck &&
                  !periodConsistencyCheck.valid &&
                  periodConsistencyCheck.field === "mingguKe" ? (
                  <p className="mt-1 text-[11.5px] font-medium text-[#B91C1C] dark:text-rose-400">
                    {periodConsistencyCheck.fieldMessage}
                  </p>
                ) : periodSequenceCheck && !periodSequenceCheck.valid ? (
                  <p className="mt-1 text-[11.5px] font-medium text-[#B91C1C] dark:text-rose-400">
                    {periodSequenceCheck.fieldMessage}
                  </p>
                ) : null}
              </div>
            </div>

            {allPeriodsFilled ? (
              <p className="mt-2 text-[11.5px] font-medium text-amber-700 dark:text-amber-300">
                Semua{" "}
                {watchedJenisCatatan === "REKAP_BULANAN"
                  ? "rekap bulanan"
                  : "catatan mingguan"}{" "}
                pada periode magang ini sudah tercatat. Anda dapat mengubah
                catatan yang belum tervalidasi pada daftar riwayat.
              </p>
            ) : selectedPeriodRange ? (
              <p className="mt-2 text-[11.5px] text-[#71809B] dark:text-slate-400">
                Rentang{" "}
                {watchedJenisCatatan === "REKAP_BULANAN"
                  ? `Bulan ke-${watchedMingguKe}`
                  : `Minggu ke-${watchedMingguKe}`}
                :{" "}
                <span className="font-semibold text-[#14213D] dark:text-slate-200">
                  {selectedPeriodRange.label}
                </span>
              </p>
            ) : null}

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="logbook-deskripsi"
                  className="block text-[12px] font-bold text-[#4E5A73] dark:text-slate-100"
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
                rows={3}
                placeholder={
                  watchedJenisCatatan === "REKAP_BULANAN"
                    ? "Tuliskan 4 poin kegiatan utama bulanan setiap hari Jumat..."
                    : "Ceritakan kegiatan, progres, atau kendala yang dihadapi..."
                }
                {...register("deskripsiKegiatan")}
                className="w-full resize-none rounded-[12px] border border-[#E7EBF6] bg-[#FBFCFF] px-3.5 py-2.5 text-base text-[#14213D] outline-none placeholder:font-medium placeholder:text-[#14213D]/50 focus:border-[#0300B7] sm:text-[13px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400"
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
                className="flex min-h-[54px] w-full items-center justify-between gap-2 rounded-[13px] border border-dashed border-[#BDC5DB] bg-[#FBFCFF] px-3 py-2.5 text-left transition-colors hover:border-[#0300B7] hover:bg-[#F2F5FF]/50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-blue-400 dark:hover:bg-slate-800/80"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#ECECFF] text-[#0300B7] dark:bg-slate-900 dark:text-blue-400"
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
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-bold text-[#14213D] dark:text-slate-100">
                      {uploadMutation.isPending
                        ? "Mengunggah foto..."
                        : watchedFotoNama || "Unggah foto bukti"}
                    </span>
                    <span className="block text-[10.5px] font-normal text-[#71809B] dark:text-slate-400">
                      {watchedFotoUrl ? "Ketuk untuk ganti foto" : "PNG atau JPG, maksimal 4 MB"}
                    </span>
                  </div>
                </div>
              </button>
              {errors.fotoBuktiUrl ? (
                <p className="mt-1 text-[11.5px] font-medium text-[#B91C1C] dark:text-rose-400">
                  {errors.fotoBuktiUrl.message}
                </p>
              ) : null}
            </div>

            <div className="mt-auto pt-5">
              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  uploadMutation.isPending ||
                  allPeriodsFilled ||
                  isDuplicatePeriod ||
                  Boolean(periodConsistencyCheck && !periodConsistencyCheck.valid)
                }
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#0300B7] px-6 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#02009E] disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                {isSubmitting
                  ? "Menyimpan..."
                  : editingItem
                    ? "Simpan perubahan"
                    : "Simpan kegiatan"}
              </button>
            </div>
            </form>
          </div>

          {/* Right Card: Riwayat Kegiatan */}
          <section
            aria-label="Riwayat Kegiatan Logbook"
            className="flex flex-col rounded-[24px] border border-brand-border/75 bg-white p-4 shadow-card sm:p-6 lg:h-full dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="font-heading text-[18px] font-medium text-brand-ink dark:text-slate-100">
                  Riwayat Kegiatan
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-brand-muted dark:text-slate-400">
                  <span className="tabular-nums">
                    <strong className="font-bold text-brand-ink dark:text-slate-100">
                      {statusCounts.total}
                    </strong>{" "}
                    aktivitas tercatat
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    •
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {statusCounts.tervalidasi} tervalidasi
                  </span>
                  {statusCounts.total > 0 ? (
                    <div
                      className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-slate-100 sm:block dark:bg-slate-800"
                      title={`${validationProgressPercent}% kegiatan telah tervalidasi`}
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300 dark:bg-emerald-400"
                        style={{ width: `${validationProgressPercent}%` }}
                      />
                    </div>
                  ) : null}
                </div>
              </div>

              <StatusBadge tone="info" className="border border-sky-200/80 dark:border-sky-800/60">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {formatSemesterBadge(pendataanContext.semester.jenisSemester)}
                </span>
              </StatusBadge>
            </div>

            {items.length > 0 ? (
              <div
                role="tablist"
                aria-label="Filter status riwayat kegiatan"
                className="notif-tabs-scroll mb-4 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === "ALL"}
                  onClick={() => setStatusFilter("ALL")}
                  className={cn(
                    "inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[12px] font-bold transition-all",
                    statusFilter === "ALL"
                      ? "border-brand-royal bg-brand-royal text-white shadow-[0_4px_12px_rgba(11,19,184,0.2)] dark:border-blue-500 dark:bg-blue-600"
                      : "border-slate-200/90 bg-white text-brand-muted hover:border-brand-royal/40 hover:text-brand-ink dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white",
                  )}
                >
                  <span>Semua</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums leading-none",
                      statusFilter === "ALL"
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300",
                    )}
                  >
                    {statusCounts.total}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === "MENUNGGU_VALIDASI"}
                  onClick={() => setStatusFilter("MENUNGGU_VALIDASI")}
                  className={cn(
                    "inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[12px] font-bold transition-all",
                    statusFilter === "MENUNGGU_VALIDASI"
                      ? "border-amber-400 bg-amber-100 text-amber-900 shadow-sm dark:border-amber-600 dark:bg-amber-950/80 dark:text-amber-200"
                      : "border-slate-200/90 bg-white text-brand-muted hover:border-amber-300 hover:bg-amber-50/60 hover:text-amber-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-amber-700 dark:hover:text-amber-300",
                  )}
                >
                  <Clock
                    className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  <span>Menunggu</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums leading-none",
                      statusFilter === "MENUNGGU_VALIDASI"
                        ? "bg-amber-200/90 text-amber-950 dark:bg-amber-900 dark:text-amber-200"
                        : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
                    )}
                  >
                    {statusCounts.menunggu}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === "TERVALIDASI"}
                  onClick={() => setStatusFilter("TERVALIDASI")}
                  className={cn(
                    "inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[12px] font-bold transition-all",
                    statusFilter === "TERVALIDASI"
                      ? "border-emerald-400 bg-emerald-100 text-emerald-900 shadow-sm dark:border-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-200"
                      : "border-slate-200/90 bg-white text-brand-muted hover:border-emerald-300 hover:bg-emerald-50/60 hover:text-emerald-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-emerald-700 dark:hover:text-emerald-300",
                  )}
                >
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>Tervalidasi</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums leading-none",
                      statusFilter === "TERVALIDASI"
                        ? "bg-emerald-200/90 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-200"
                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
                    )}
                  >
                    {statusCounts.tervalidasi}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === "PERLU_REVISI"}
                  onClick={() => setStatusFilter("PERLU_REVISI")}
                  className={cn(
                    "inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[12px] font-bold transition-all",
                    statusFilter === "PERLU_REVISI"
                      ? "border-rose-400 bg-rose-100 text-rose-900 shadow-sm dark:border-rose-600 dark:bg-rose-950/80 dark:text-rose-200"
                      : "border-slate-200/90 bg-white text-brand-muted hover:border-rose-300 hover:bg-rose-50/60 hover:text-rose-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-rose-700 dark:hover:text-rose-300",
                  )}
                >
                  <AlertCircle
                    className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400"
                    aria-hidden="true"
                  />
                  <span>Perlu revisi</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums leading-none",
                      statusFilter === "PERLU_REVISI"
                        ? "bg-rose-200/90 text-rose-950 dark:bg-rose-900 dark:text-rose-200"
                        : statusCounts.revisi > 0
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400",
                    )}
                  >
                    {statusCounts.revisi}
                  </span>
                </button>
              </div>
            ) : null}

            <div className="mb-2.5 hidden grid-cols-[148px_minmax(0,1fr)_96px] gap-4 rounded-[12px] bg-brand-soft/90 px-4 py-2.5 text-[11.5px] font-bold text-brand-muted sm:grid dark:bg-slate-800/80 dark:text-slate-400">
              <span>Tanggal &amp; Periode</span>
              <span>Kegiatan &amp; Status</span>
              <span>Bukti</span>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-[16px] border border-dashed border-slate-200 bg-brand-soft/40 px-4 py-12 text-center dark:border-slate-800 dark:bg-slate-800/30">
                <div
                  aria-hidden="true"
                  className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDEDFF] text-brand-royal dark:bg-slate-800 dark:text-blue-400"
                >
                  <Calendar className="h-5 w-5" />
                </div>
                <p className="font-heading text-[15px] font-bold text-brand-ink dark:text-slate-100">
                  Belum ada catatan logbook
                </p>
                <p className="mt-1 max-w-sm text-[13px] text-brand-muted dark:text-slate-400">
                  Gunakan formulir Catat Kegiatan di sebelah kiri untuk mencatat
                  aktivitas pertama Anda.
                </p>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-[16px] border border-dashed border-slate-200 bg-brand-soft/40 px-4 py-10 text-center dark:border-slate-800 dark:bg-slate-800/30">
                <p className="font-heading text-[14.5px] font-semibold text-brand-ink dark:text-slate-100">
                  Tidak ada kegiatan dengan status ini
                </p>
                <p className="mt-1 text-[12.5px] text-brand-muted dark:text-slate-400">
                  Coba pilih filter status lainnya untuk melihat riwayat logbook
                  Anda.
                </p>
                <button
                  type="button"
                  onClick={() => setStatusFilter("ALL")}
                  className="mt-3 inline-flex min-h-[36px] items-center rounded-full border border-brand-royal/25 bg-white px-4 py-1.5 text-[12px] font-bold text-brand-royal transition-colors hover:bg-brand-soft dark:border-blue-500/40 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-slate-700"
                >
                  Tampilkan semua kegiatan
                </button>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {filteredItems.map((item) => {
                  const isEditing = editingLogbookId === item.id;
                  const isRekapBulanan = item.jenisCatatan === "REKAP_BULANAN";
                  const periodLabel = isRekapBulanan
                    ? `Bulan ${item.mingguKe}`
                    : `Minggu ${item.mingguKe}`;

                  const rowSurfaceClass = isEditing
                    ? "border-brand-royal/60 bg-[#F4F6FF]/90 ring-2 ring-brand-royal/15 dark:border-blue-500/70 dark:bg-blue-950/30 dark:ring-blue-400/20"
                    : item.statusValidasi === "PERLU_REVISI"
                      ? "border-rose-200/85 bg-rose-50/35 hover:border-rose-300 hover:bg-rose-50/55 dark:border-rose-900/60 dark:bg-rose-950/20 dark:hover:border-rose-800"
                      : item.statusValidasi === "TERVALIDASI"
                        ? "border-slate-200/80 bg-white hover:border-emerald-200/90 hover:bg-emerald-50/20 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-emerald-800/70"
                        : "border-slate-200/80 bg-white hover:border-amber-200/90 hover:bg-amber-50/25 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-amber-800/70";

                  return (
                    <li
                      key={item.id}
                      className={cn(
                        "group grid grid-cols-1 items-start gap-3.5 rounded-[16px] border p-4 transition-all duration-200 sm:grid-cols-[148px_minmax(0,1fr)_96px] sm:gap-4",
                        rowSurfaceClass,
                      )}
                    >
                      {/* Tanggal & Periode */}
                      <div className="flex items-center justify-between gap-2 sm:block">
                        <div>
                          <p className="text-[13px] font-extrabold tabular-nums text-brand-ink dark:text-slate-100">
                            {formatTableDate(item.tanggal)}
                          </p>
                          <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand-muted dark:bg-slate-800 dark:text-slate-300">
                            {isRekapBulanan ? (
                              <Layers
                                className="h-3 w-3 shrink-0 text-brand-royal dark:text-blue-400"
                                aria-hidden="true"
                              />
                            ) : (
                              <Calendar
                                className="h-3 w-3 shrink-0 text-brand-muted dark:text-slate-400"
                                aria-hidden="true"
                              />
                            )}
                            <span>{periodLabel}</span>
                          </div>
                        </div>

                        {/* Mobile Bukti trigger */}
                        <button
                          type="button"
                          onClick={() => setPreviewLogbookId(item.id)}
                          title={`Lihat bukti: ${item.namaFileBukti}`}
                          aria-label={`Lihat bukti kegiatan ${periodLabel}`}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-brand-royal/15 bg-brand-soft px-3 py-1.5 text-[11.5px] font-bold text-brand-royal transition-colors hover:border-brand-royal hover:bg-brand-royal hover:text-white sm:hidden dark:border-blue-500/30 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-blue-600 dark:hover:text-white"
                        >
                          <ImageIcon
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Lihat</span>
                        </button>
                      </div>

                      {/* Kegiatan, Status & Aksi */}
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-[13.5px] leading-relaxed text-brand-ink dark:text-slate-100">
                          {item.deskripsiKegiatan}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <LogbookStatusBadge status={item.statusValidasi} />

                          {isRekapBulanan ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300">
                              <Layers
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Rekap Bulanan</span>
                            </span>
                          ) : null}

                          {isEditing ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-brand-royal/25 bg-brand-royal/10 px-2.5 py-1 text-[11px] font-bold text-brand-royal dark:border-blue-400/40 dark:bg-blue-500/20 dark:text-blue-300">
                              <Pencil
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Sedang diubah</span>
                            </span>
                          ) : null}

                          {item.statusValidasi === "TERVALIDASI" &&
                          item.validatedByDosen ? (
                            <span className="max-w-[220px] truncate text-[11px] font-medium text-brand-muted dark:text-slate-400">
                              oleh {item.validatedByDosen.namaBergelar}
                            </span>
                          ) : null}

                          {item.isEditable ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startEditLogbook(item)}
                                className={cn(
                                  "inline-flex min-h-[40px] items-center gap-1 rounded-lg border px-3 py-1 text-[11.5px] font-bold transition-colors sm:min-h-[32px] sm:px-2.5",
                                  isEditing
                                    ? "border-brand-royal bg-brand-royal text-white dark:border-blue-500 dark:bg-blue-600"
                                    : "border-brand-royal/20 bg-brand-soft/80 text-brand-royal hover:border-brand-royal hover:bg-brand-royal hover:text-white dark:border-blue-500/30 dark:bg-slate-800 dark:text-blue-400 dark:hover:border-blue-500 dark:hover:bg-blue-600 dark:hover:text-white",
                                )}
                              >
                                <Pencil
                                  className="h-3 w-3 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>Ubah</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingLogbookId(item.id)}
                                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-rose-200/90 bg-rose-50/70 px-3 py-1 text-[11.5px] font-bold text-rose-700 transition-colors hover:border-rose-600 hover:bg-rose-600 hover:text-white sm:min-h-[32px] sm:px-2.5 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:border-rose-500 dark:hover:bg-rose-600 dark:hover:text-white"
                              >
                                <Trash2
                                  className="h-3 w-3 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>Hapus</span>
                              </button>
                            </div>
                          ) : null}
                        </div>

                        {item.catatanPembimbing ? (
                          <div
                            className={cn(
                              "mt-2.5 flex items-start gap-2 rounded-[12px] border px-3 py-2 text-[12px] leading-relaxed",
                              item.statusValidasi === "PERLU_REVISI"
                                ? "border-rose-200/80 bg-rose-50/80 text-rose-900 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200"
                                : "border-slate-200/80 bg-brand-soft/80 text-brand-muted dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300",
                            )}
                          >
                            <MessageSquareText
                              className={cn(
                                "mt-0.5 h-3.5 w-3.5 shrink-0",
                                item.statusValidasi === "PERLU_REVISI"
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-brand-royal dark:text-blue-400",
                              )}
                              aria-hidden="true"
                            />
                            <p className="min-w-0">
                              <strong className="font-bold text-brand-ink dark:text-slate-100">
                                Catatan pembimbing:
                              </strong>{" "}
                              {item.catatanPembimbing}
                            </p>
                          </div>
                        ) : null}
                      </div>

                      {/* Desktop Bukti Button */}
                      <div className="hidden justify-start sm:flex">
                        <button
                          type="button"
                          onClick={() => setPreviewLogbookId(item.id)}
                          title={`Lihat bukti: ${item.namaFileBukti}`}
                          aria-label={`Lihat bukti kegiatan ${periodLabel}`}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-brand-royal/15 bg-brand-soft/90 px-3 py-2 text-[12px] font-bold text-brand-royal transition-all hover:border-brand-royal hover:bg-brand-royal hover:text-white dark:border-blue-500/30 dark:bg-slate-800 dark:text-blue-400 dark:hover:border-blue-500 dark:hover:bg-blue-600 dark:hover:text-white"
                        >
                          <ImageIcon
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Lihat</span>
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
            ? `Catatan logbook ${
                deletingItem.jenisCatatan === "REKAP_BULANAN"
                  ? `Bulan ${deletingItem.mingguKe}`
                  : `Minggu ${deletingItem.mingguKe}`
              } (${formatTableDate(deletingItem.tanggal)}) akan dihapus permanen.`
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
          className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-[80] rounded-[14px] bg-brand-ink px-[18px] py-3 text-[13px] font-semibold text-white shadow-[0_10px_25px_rgba(0,0,0,0.2)] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:max-w-sm dark:border dark:border-slate-700 dark:bg-slate-800"
        >
          {toastMessage}
        </div>
      ) : null}
    </div>
  );
}
