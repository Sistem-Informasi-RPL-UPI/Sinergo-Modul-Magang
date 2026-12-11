import { z } from "zod";

const LOA_URL_REGEX =
  /^(https?:\/\/[^\s]+|\/api\/uploads\/loa-awal\/[0-9a-f-]{36}\.(pdf|jpg|png))$/i;

export const pendataanWizardFormSchema = z
  .object({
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
      .min(5, "Kontak instansi minimal 5 karakter (email atau nomor telepon).")
      .max(150, "Kontak instansi maksimal 150 karakter."),
    pembimbingLapangan: z
      .string()
      .trim()
      .max(150, "Nama pembimbing lapangan maksimal 150 karakter.")
      .optional(),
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
    modeKegiatan: z.enum(["HYBRID", "ONSITE", "REMOTE", "FLEKSIBEL"]),
    tanggalMulai: z
      .string()
      .trim()
      .min(1, "Tanggal mulai wajib diisi."),
    tanggalSelesai: z
      .string()
      .trim()
      .min(1, "Tanggal selesai wajib diisi."),
    fileLoaAwalUrl: z
      .string()
      .trim()
      .min(1, "Berkas Letter of Acceptance (LOA) wajib diunggah.")
      .refine((val) => LOA_URL_REGEX.test(val), {
        message: "Berkas LOA belum valid. Silakan unggah ulang.",
      }),
    fileLoaAwalNama: z
      .string()
      .trim()
      .min(1, "Nama berkas LOA wajib tersedia."),
    matakuliahIds: z
      .array(z.string().uuid())
      .min(1, "Pilih minimal 1 mata kuliah konversi.")
      .max(12, "Maksimal 12 mata kuliah konversi."),
    pernyataanBenar: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.tanggalMulai && data.tanggalSelesai) {
      const startMs = Date.parse(data.tanggalMulai);
      const endMs = Date.parse(data.tanggalSelesai);
      if (Number.isNaN(startMs)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["tanggalMulai"],
          message: "Format tanggal mulai tidak sah.",
        });
      }
      if (Number.isNaN(endMs)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["tanggalSelesai"],
          message: "Format tanggal selesai tidak sah.",
        });
      }
      if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs <= startMs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["tanggalSelesai"],
          message: "Tanggal selesai wajib setelah tanggal mulai.",
        });
      }
    }
  });

export type PendataanWizardFormValues = z.infer<
  typeof pendataanWizardFormSchema
>;
