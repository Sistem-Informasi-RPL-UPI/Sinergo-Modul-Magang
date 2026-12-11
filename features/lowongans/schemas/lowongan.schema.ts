import { z } from "zod";

const LOGO_URL_REGEX =
  /^(https?:\/\/[^\s]+|\/api\/uploads\/logo-instansi\/[0-9a-f-]{36}\.(jpg|png|webp))$/i;

const POSTER_URL_REGEX =
  /^(https?:\/\/[^\s]+|\/api\/uploads\/poster-lowongan\/[0-9a-f-]{36}\.(jpg|png|webp))$/i;

const HTTP_URL_REGEX = /^https?:\/\/[^\s]+$/i;

const nullableDateSchema = z
  .union([z.string().trim(), z.null()])
  .transform((val, ctx) => {
    if (val === null || val === "") {
      return null;
    }
    const parsed = new Date(val);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Format batas tanggal tidak sah (gunakan YYYY-MM-DD).",
      });
      return z.NEVER;
    }
    return parsed;
  });

const nullableLogoUrlSchema = z
  .union([z.string().trim().max(255), z.null()])
  .transform((val, ctx) => {
    if (val === null || val === "") {
      return null;
    }
    if (!LOGO_URL_REGEX.test(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "URL logo wajib berupa tautan http(s) atau hasil unggahan /api/uploads/logo-instansi.",
      });
      return z.NEVER;
    }
    return val;
  });

const nullablePosterUrlSchema = z
  .union([z.string().trim().max(255), z.null()])
  .transform((val, ctx) => {
    if (val === null || val === "") {
      return null;
    }
    if (!POSTER_URL_REGEX.test(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "URL poster wajib berupa tautan http(s) atau hasil unggahan /api/uploads/poster-lowongan.",
      });
      return z.NEVER;
    }
    return val;
  });

const nullableTautanPendaftaranSchema = z
  .union([z.string().trim().max(500), z.null()])
  .transform((val, ctx) => {
    if (val === null || val === "") {
      return null;
    }
    if (!HTTP_URL_REGEX.test(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tautan pendaftaran wajib diawali http:// atau https://.",
      });
      return z.NEVER;
    }
    return val;
  });

const nullableDosenPjSchema = z
  .union([z.string().trim(), z.null()])
  .transform((val, ctx) => {
    if (val === null || val === "") {
      return null;
    }
    const check = z.string().uuid().safeParse(val);
    if (!check.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "ID Dosen Penanggung Jawab tidak sah.",
      });
      return z.NEVER;
    }
    return check.data;
  });

export const lowonganIdParamSchema = z.object({
  id: z.string().uuid("ID lowongan magang tidak sah."),
});

export const lowongansQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  sumber: z.enum(["MITRA_KAMPUS", "BINAAN_DOSEN"]).optional(),
  status: z.enum(["DRAF", "AKTIF", "TUTUP"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const VALID_MODE_KERJA_LABELS: Readonly<Record<string, string>> = {
  hybrid: "Hybrid",
  "on-site": "On-site",
  onsite: "On-site",
  remote: "Remote",
  fleksibel: "Fleksibel",
};

const lokasiModeKerjaSchema = z
  .string()
  .trim()
  .min(4, "Lokasi dan mode kerja wajib diisi.")
  .max(100, "Lokasi dan mode kerja maksimal 100 karakter.")
  .transform((val, ctx) => {
    const normalized = val.replace(/\s*[·]\s*/g, " - ");
    const dashIdx = normalized.indexOf(" - ");
    if (dashIdx === -1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Format Lokasi & mode kerja wajib berupa "Lokasi - Mode Kerja" (contoh: "Bandung - Hybrid").',
      });
      return z.NEVER;
    }

    const lokasi = normalized.slice(0, dashIdx).trim();
    const rawMode = normalized.slice(dashIdx + 3).trim().toLowerCase();
    const canonicalMode = VALID_MODE_KERJA_LABELS[rawMode];

    if (lokasi.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nama lokasi wajib diisi minimal 2 karakter sebelum tanda '-'.",
      });
      return z.NEVER;
    }

    if (!canonicalMode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Mode kerja wajib dipilih sesuai standar kegiatan (Hybrid, On-site, Remote, atau Fleksibel).",
      });
      return z.NEVER;
    }

    return `${lokasi} - ${canonicalMode}`;
  });

export const createLowonganSchema = z
  .object({
    judulLowongan: z
      .string()
      .trim()
      .min(3, "Judul lowongan minimal 3 karakter.")
      .max(150, "Judul lowongan maksimal 150 karakter."),
    namaInstansi: z
      .string()
      .trim()
      .min(2, "Nama instansi minimal 2 karakter.")
      .max(150, "Nama instansi maksimal 150 karakter."),
    posisiBidang: z
      .string()
      .trim()
      .min(2, "Posisi atau bidang kerja minimal 2 karakter.")
      .max(100, "Posisi atau bidang kerja maksimal 100 karakter."),
    lokasiModeKerja: lokasiModeKerjaSchema,
    sumberLowongan: z.enum(["MITRA_KAMPUS", "BINAAN_DOSEN"]),
    dosenPjId: nullableDosenPjSchema.optional(),
    kontakInstansi: z
      .string()
      .trim()
      .min(5, "Kontak instansi minimal 5 karakter (email, tautan, atau telepon).")
      .max(150, "Kontak instansi maksimal 150 karakter."),
    deskripsi: z
      .string()
      .trim()
      .min(10, "Deskripsi pekerjaan minimal 10 karakter.")
      .max(5000, "Deskripsi pekerjaan maksimal 5000 karakter."),
    persyaratan: z
      .string()
      .trim()
      .min(10, "Persyaratan minimal 10 karakter.")
      .max(5000, "Persyaratan maksimal 5000 karakter."),
    logoUrl: nullableLogoUrlSchema.optional(),
    posterUrl: nullablePosterUrlSchema.optional(),
    tautanPendaftaran: nullableTautanPendaftaranSchema.optional(),
    batasTanggal: nullableDateSchema.optional(),
    statusLowongan: z.enum(["DRAF", "AKTIF"]).default("DRAF"),
  })
  .superRefine((data, ctx) => {
    if (data.sumberLowongan === "BINAAN_DOSEN" && !data.dosenPjId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dosenPjId"],
        message:
          "Dosen Penanggung Jawab wajib dipilih untuk lowongan Tawaran Dosen.",
      });
    }
  })
  .transform((data) => ({
    ...data,
    dosenPjId: data.sumberLowongan === "MITRA_KAMPUS" ? null : data.dosenPjId,
  }));

