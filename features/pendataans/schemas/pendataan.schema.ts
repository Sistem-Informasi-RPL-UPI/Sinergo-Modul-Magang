import { z } from "zod";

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
