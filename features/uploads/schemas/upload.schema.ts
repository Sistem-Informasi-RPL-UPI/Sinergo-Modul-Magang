import { z } from "zod";

export const uploadCategorySchema = z.enum([
  "loa-awal",
  "logbook-bukti",
  "berkas-akhir",
  "berkas-akhir-video",
  "logo-instansi",
  "poster-lowongan",
  "dokumen-sk",
  "panduan-berkas",
]);

export type UploadCategoryInput = z.infer<typeof uploadCategorySchema>;
