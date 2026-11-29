import { z } from "zod";

export const nilaiInstansiFormSchema = z.object({
  nilaiInstansi: z.coerce
    .number({ invalid_type_error: "Nilai instansi wajib berupa angka." })
    .min(0, "Nilai instansi minimal 0.")
    .max(100, "Nilai instansi maksimal 100."),
});

export type NilaiInstansiFormValues = z.infer<typeof nilaiInstansiFormSchema>;
