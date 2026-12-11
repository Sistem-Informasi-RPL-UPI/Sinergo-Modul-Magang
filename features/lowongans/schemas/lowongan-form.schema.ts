import type { ModeKegiatan } from "@prisma/client";
import { z } from "zod";
import {
  getModeKegiatanLabel,
  MODE_KEGIATAN_OPTIONS,
} from "@/features/pendataans/components/program-mbkm-options";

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
    lokasiKota: z
      .string()
      .trim()
      .min(2, "Tulis nama lokasi terlebih dahulu (minimal 2 karakter).")
      .max(75, "Nama lokasi maksimal 75 karakter."),
    modeKerja: z.enum(["HYBRID", "ONSITE", "REMOTE", "FLEKSIBEL"], {
      errorMap: () => ({
        message: "Pilih mode kerja setelah mengisi lokasi.",
      }),
    }),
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
      .min(10, "Persyaratan minimal 10 karakter.")
      .max(5000, "Persyaratan maksimal 5000 karakter."),
    logoUrl: z.string().trim().max(255).optional(),
    posterUrl: z.string().trim().max(255).optional(),
    tautanPendaftaran: z
      .string()
      .trim()
      .max(500, "Tautan pendaftaran maksimal 500 karakter.")
      .refine(
        (val) => val === "" || /^https?:\/\/[^\s]+$/i.test(val),
        "Tautan pendaftaran wajib diawali http:// atau https://.",
      )
      .optional(),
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

export function formatLokasiModeKerja(
  lokasiKota: string,
  modeKerja: ModeKegiatan,
): string {
  return `${lokasiKota.trim()} - ${getModeKegiatanLabel(modeKerja)}`;
}

export function parseLokasiModeKerja(raw: string): {
  lokasiKota: string;
  modeKerja: ModeKegiatan;
} {
  const cleaned = raw.trim().replace(/\s*[·]\s*/g, " - ");
  const dashIdx = cleaned.indexOf(" - ");

  if (dashIdx === -1) {
    const matchedOnlyMode = MODE_KEGIATAN_OPTIONS.find(
      (opt) => opt.label.toLowerCase() === cleaned.toLowerCase(),
    );
    if (matchedOnlyMode) {
      return { lokasiKota: "", modeKerja: matchedOnlyMode.value };
    }
    return { lokasiKota: cleaned, modeKerja: "HYBRID" };
  }

  const lokasiKota = cleaned.slice(0, dashIdx).trim();
  const modeLabel = cleaned.slice(dashIdx + 3).trim().toLowerCase();
  const matched = MODE_KEGIATAN_OPTIONS.find(
    (opt) =>
      opt.label.toLowerCase() === modeLabel ||
      (opt.value === "ONSITE" && modeLabel === "onsite"),
  );

  return {
    lokasiKota,
    modeKerja: matched?.value ?? "HYBRID",
  };
}
