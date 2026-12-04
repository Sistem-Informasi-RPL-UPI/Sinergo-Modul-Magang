import { z } from "zod";

const BERKAS_PDF_URL_REGEX =
  /^(https?:\/\/[^\s]+\.pdf(\?[^\s#]*)?(#[^\s]*)?|\/api\/uploads\/(berkas-akhir|loa-awal)\/[0-9a-f-]{36}\.pdf)$/i;

const nullablePdfUrlSchema = z
  .union([z.string().trim().max(255), z.null()])
  .transform((val, ctx) => {
    if (val === null || val === "") {
      return null;
    }
    if (!BERKAS_PDF_URL_REGEX.test(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Berkas akhir wajib berformat PDF (.pdf) dari /api/uploads/berkas-akhir atau tautan PDF resmi.",
      });
      return z.NEVER;
    }
    return val;
  });

const nullableNilaiInstansiSchema = z
  .union([z.number(), z.string().trim(), z.null()])
  .transform((val, ctx) => {
    if (val === null || val === "") {
      return null;
    }
    const num = typeof val === "number" ? val : Number(val);
    if (!Number.isFinite(num) || num < 0 || num > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nilai instansi mitra wajib berupa angka pada rentang 0 hingga 100.",
      });
      return z.NEVER;
    }
    return Math.round((num + Number.EPSILON) * 100) / 100;
  });

const berkasSlotFieldsObject = {
  loaUrl: nullablePdfUrlSchema.optional(),
  rubrikKonversiUrl: nullablePdfUrlSchema.optional(),
  laporanAkhirUrl: nullablePdfUrlSchema.optional(),
  drafPksUrl: nullablePdfUrlSchema.optional(),
  transkripInstansiUrl: nullablePdfUrlSchema.optional(),
  sertifikatUrl: nullablePdfUrlSchema.optional(),
  nilaiInstansi: nullableNilaiInstansiSchema.optional(),
};

export const berkasAkhirQuerySchema = z.object({
  semesterId: z.string().uuid("ID periode semester tidak sah.").optional(),
  pendataanId: z.string().uuid("ID pendataan magang tidak sah.").optional(),
});

export const updateBerkasAkhirDraftSchema = z
  .object(berkasSlotFieldsObject)
  .refine((payload) => Object.keys(payload).length > 0, {
    message:
      "Minimal satu slot dokumen PDF atau nilai instansi wajib dikirimkan.",
  });

export const submitBerkasAkhirSchema = z.object(berkasSlotFieldsObject);

export type BerkasAkhirQueryInput = z.infer<typeof berkasAkhirQuerySchema>;
export type UpdateBerkasAkhirDraftInput = z.input<
  typeof updateBerkasAkhirDraftSchema
>;
export type ParsedUpdateBerkasAkhirDraft = z.output<
  typeof updateBerkasAkhirDraftSchema
>;
export type SubmitBerkasAkhirInput = z.input<typeof submitBerkasAkhirSchema>;
export type ParsedSubmitBerkasAkhir = z.output<typeof submitBerkasAkhirSchema>;

export const STATUS_BERKAS_AKHIR = ["DRAF", "LENGKAP_DIKIRIM"] as const;

const optionalFileUrlSchema = z
  .string()
  .trim()
  .max(255, "URL berkas maksimal 255 karakter.")
  .optional()
  .nullable();

const REQUIRED_DOC_FIELDS = [
  { key: "loaUrl", label: "LOA akhir" },
  { key: "rubrikKonversiUrl", label: "Rubrik konversi" },
  { key: "laporanAkhirUrl", label: "Laporan akhir" },
  { key: "drafPksUrl", label: "Draf PKS" },
  { key: "transkripInstansiUrl", label: "Transkrip instansi" },
] as const;

/** Skema validasi pengumpulan berkas akhir (5 dokumen wajib + 1 sertifikat opsional). */
export const berkasAkhirSchema = z
  .object({
    pendataanId: z.string().uuid("ID pendataan magang tidak valid."),
    loaUrl: optionalFileUrlSchema,
    rubrikKonversiUrl: optionalFileUrlSchema,
    laporanAkhirUrl: optionalFileUrlSchema,
    drafPksUrl: optionalFileUrlSchema,
    transkripInstansiUrl: optionalFileUrlSchema,
    sertifikatUrl: optionalFileUrlSchema,
    nilaiInstansi: z.coerce
      .number({
        message: "Nilai instansi harus berupa angka.",
      })
      .min(0, "Nilai instansi minimal 0.")
      .max(100, "Nilai instansi maksimal 100.")
      .optional()
      .nullable(),
    statusBerkas: z
      .enum(STATUS_BERKAS_AKHIR, {
        message: "Status berkas akhir tidak valid.",
      })
      .default("DRAF"),
  })
  .superRefine((data, ctx) => {
    if (data.statusBerkas !== "LENGKAP_DIKIRIM") {
      return;
    }

    for (const field of REQUIRED_DOC_FIELDS) {
      const value = data[field.key];
      if (!value || value.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Dokumen ${field.label} wajib diunggah sebelum pengiriman final.`,
          path: [field.key],
        });
      }
    }
  });

export type BerkasAkhirInput = z.infer<typeof berkasAkhirSchema>;
