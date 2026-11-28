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
