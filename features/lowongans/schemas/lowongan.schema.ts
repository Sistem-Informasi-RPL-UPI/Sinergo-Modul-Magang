import { z } from "zod";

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
