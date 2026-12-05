import type {
  JenisDokumenSk,
  JenisProgramMbkm,
  ModeKegiatan,
  StatusPendataan,
} from "@prisma/client";

export interface ProgramMbkmOption {
  code: string;
  value: JenisProgramMbkm;
  title: string;
  shortTitle: string;
  description: string;
}

export const PROGRAM_MBKM_OPTIONS: readonly ProgramMbkmOption[] = [
  {
    code: "01",
    value: "MSIB",
    title: "Magang Bersertifikat (MSIB)",
    shortTitle: "Magang Bersertifikat (MSIB)",
    description:
      "Program magang yang diawasi langsung oleh Kemdikbud Ristek selama satu semester untuk mendapatkan pengalaman kerja di industri.",
  },
  {
    code: "02",
    value: "SI",
    title: "Studi Independen (SI)",
    shortTitle: "Studi Independen (SI)",
    description:
      "Kesempatan mempelajari kompetensi spesifik dan praktis langsung dari para pakar industri melalui pembelajaran dan proyek terstruktur.",
  },
  {
    code: "03",
    value: "PMM",
    title: "Pertukaran Mahasiswa Merdeka (PMM)",
    shortTitle: "Pertukaran Mahasiswa Merdeka (PMM)",
    description:
      "Program mobilitas akademik satu semester di perguruan tinggi mitra dalam lingkup nasional maupun internasional.",
  },
  {
    code: "04",
    value: "KM",
    title: "Kampus Mengajar (KM)",
    shortTitle: "Kampus Mengajar (KM)",
    description:
      "Kesempatan belajar di luar kampus selama satu semester dengan menjadi mitra guru dalam pengembangan pembelajaran kreatif.",
  },
  {
    code: "05",
    value: "IISMA",
    title: "Indonesian International Student Mobility Awards (IISMA)",
    shortTitle: "IISMA",
    description:
      "Program beasiswa mobilitas internasional untuk belajar selama satu semester di universitas mitra luar negeri.",
  },
  {
    code: "06",
    value: "WMK",
    title: "Wirausaha Merdeka (WMK)",
    shortTitle: "Wirausaha Merdeka (WMK)",
    description:
      "Program pengembangan jiwa wirausaha mahasiswa melalui pembelajaran bisnis praktis di luar kelas.",
  },
  {
    code: "07",
    value: "PM",
    title: "Praktisi Mengajar (PM)",
    shortTitle: "Praktisi Mengajar (PM)",
    description:
      "Kolaborasi aktif praktisi ahli dan dosen agar mahasiswa memperoleh ilmu dan pengalaman dunia kerja secara langsung.",
  },
  {
    code: "08",
    value: "MM",
    title: "Magang Mandiri (MM)",
    shortTitle: "Magang Mandiri (MM)",
    description:
      "Kegiatan magang mandiri di instansi atau perusahaan pilihan mahasiswa dengan pelaporan dan konversi sesuai ketentuan prodi.",
  },
  {
    code: "09",
    value: "RISET",
    title: "Riset / Penelitian MBKM (RISET)",
    shortTitle: "Riset / Penelitian MBKM",
    description:
      "Keterlibatan mahasiswa dalam proyek riset terstruktur bersama dosen atau lembaga penelitian mitra.",
  },
];

export const MODE_KEGIATAN_OPTIONS: ReadonlyArray<{
  value: ModeKegiatan;
  label: string;
}> = [
  { value: "HYBRID", label: "Hybrid" },
  { value: "ONSITE", label: "On-site" },
  { value: "REMOTE", label: "Remote" },
  { value: "FLEKSIBEL", label: "Fleksibel" },
];

export function getProgramShortLabel(jenisProgram: JenisProgramMbkm): string {
  return (
    PROGRAM_MBKM_OPTIONS.find((item) => item.value === jenisProgram)
      ?.shortTitle ?? jenisProgram
  );
}

export function getModeKegiatanLabel(mode: ModeKegiatan): string {
  return (
    MODE_KEGIATAN_OPTIONS.find((item) => item.value === mode)?.label ?? mode
  );
}

export function getJenisSkLabel(jenisSk: JenisDokumenSk): string {
  switch (jenisSk) {
    case "SK_PENUGASAN":
      return "SK Penugasan Magang";
    case "SK_PEMBIMBING":
      return "SK Dosen Pembimbing UPI";
    case "SK_KUNJUNG_LAPANGAN":
      return "SK Dosen Kunjung Lapangan";
  }
}

export function getStatusPendataanMeta(status: StatusPendataan | undefined): {
  label: string;
  tone: "warning" | "danger" | "success" | "info" | "draft";
} {
  switch (status) {
    case "MENUNGGU":
      return { label: "Menunggu verifikasi", tone: "warning" };
    case "PERLU_REVISI":
      return { label: "Perlu revisi", tone: "danger" };
    case "TERVERIFIKASI":
      return { label: "Terverifikasi", tone: "success" };
    default:
      return { label: "Draf belum dikirim", tone: "draft" };
  }
}
