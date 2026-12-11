export type RoleUserType = "MAHASISWA" | "DOSEN" | "ADMIN" | "KAPRODI";

export type ActiveWorkspaceMode = RoleUserType;

export type UploadCategoryType =
  | "loa-awal"
  | "logbook-bukti"
  | "berkas-akhir"
  | "berkas-akhir-video"
  | "logo-instansi"
  | "poster-lowongan"
  | "dokumen-sk"
  | "panduan-berkas";

export type GradeLetterType =
  | "A"
  | "A-"
  | "B+"
  | "B"
  | "B-"
  | "C+"
  | "C"
  | "D"
  | "E";

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors: Record<string, string[]> | null;
}

export type NavIconKey =
  | "beranda"
  | "pendataan"
  | "logbook"
  | "berkas"
  | "lowongan"
  | "verifikasi";

export type NavBadgeSourceKey =
  | "logbookPerluPerhatian"
  | "pendataanMenungguVerifikasi"
  | "skMenungguPengesahan"
  | "konversiBelumDinilai";

export interface NavMenuItem {
  label: string;
  href: string;
  icon: NavIconKey;
  exactMatch?: boolean;
  badgeCount?: number;
  badgeKey?: NavBadgeSourceKey;
}
