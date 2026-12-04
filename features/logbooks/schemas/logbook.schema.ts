import { z } from "zod";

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
