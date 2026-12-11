import { z } from "zod";

export const konversiIdParamSchema = z.object({
  konversiId: z
    .string()
    .uuid("ID pengajuan konversi mata kuliah tidak sah."),
});

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const penilaiansListQuerySchema = z.object({
  matakuliahId: z.string().uuid("ID mata kuliah tidak sah.").optional(),
  semesterId: z.string().uuid("ID periode semester tidak sah.").optional(),
  status: z.enum(["BELUM_DINILAI", "DRAF", "DIPUBLIKASIKAN"]).optional(),
  angkatan: z.coerce.number().int().min(2000).max(2100).optional(),
  startDate: z
    .string()
    .regex(ISO_DATE_RE, "Format tanggal mulai harus YYYY-MM-DD.")
    .optional(),
  endDate: z
    .string()
    .regex(ISO_DATE_RE, "Format tanggal selesai harus YYYY-MM-DD.")
    .optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

export const skorKomponenItemSchema = z.object({
  komponenRubrikId: z.string().uuid("ID komponen rubrik tidak sah."),
  skor: z.coerce
    .number()
    .min(0, "Skor komponen rubrik minimal 0.")
    .max(100, "Skor komponen rubrik maksimal 100.")
    .transform((val) => Math.round((val + Number.EPSILON) * 100) / 100),
});

export const upsertPenilaianRubrikSchema = z.object({
  nilaiRubriks: z
    .array(skorKomponenItemSchema)
    .min(1, "Skor komponen rubrik wajib disertakan.")
    .refine(
      (items) =>
        new Set(items.map((item) => item.komponenRubrikId)).size ===
        items.length,
      {
        message:
          "Terdapat duplikasi komponen rubrik dalam satu pengiriman nilai.",
      },
    ),
  catatanDosenPengampu: z
    .string()
    .trim()
    .max(2000, "Catatan evaluasi dosen pengampu maksimal 2000 karakter.")
    .nullable()
    .optional(),
});

export const hasilKonversiQuerySchema = z.object({
  semesterId: z.string().uuid("ID periode semester tidak sah.").optional(),
  pendataanId: z.string().uuid("ID pendataan magang tidak sah.").optional(),
});

export type PenilaiansListQueryInput = z.input<typeof penilaiansListQuerySchema>;
export type ParsedPenilaiansListQuery = z.output<
  typeof penilaiansListQuerySchema
>;
export type UpsertPenilaianRubrikInput = z.input<
  typeof upsertPenilaianRubrikSchema
>;
export type ParsedUpsertPenilaianRubrik = z.output<
  typeof upsertPenilaianRubrikSchema
>;
export type HasilKonversiQueryInput = z.infer<typeof hasilKonversiQuerySchema>;

export const TINGKAT_KESESUAIAN_MK = ["SANGAT_SESUAI", "SESUAI"] as const;

export const STATUS_PENILAIAN_KONVERSI = [
  "BELUM_DINILAI",
  "DRAF",
  "DIPUBLIKASIKAN",
] as const;

const optionalScoreSchema = z.coerce
  .number({
    message: "Nilai harus berupa angka.",
  })
  .min(0, "Nilai minimal 0.")
  .max(100, "Nilai maksimal 100.")
  .optional()
  .nullable();

/** Skema validasi skor per komponen rubrik mata kuliah. */
export const nilaiRubrikItemSchema = z.object({
  komponenRubrikId: z.string().uuid("ID komponen rubrik tidak valid."),
  skor: z.coerce
    .number({
      message: "Skor rubrik harus berupa angka.",
    })
    .min(0, "Skor rubrik minimal 0.")
    .max(100, "Skor rubrik maksimal 100."),
});

/** Skema validasi penilaian konversi mata kuliah oleh dosen pengampu. */
export const penilaianKonversiSchema = z
  .object({
    pendataanId: z.string().uuid("ID pendataan magang tidak valid."),
    matakuliahId: z.string().uuid("ID mata kuliah tidak valid."),
    sksKonversi: z.coerce
      .number({
        message: "SKS konversi harus berupa angka.",
      })
      .int("SKS konversi harus berupa bilangan bulat.")
      .min(1, "SKS konversi minimal 1.")
      .max(24, "SKS konversi maksimal 24."),
    tingkatKesesuaian: z
      .enum(TINGKAT_KESESUAIAN_MK, {
        message: "Tingkat kesesuaian mata kuliah tidak valid.",
      })
      .default("SESUAI"),
    nilaiInstansiRef: optionalScoreSchema,
    nilaiDosen: optionalScoreSchema,
    nilaiAkhir: optionalScoreSchema,
    nilaiHuruf: z
      .string()
      .trim()
      .max(3, "Nilai huruf maksimal 3 karakter.")
      .optional()
      .nullable(),
    catatanDosenPengampu: z.string().trim().optional().nullable(),
    statusPenilaian: z
      .enum(STATUS_PENILAIAN_KONVERSI, {
        message: "Status penilaian tidak valid.",
      })
      .default("DRAF"),
    nilaiRubriks: z.array(nilaiRubrikItemSchema).optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (data.statusPenilaian !== "DIPUBLIKASIKAN") {
      return;
    }

    if (data.nilaiDosen === null || data.nilaiDosen === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nilai dosen wajib diisi sebelum publikasi.",
        path: ["nilaiDosen"],
      });
    }

    if (data.nilaiAkhir === null || data.nilaiAkhir === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nilai akhir wajib diisi sebelum publikasi.",
        path: ["nilaiAkhir"],
      });
    }

    if (!data.nilaiHuruf || data.nilaiHuruf.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nilai huruf wajib diisi sebelum publikasi.",
        path: ["nilaiHuruf"],
      });
    }

    if (data.nilaiRubriks.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Minimal satu nilai komponen rubrik wajib diisi sebelum publikasi.",
        path: ["nilaiRubriks"],
      });
    }
  });

export type NilaiRubrikItemInput = z.infer<typeof nilaiRubrikItemSchema>;
export type PenilaianKonversiInput = z.infer<typeof penilaianKonversiSchema>;
