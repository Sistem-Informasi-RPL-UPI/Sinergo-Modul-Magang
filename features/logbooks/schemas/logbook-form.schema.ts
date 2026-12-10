import { z } from "zod";

const FOTO_BUKTI_URL_REGEX =
  /^(https?:\/\/[^\s]+|\/api\/uploads\/logbook-bukti\/[0-9a-f-]{36}\.(jpg|png))$/i;

export const logbookFormSchema = z.object({
  jenisCatatan: z.enum(["MINGGUAN", "REKAP_BULANAN"]),
  tanggal: z.string().trim().min(1, "Tanggal kegiatan wajib diisi."),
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
  fotoBuktiUrl: z
    .string()
    .trim()
    .min(1, "Foto bukti kegiatan wajib diunggah.")
    .refine((val) => FOTO_BUKTI_URL_REGEX.test(val), {
      message: "Berkas foto bukti belum valid. Silakan unggah ulang.",
    }),
  namaFileBukti: z.string().trim().min(1, "Nama berkas bukti wajib tersedia."),
});

export type LogbookFormValues = z.infer<typeof logbookFormSchema>;
