import { z } from "zod";

const LOA_FILE_URL_REGEX =
  /^(https?:\/\/[^\s]+|\/api\/uploads\/loa-awal\/[0-9a-f-]{36}\.(pdf|jpg|png))$/i;

const dateInputSchema = z
  .string()
  .trim()
  .min(1, "Tanggal wajib diisi.")
  .transform((val, ctx) => {
    const parsed = new Date(val);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Format tanggal tidak sah (gunakan YYYY-MM-DD).",
      });
      return z.NEVER;
    }
    return parsed;
  });

const loaFileUrlSchema = z
  .string()
  .trim()
  .min(1, "Berkas Letter of Acceptance (LOA) wajib diunggah.")
  .max(255, "URL berkas LOA terlalu panjang.")
  .refine((val) => LOA_FILE_URL_REGEX.test(val), {
    message:
      "URL berkas LOA wajib berupa hasil unggahan /api/uploads/loa-awal atau tautan http(s) yang sah.",
  });

const pendataanCoreObjectSchema = z.object({
  semesterId: z.string().uuid("ID periode semester tidak sah.").optional(),
  namaInstansi: z
    .string()
    .trim()
    .min(3, "Nama instansi minimal 3 karakter.")
    .max(150, "Nama instansi maksimal 150 karakter."),
  posisi: z
    .string()
    .trim()
    .min(3, "Posisi magang minimal 3 karakter.")
    .max(100, "Posisi magang maksimal 100 karakter."),
  alamatInstansi: z
    .string()
    .trim()
    .min(10, "Alamat lengkap instansi minimal 10 karakter.")
    .max(2000, "Alamat instansi maksimal 2000 karakter."),
  kontakInstansi: z
    .string()
    .trim()
    .min(5, "Kontak instansi minimal 5 karakter (email atau nomor telepon HRD/mentor).")
    .max(150, "Kontak instansi maksimal 150 karakter."),
  pembimbingLapangan: z
    .union([
      z.string().trim().max(150, "Nama pembimbing lapangan maksimal 150 karakter."),
      z.null(),
    ])
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  jenisProgram: z.enum([
    "MSIB",
    "SI",
    "PMM",
    "KM",
    "IISMA",
    "WMK",
    "PM",
    "MM",
    "RISET",
  ]),
  dosenPembimbingNama: z
    .string()
    .trim()
    .min(3, "Nama Dosen Pembimbing (Dosen Wali) minimal 3 karakter.")
    .max(150, "Nama Dosen Pembimbing maksimal 150 karakter."),
  dosenPembimbingId: z.string().uuid().optional().nullable(),
  modeKegiatan: z.enum(["HYBRID", "ONSITE", "REMOTE", "FLEKSIBEL"]),
  tanggalMulai: dateInputSchema,
  tanggalSelesai: dateInputSchema,
  fileLoaAwalUrl: loaFileUrlSchema,
  fileLoaAwalNama: z
    .string()
    .trim()
    .min(1, "Nama asli berkas LOA wajib disertakan.")
    .max(150, "Nama berkas LOA maksimal 150 karakter."),
});

const draftMatakuliahIdsSchema = z
  .array(z.string().uuid("ID mata kuliah konversi tidak sah."))
  .max(12, "Maksimal 12 mata kuliah konversi dalam satu periode.")
  .optional()
  .default([]);

const requiredMatakuliahIdsSchema = z
  .array(z.string().uuid("ID mata kuliah konversi tidak sah."))
  .min(1, "Pilih minimal 1 mata kuliah konversi.")
  .max(12, "Maksimal 12 mata kuliah konversi dalam satu periode.");

function validatePeriodAndUniqueCourses(
  data: {
    tanggalMulai: Date;
    tanggalSelesai: Date;
    matakuliahIds: string[];
  },
  ctx: z.RefinementCtx,
): void {
  if (data.tanggalSelesai.getTime() <= data.tanggalMulai.getTime()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["tanggalSelesai"],
      message: "Tanggal selesai kegiatan wajib setelah tanggal mulai.",
    });
  }

  const uniqueMkIds = new Set(data.matakuliahIds);
  if (uniqueMkIds.size !== data.matakuliahIds.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["matakuliahIds"],
      message: "Tidak boleh memilih mata kuliah konversi yang sama lebih dari satu kali.",
    });
  }
}

export const savePendataanDraftSchema = pendataanCoreObjectSchema
  .extend({
    matakuliahIds: draftMatakuliahIdsSchema,
    pernyataanBenar: z.boolean().optional().default(false),
  })
  .superRefine(validatePeriodAndUniqueCourses);

export const submitPendataanSchema = pendataanCoreObjectSchema
  .extend({
    matakuliahIds: requiredMatakuliahIdsSchema,
    pernyataanBenar: z.literal(true, {
      errorMap: () => ({
        message:
          "Anda wajib mencentang pernyataan keabsahan data sebelum mengirim pendataan.",
      }),
    }),
  })
  .superRefine(validatePeriodAndUniqueCourses);

