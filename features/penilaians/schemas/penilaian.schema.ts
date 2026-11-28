import { z } from "zod";

export const konversiIdParamSchema = z.object({
  konversiId: z
    .string()
    .uuid("ID pengajuan konversi mata kuliah tidak sah."),
});

export const penilaiansListQuerySchema = z.object({
  matakuliahId: z.string().uuid("ID mata kuliah tidak sah.").optional(),
  semesterId: z.string().uuid("ID periode semester tidak sah.").optional(),
  status: z.enum(["BELUM_DINILAI", "DRAF", "DIPUBLIKASIKAN"]).optional(),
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