export const updateLowonganSchema = z
  .object({
    judulLowongan: z.string().trim().min(3).max(150).optional(),
    namaInstansi: z.string().trim().min(2).max(150).optional(),
    posisiBidang: z.string().trim().min(2).max(100).optional(),
    lokasiModeKerja: lokasiModeKerjaSchema.optional(),
    sumberLowongan: z.enum(["MITRA_KAMPUS", "BINAAN_DOSEN"]).optional(),
    dosenPjId: nullableDosenPjSchema.optional(),
    kontakInstansi: z.string().trim().min(5).max(150).optional(),
    deskripsi: z.string().trim().min(10).max(5000).optional(),
    persyaratan: z.string().trim().min(10).max(5000).optional(),
    logoUrl: nullableLogoUrlSchema.optional(),
    posterUrl: nullablePosterUrlSchema.optional(),
    tautanPendaftaran: nullableTautanPendaftaranSchema.optional(),
    batasTanggal: nullableDateSchema.optional(),
    statusLowongan: z.enum(["DRAF", "AKTIF", "TUTUP"]).optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: "Minimal satu atribut perubahan wajib dikirimkan.",
  })
  .transform((data) => ({
    ...data,
    ...(data.sumberLowongan === "MITRA_KAMPUS" ? { dosenPjId: null } : {}),
  }));

export const analitikMbkmQuerySchema = z.object({
  semesterId: z.string().uuid("ID periode semester tidak sah.").optional(),
});

export type LowongansQueryInput = z.input<typeof lowongansQuerySchema>;
export type ParsedLowongansQuery = z.output<typeof lowongansQuerySchema>;
export type CreateLowonganInput = z.input<typeof createLowonganSchema>;
export type ParsedCreateLowongan = z.output<typeof createLowonganSchema>;
export type UpdateLowonganInput = z.input<typeof updateLowonganSchema>;
export type ParsedUpdateLowongan = z.output<typeof updateLowonganSchema>;
export type AnalitikMbkmQueryInput = z.infer<typeof analitikMbkmQuerySchema>;

export const SUMBER_LOWONGAN = ["MITRA_KAMPUS", "BINAAN_DOSEN"] as const;

export const STATUS_LOWONGAN = ["DRAF", "AKTIF", "TUTUP"] as const;

/** Skema validasi input pembuatan atau pembaruan lowongan magang. */
export const lowonganMagangSchema = z.object({
  dosenPjId: z
    .string()
    .uuid("ID dosen penanggung jawab tidak valid.")
    .optional()
    .nullable(),
  judulLowongan: z
    .string()
    .trim()
    .min(1, "Judul lowongan wajib diisi.")
    .max(150, "Judul lowongan maksimal 150 karakter."),
  namaInstansi: z
    .string()
    .trim()
    .min(1, "Nama instansi wajib diisi.")
    .max(150, "Nama instansi maksimal 150 karakter."),
  posisiBidang: z
    .string()
    .trim()
    .min(1, "Posisi atau bidang wajib diisi.")
    .max(100, "Posisi atau bidang maksimal 100 karakter."),
  lokasiModeKerja: z
    .string()
    .trim()
    .min(1, "Lokasi dan mode kerja wajib diisi.")
    .max(100, "Lokasi dan mode kerja maksimal 100 karakter."),
  sumberLowongan: z
    .enum(SUMBER_LOWONGAN, {
      message: "Sumber lowongan tidak valid.",
    })
    .default("MITRA_KAMPUS"),
  kontakInstansi: z
    .string()
    .trim()
    .min(1, "Kontak instansi wajib diisi.")
    .max(150, "Kontak instansi maksimal 150 karakter."),
  deskripsi: z.string().trim().min(1, "Deskripsi lowongan wajib diisi."),
  persyaratan: z.string().trim().min(1, "Persyaratan lowongan wajib diisi."),
  logoUrl: z
    .string()
    .trim()
    .max(255, "URL logo maksimal 255 karakter.")
    .optional()
    .nullable(),
  posterUrl: z
    .string()
    .trim()
    .max(255, "URL poster maksimal 255 karakter.")
    .optional()
    .nullable(),
  tautanPendaftaran: z
    .string()
    .trim()
    .max(500, "Tautan pendaftaran maksimal 500 karakter.")
    .refine(
      (val) => val === "" || HTTP_URL_REGEX.test(val),
      "Tautan pendaftaran wajib diawali http:// atau https://.",
    )
    .optional()
    .nullable(),
  statusLowongan: z
    .enum(STATUS_LOWONGAN, {
      message: "Status lowongan tidak valid.",
    })
    .default("DRAF"),
  batasTanggal: z.coerce
    .date({
      message: "Batas tanggal lowongan tidak valid.",
    })
    .optional()
    .nullable(),
});

export type LowonganMagangInput = z.infer<typeof lowonganMagangSchema>;
