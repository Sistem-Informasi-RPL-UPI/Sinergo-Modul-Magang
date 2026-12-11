import type {
  JenisProgramMbkm,
  StatusBerkasAkhir,
  StatusPendataan,
} from "@prisma/client";

export type BerkasSlotKeyType =
  | "loa"
  | "logbook"
  | "laporanMbkm"
  | "drafPks"
  | "transkripInstansi"
  | "presentasi"
  | "sertifikat";

export interface BerkasSlotItemDto {
  key: BerkasSlotKeyType;
  nomorSlot: string;
  label: string;
  subjectFileFormat: string;
  acceptedFormats: string;
  helperNote?: string;
  isRequired: boolean;
  fileUrl: string | null;
  displayFileName: string | null;
  uploadedAt: string | null;
}

export interface BerkasAkhirDetailDto {
  id: string | null;
  pendataanId: string;
  loaUrl: string | null;
  loaUploadedAt: string | null;
  rubrikKonversiUrl: string | null;
  rubrikUploadedAt: string | null;
  laporanAkhirUrl: string | null;
  laporanUploadedAt: string | null;
  drafPksUrl: string | null;
  pksUploadedAt: string | null;
  transkripInstansiUrl: string | null;
  transkripUploadedAt: string | null;
  presentasiUrl: string | null;
  presentasiUploadedAt: string | null;
  sertifikatUrl: string | null;
  sertifikatUploadedAt: string | null;
  slots: BerkasSlotItemDto[];
  nilaiInstansi: number | null;
  jumlahTerunggah: number;
  wajibTerunggahCount: number;
  totalWajibCount: number;
  progresPersen: number;
  statusBerkas: StatusBerkasAkhir;
  isEditable: boolean;
  isReadyToSubmit: boolean;
  missingRequirements: string[];
  submittedAt: string | null;
  updatedAt: string | null;
}

export interface BerkasAkhirPendataanContextDto {
  id: string;
  namaInstansi: string;
  posisi: string;
  jenisProgram: JenisProgramMbkm;
  statusPendataan: StatusPendataan;
  tanggalMulai: string;
  tanggalSelesai: string;
  mahasiswa: {
    id: string;
    nim: string;
    nama: string;
    angkatan: number;
  };
}

export interface BerkasAkhirResponseDto {
  pendataan: BerkasAkhirPendataanContextDto | null;
  berkasAkhir: BerkasAkhirDetailDto | null;
}
