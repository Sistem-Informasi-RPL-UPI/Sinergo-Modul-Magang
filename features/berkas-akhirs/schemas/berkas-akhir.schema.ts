import { z } from "zod";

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
