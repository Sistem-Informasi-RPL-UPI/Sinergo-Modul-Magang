import { z } from "zod";

const BERKAS_PDF_URL_REGEX =
  /^(https?:\/\/[^\s]+\.pdf(\?[^\s#]*)?(#[^\s]*)?|\/api\/uploads\/(berkas-akhir|loa-awal)\/[0-9a-f-]{36}\.pdf)$/i;

const BERKAS_PKS_URL_REGEX =
  /^(https?:\/\/[^\s]+\.(pdf|docx)(\?[^\s#]*)?(#[^\s]*)?|\/api\/uploads\/berkas-akhir\/[0-9a-f-]{36}\.(pdf|docx))$/i;

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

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
          "Dokumen ini wajib berformat PDF (.pdf) dari /api/uploads/berkas-akhir atau tautan PDF resmi.",
      });
      return z.NEVER;
    }
    return val;
  });

const nullablePksUrlSchema = z
  .union([z.string().trim().max(255), z.null()])
  .transform((val, ctx) => {
    if (val === null || val === "") {
      return null;
    }
    if (!BERKAS_PKS_URL_REGEX.test(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Draft PKS wajib berformat DOCX (.docx) atau PDF (.pdf) dari /api/uploads/berkas-akhir atau tautan resmi.",
      });
      return z.NEVER;
    }
    return val;
  });

const nullablePresentasiLinkSchema = z
  .union([
    z.string().trim().max(255, "Tautan maksimal 255 karakter."),
    z.null(),
  ])
  .transform((val, ctx) => {
    if (val === null || val === "") {
      return null;
    }
    if (!isValidHttpUrl(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Tautan rekaman presentasi wajib berupa URL yang valid (diawali http:// atau https://).",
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
  drafPksUrl: nullablePksUrlSchema.optional(),
  transkripInstansiUrl: nullablePdfUrlSchema.optional(),
  presentasiUrl: nullablePresentasiLinkSchema.optional(),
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
  { key: "loaUrl", label: "Letter of Acceptance (LoA)" },
  { key: "rubrikKonversiUrl", label: "Logbook Kegiatan Weekly/Biweekly" },
  { key: "laporanAkhirUrl", label: "Laporan Kegiatan MBKM" },
  { key: "drafPksUrl", label: "Draft PKS" },
  { key: "transkripInstansiUrl", label: "Transkrip Nilai dari Instansi" },
  { key: "presentasiUrl", label: "Rekaman Presentasi (Tautan)" },
] as const;

/** Skema validasi pengumpulan berkas akhir (6 dokumen wajib + 1 sertifikat opsional). */
export const berkasAkhirSchema = z
  .object({
    pendataanId: z.string().uuid("ID pendataan magang tidak valid."),
    loaUrl: optionalFileUrlSchema,
    rubrikKonversiUrl: optionalFileUrlSchema,
    laporanAkhirUrl: optionalFileUrlSchema,
    drafPksUrl: optionalFileUrlSchema,
    transkripInstansiUrl: optionalFileUrlSchema,
    presentasiUrl: optionalFileUrlSchema,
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