export const pendataanOwnQuerySchema = z.object({
  semesterId: z.string().uuid("ID periode semester tidak sah.").optional(),
});

export const pendataanIdParamSchema = z.object({
  id: z.string().uuid("ID pendataan magang tidak sah."),
});

export const rekapPendataansQuerySchema = z.object({
  semesterId: z.string().uuid("ID periode semester tidak sah.").optional(),
  status: z
    .enum(["DRAF", "MENUNGGU", "PERLU_REVISI", "TERVERIFIKASI"])
    .optional(),
  jenisProgram: z
    .enum(["MSIB", "SI", "PMM", "KM", "IISMA", "WMK", "PM", "MM", "RISET"])
    .optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(15),
});

export const kesesuaianMkItemSchema = z.object({
  konversiMkId: z.string().uuid("ID konversi mata kuliah tidak sah."),
  tingkatKesesuaian: z.enum(["SANGAT_SESUAI", "SESUAI"]),
});

export const verifikasiPendataanDecisionSchema = z.discriminatedUnion(
  "statusPendataan",
  [
    z.object({
      statusPendataan: z.literal("TERVERIFIKASI"),
      kesesuaianMks: z.array(kesesuaianMkItemSchema).optional(),
    }),
    z.object({
      statusPendataan: z.literal("PERLU_REVISI"),
      catatanRevisi: z
        .string()
        .trim()
        .min(
          10,
          "Catatan revisi minimal 10 karakter agar mahasiswa memahami bagian yang harus diperbaiki.",
        )
        .max(2000, "Catatan revisi maksimal 2000 karakter."),
    }),
  ],
);

export type SavePendataanDraftInput = z.input<typeof savePendataanDraftSchema>;
export type ParsedSavePendataanDraft = z.output<typeof savePendataanDraftSchema>;
export type SubmitPendataanInput = z.input<typeof submitPendataanSchema>;
export type ParsedSubmitPendataan = z.output<typeof submitPendataanSchema>;
export type PendataanOwnQueryInput = z.infer<typeof pendataanOwnQuerySchema>;
export type RekapPendataansQueryInput = z.input<typeof rekapPendataansQuerySchema>;
export type ParsedRekapPendataansQuery = z.output<typeof rekapPendataansQuerySchema>;
export type VerifikasiPendataanDecisionInput = z.infer<
  typeof verifikasiPendataanDecisionSchema
>;

export const JENIS_PROGRAM_MBKM = [
  "MSIB",
  "SI",
  "PMM",
  "KM",
  "IISMA",
  "WMK",
  "PM",
  "MM",
  "RISET",
] as const;

export const MODE_KEGIATAN = [
  "HYBRID",
  "ONSITE",
  "REMOTE",
  "FLEKSIBEL",
] as const;

/** Skema validasi input pengajuan pendataan magang/MBKM mahasiswa. */
export const pendataanMagangSchema = z
  .object({
    semesterId: z.string().uuid("ID periode semester tidak valid."),
    dosenPembimbingId: z.string().uuid("ID dosen pembimbing tidak valid."),
    namaInstansi: z
      .string()
      .trim()
      .min(1, "Nama instansi wajib diisi.")
      .max(150, "Nama instansi maksimal 150 karakter."),
    alamatInstansi: z.string().trim().min(1, "Alamat instansi wajib diisi."),
    kontakInstansi: z
      .string()
      .trim()
      .min(1, "Kontak instansi wajib diisi.")
      .max(150, "Kontak instansi maksimal 150 karakter."),
    posisi: z
      .string()
      .trim()
      .min(1, "Posisi magang wajib diisi.")
      .max(100, "Posisi magang maksimal 100 karakter."),
    jenisProgram: z.enum(JENIS_PROGRAM_MBKM, {
      message: "Jenis program MBKM tidak valid.",
    }),
    modeKegiatan: z
      .enum(MODE_KEGIATAN, {
        message: "Mode kegiatan tidak valid.",
      })
      .default("HYBRID"),
    tanggalMulai: z.coerce.date({
      message: "Tanggal mulai tidak valid.",
    }),
    tanggalSelesai: z.coerce.date({
      message: "Tanggal selesai tidak valid.",
    }),
    fileLoaAwalUrl: z
      .string()
      .trim()
      .min(1, "URL berkas LOA awal wajib diisi.")
      .max(255, "URL berkas LOA awal maksimal 255 karakter."),
    fileLoaAwalNama: z
      .string()
      .trim()
      .min(1, "Nama berkas LOA awal wajib diisi.")
      .max(150, "Nama berkas LOA awal maksimal 150 karakter."),
    pernyataanBenar: z
      .boolean()
      .refine((value) => value === true, {
        message: "Pernyataan kebenaran data wajib disetujui.",
      }),
  })
  .refine((data) => data.tanggalSelesai >= data.tanggalMulai, {
    message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.",
    path: ["tanggalSelesai"],
  });

export type PendataanMagangInput = z.infer<typeof pendataanMagangSchema>;
