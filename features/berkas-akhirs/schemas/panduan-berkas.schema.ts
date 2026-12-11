import { z } from "zod";

const noteItemSchema = z
  .string()
  .trim()
  .min(3, "Poin catatan minimal 3 karakter.")
  .max(1500, "Poin catatan maksimal 1500 karakter.");

export const updatePanduanBerkasSchema = z.object({
  judulTranskrip: z
    .string()
    .trim()
    .min(3, "Judul catatan transkrip minimal 3 karakter.")
    .max(200, "Judul catatan transkrip maksimal 200 karakter."),
  catatanTranskrip: z
    .array(noteItemSchema)
    .min(1, "Minimal harus terdapat 1 poin catatan transkrip.")
    .max(15, "Maksimal 15 poin catatan transkrip."),
  judulPks: z
    .string()
    .trim()
    .min(3, "Judul catatan PKS minimal 3 karakter.")
    .max(200, "Judul catatan PKS maksimal 200 karakter."),
  catatanPks: z
    .array(noteItemSchema)
    .min(1, "Minimal harus terdapat 1 poin catatan PKS.")
    .max(15, "Maksimal 15 poin catatan PKS."),
});

export type UpdatePanduanBerkasInput = z.infer<typeof updatePanduanBerkasSchema>;

export interface PanduanBerkasDto {
  judulTranskrip: string;
  catatanTranskrip: string[];
  judulPks: string;
  catatanPks: string[];
  updatedAt: string | null;
}

export const DEFAULT_PANDUAN_BERKAS: PanduanBerkasDto = {
  judulTranskrip: "Catatan Transkrip Nilai dari Instansi / Mentor",
  catatanTranskrip: [
    "Jika Transkrip Nilai sudah tersedia dari tempat MBKM / instansi, silakan langsung diunggah pada slot Transkrip Nilai.",
    "Jika belum tersedia dari instansi, silakan gunakan format Lembar Penilaian Penyelia yang tercantum di dalam Panduan P3NK.",
  ],
  judulPks: "Catatan Dokumen Perjanjian Kerjasama (PKS)",
  catatanPks: [
    "Bagi perusahaan magang yang belum berkenan menandatangani Dokumen Perjanjian Kerjasama, PKS tetap dibuat dahulu oleh mahasiswa namun tidak harus sampai ditandatangani oleh mitra.",
    "Bagi perusahaan magang yang ingin dijajaki oleh Program Studi, silakan lapor ke Program Studi terlebih dahulu dan PKS tetap dibuat dahulu oleh mahasiswa namun tidak harus sampai ditandatangani oleh mitra.",
    "Bagi mahasiswa program Studi Independen, PKS tetap dibuat namun tidak harus sampai ditandatangani oleh mitra.",
    "Dokumen bisa ditandatangani oleh salah satu pihak terlebih dahulu, bisa dari pihak UPI dulu untuk kemudian pihak Perusahaan atau sebaliknya. Jika ada Draft PKS yang ingin ditandatangani Direktur Kampus UPI di Cibiru terlebih dahulu, silakan upload filenya di link berikut ini: https://drive.google.com/drive/folders/1gVKEzZ6DY2hhym7tmpCNDo3WKx7oRWAd?usp=sharing (Maks. Tgl. 11 Desember 2026 untuk pengumpulan draftnya untuk ditandatangani Dir. UPI Cibiru).",
  ],
  updatedAt: null,
};
