import { z } from "zod";

const SAFE_DOCUMENTS_PATH_RE =
  /^\/documents\/[a-zA-Z0-9._%\-() ]+\.(pdf|docx)$/i;
const SAFE_UPLOAD_PANDUAN_PATH_RE =
  /^\/api\/uploads\/panduan-berkas\/[0-9a-f-]{36}\.(pdf|docx)$/i;
const SAFE_VERCEL_BLOB_URL_RE =
  /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[^\s?#]+\.(pdf|docx)$/i;

export function isSafePanduanFileUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("..") || trimmed.includes("\\")) {
    return false;
  }
  return (
    SAFE_DOCUMENTS_PATH_RE.test(trimmed) ||
    SAFE_UPLOAD_PANDUAN_PATH_RE.test(trimmed) ||
    SAFE_VERCEL_BLOB_URL_RE.test(trimmed)
  );
}

const safePanduanFileUrlSchema = z
  .string()
  .trim()
  .min(5, "URL file panduan tidak valid.")
  .max(500, "URL file panduan terlalu panjang.")
  .refine(
    isSafePanduanFileUrl,
    "URL file panduan harus berasal dari unggahan resmi sistem (.pdf / .docx).",
  );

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
  pedomanUrl: safePanduanFileUrlSchema.optional(),
  pedomanNama: z
    .string()
    .trim()
    .min(3, "Nama file pedoman minimal 3 karakter.")
    .max(200, "Nama file pedoman maksimal 200 karakter.")
    .optional(),
  pedomanDeskripsi: z
    .string()
    .trim()
    .min(3, "Deskripsi pedoman minimal 3 karakter.")
    .max(300, "Deskripsi pedoman maksimal 300 karakter.")
    .optional(),
  contohPksUrl: safePanduanFileUrlSchema.optional(),
  contohPksNama: z
    .string()
    .trim()
    .min(3, "Nama file contoh PKS minimal 3 karakter.")
    .max(200, "Nama file contoh PKS maksimal 200 karakter.")
    .optional(),
  contohPksDeskripsi: z
    .string()
    .trim()
    .min(3, "Deskripsi contoh PKS minimal 3 karakter.")
    .max(300, "Deskripsi contoh PKS maksimal 300 karakter.")
    .optional(),
});

export type UpdatePanduanBerkasInput = z.infer<typeof updatePanduanBerkasSchema>;

export interface PanduanBerkasDto {
  judulTranskrip: string;
  catatanTranskrip: string[];
  judulPks: string;
  catatanPks: string[];
  pedomanUrl: string;
  pedomanNama: string;
  pedomanDeskripsi: string;
  contohPksUrl: string;
  contohPksNama: string;
  contohPksDeskripsi: string;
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
  pedomanUrl:
    "/documents/Versi%20ke-6%20Pedoman%20Laporan%20MBKM%20atau%20P3NK.pdf",
  pedomanNama: "Versi ke-6 Pedoman Laporan MBKM atau P3NK.pdf",
  pedomanDeskripsi: "Pedoman Pelaporan MBKM / P3NK · Versi 6.0",
  contohPksUrl: "/documents/Cth.%20PKS%20atau%20MoU.docx",
  contohPksNama: "Cth. PKS atau MoU.docx",
  contohPksDeskripsi: "Contoh Template Perjanjian Kerja Sama / MoU",
  updatedAt: null,
};
