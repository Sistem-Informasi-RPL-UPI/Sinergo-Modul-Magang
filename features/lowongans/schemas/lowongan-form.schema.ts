import { z } from "zod";

export const lowonganFormSchema = z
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
    lokasiModeKerja: z
      .string()
      .trim()
      .min(2, "Lokasi dan mode kerja minimal 2 karakter.")
      .max(100, "Lokasi dan mode kerja maksimal 100 karakter."),
    sumberLowongan: z.enum(["MITRA_KAMPUS", "BINAAN_DOSEN"]),
    kontakInstansi: z
      .string()
      .trim()
      .min(5, "Kontak instansi minimal 5 karakter.")
      .max(150, "Kontak instansi maksimal 150 karakter."),
    deskripsi: z
      .string()
      .trim()
      .min(10, "Deskripsi pekerjaan minimal 10 karakter.")
      .max(5000, "Deskripsi pekerjaan maksimal 5000 karakter."),
    persyaratan: z
      .string()
      .trim()
      .min(10, "Persyaratan pelamar minimal 10 karakter.")
      .max(5000, "Persyaratan pelamar maksimal 5000 karakter."),
    dosenPjId: z.string().optional(),
    statusLowongan: z.enum(["DRAF", "AKTIF", "TUTUP"]),
  })
  .superRefine((data, ctx) => {
    if (
      data.sumberLowongan === "BINAAN_DOSEN" &&
      (!data.dosenPjId || !data.dosenPjId.trim())
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dosenPjId"],
        message:
          "Dosen Penanggung Jawab wajib dipilih untuk lowongan Tawaran Dosen.",
      });
    }
  });

export type LowonganFormValues = z.infer<typeof lowonganFormSchema>;
