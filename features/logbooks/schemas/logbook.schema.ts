import { z } from "zod";

const FOTO_BUKTI_URL_REGEX =
  /^(https?:\/\/[^\s]+|\/api\/uploads\/logbook-bukti\/[0-9a-f-]{36}\.(jpg|png))$/i;

const canonicalDateSchema = z
  .string()
  .trim()
  .min(1, "Tanggal kegiatan wajib diisi.")
  .transform((val, ctx) => {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(val);
    const parsed = match
      ? new Date(`${match[1]}T00:00:00.000Z`)
      : new Date(val);

    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Format tanggal kegiatan tidak sah (gunakan YYYY-MM-DD).",
      });
      return z.NEVER;
    }

    const yyyyMmDd = parsed.toISOString().slice(0, 10);
    return new Date(`${yyyyMmDd}T00:00:00.000Z`);
  });

const fotoBuktiUrlSchema = z
  .string()
  .trim()
  .min(1, "Foto bukti kegiatan wajib diunggah.")
  .max(255, "URL foto bukti terlalu panjang.")
  .refine((val) => FOTO_BUKTI_URL_REGEX.test(val), {
    message:
      "URL foto bukti wajib berasal dari /api/uploads/logbook-bukti atau tautan gambar http(s) yang sah.",
  });

export const logbookIdParamSchema = z.object({
  id: z.string().uuid("ID catatan logbook tidak sah."),
});

export const logbooksQuerySchema = z.object({
  semesterId: z.string().uuid("ID periode semester tidak sah.").optional(),
  pendataanId: z.string().uuid("ID pendataan magang tidak sah.").optional(),
  jenisCatatan: z.enum(["MINGGUAN", "REKAP_BULANAN"]).optional(),
  statusValidasi: z
    .enum(["MENUNGGU_VALIDASI", "TERVALIDASI", "PERLU_REVISI"])
    .optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createLogbookSchema = z.object({
  jenisCatatan: z.enum(["MINGGUAN", "REKAP_BULANAN"]).default("MINGGUAN"),
  tanggal: canonicalDateSchema,
  mingguKe: z.coerce
    .number()
    .int("Minggu/Bulan ke- wajib berupa bilangan bulat.")
    .min(1, "Minggu/Bulan ke- minimal 1.")
    .max(53, "Minggu/Bulan ke- maksimal 53."),
  deskripsiKegiatan: z
    .string()
    .trim()
    .min(20, "Deskripsi kegiatan minimal 20 karakter.")
    .max(5000, "Deskripsi kegiatan maksimal 5000 karakter."),
  fotoBuktiUrl: fotoBuktiUrlSchema,
  namaFileBukti: z
    .string()
    .trim()
    .min(1, "Nama berkas foto bukti wajib disertakan.")
    .max(150, "Nama berkas foto bukti maksimal 150 karakter."),
});

export const updateLogbookSchema = z
  .object({
    jenisCatatan: z.enum(["MINGGUAN", "REKAP_BULANAN"]).optional(),
    tanggal: canonicalDateSchema.optional(),
    mingguKe: z.coerce.number().int().min(1).max(53).optional(),
    deskripsiKegiatan: z.string().trim().min(20).max(5000).optional(),
    fotoBuktiUrl: fotoBuktiUrlSchema.optional(),
    namaFileBukti: z.string().trim().min(1).max(150).optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: "Minimal satu atribut perubahan logbook wajib dikirimkan.",
  });

export const validasiLogbookDecisionSchema = z.discriminatedUnion(
  "statusValidasi",
  [
    z.object({
      statusValidasi: z.literal("TERVALIDASI"),
      catatanPembimbing: z
        .string()
        .trim()
        .max(2000, "Catatan pembimbing maksimal 2000 karakter.")
        .nullable()
        .optional(),
    }),
    z.object({
      statusValidasi: z.literal("PERLU_REVISI"),
      catatanPembimbing: z
        .string()
        .trim()
        .min(5, "Catatan perbaikan wajib diisi minimal 5 karakter.")
        .max(2000, "Catatan pembimbing maksimal 2000 karakter."),
    }),
  ],
);

export type LogbooksQueryInput = z.input<typeof logbooksQuerySchema>;
export type ParsedLogbooksQuery = z.output<typeof logbooksQuerySchema>;
export type CreateLogbookInput = z.input<typeof createLogbookSchema>;
export type ParsedCreateLogbook = z.output<typeof createLogbookSchema>;
export type UpdateLogbookInput = z.input<typeof updateLogbookSchema>;
export type ParsedUpdateLogbook = z.output<typeof updateLogbookSchema>;
export type ValidasiLogbookDecisionInput = z.infer<
  typeof validasiLogbookDecisionSchema
>;

export const JENIS_CATATAN_LOGBOOK = ["MINGGUAN", "REKAP_BULANAN"] as const;

export const STATUS_VALIDASI_LOGBOOK = [
  "MENUNGGU_VALIDASI",
  "TERVALIDASI",
  "PERLU_REVISI",
] as const;

/** Skema validasi input pencatatan logbook kegiatan magang mahasiswa. */
export const logbookSchema = z.object({
  pendataanId: z.string().uuid("ID pendataan magang tidak valid."),
  jenisCatatan: z
    .enum(JENIS_CATATAN_LOGBOOK, {
      message: "Jenis catatan logbook tidak valid.",
    })
    .default("MINGGUAN"),
  tanggal: z.coerce.date({
    message: "Tanggal logbook tidak valid.",
  }),
  mingguKe: z.coerce
    .number({
      message: "Minggu ke harus berupa angka.",
    })
    .int("Minggu ke harus berupa bilangan bulat.")
    .min(1, "Minggu ke minimal 1.")
    .max(52, "Minggu ke maksimal 52."),
  deskripsiKegiatan: z
    .string()
    .trim()
    .min(1, "Deskripsi kegiatan wajib diisi."),
  fotoBuktiUrl: z
    .string()
    .trim()
    .min(1, "URL foto bukti wajib diisi.")
    .max(255, "URL foto bukti maksimal 255 karakter."),
  namaFileBukti: z
    .string()
    .trim()
    .min(1, "Nama file bukti wajib diisi.")
    .max(150, "Nama file bukti maksimal 150 karakter."),
});

/** Skema validasi keputusan dosen pembimbing terhadap catatan logbook. */
export const validasiLogbookSchema = z
  .object({
    statusValidasi: z.enum(["TERVALIDASI", "PERLU_REVISI"], {
      message: "Status validasi harus TERVALIDASI atau PERLU_REVISI.",
    }),
    catatanPembimbing: z.string().trim().optional().nullable(),
  })
  .refine(
    (data) =>
      data.statusValidasi !== "PERLU_REVISI" ||
      Boolean(data.catatanPembimbing && data.catatanPembimbing.length > 0),
    {
      message: "Catatan pembimbing wajib diisi saat meminta revisi logbook.",
      path: ["catatanPembimbing"],
    },
  );

export type LogbookInput = z.infer<typeof logbookSchema>;
export type ValidasiLogbookInput = z.infer<typeof validasiLogbookSchema>;
