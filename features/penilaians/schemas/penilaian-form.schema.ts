import { z } from "zod";

export const penilaianFormSchema = z.object({
  nilaiRubriks: z
    .array(
      z.object({
        komponenRubrikId: z.string(),
        skor: z
          .number({ invalid_type_error: "Skor wajib berupa angka." })
          .min(0, "Skor minimal 0.")
          .max(100, "Skor maksimal 100."),
      }),
    )
    .min(1, "Minimal satu komponen rubrik wajib dinilai."),
  catatanDosenPengampu: z
    .string()
    .max(2000, "Catatan maksimal 2000 karakter.")
    .optional(),
});

export type PenilaianFormValues = z.infer<typeof penilaianFormSchema>;
