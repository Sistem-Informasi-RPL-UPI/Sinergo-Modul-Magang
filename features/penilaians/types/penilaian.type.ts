import type {
  JenisCatatanLogbook,
  JenisProgramMbkm,
  ModeKegiatan,
  StatusBerkasAkhir,
  StatusPendataan,
  StatusPenilaianKonversi,
  StatusValidasiLogbook,
  TingkatKesesuaianMk,
} from "@prisma/client";
import type { GradeLetterType } from "@/types";

export interface PenilaianDosenRefDto {
  id: string;
  nip: string;
  namaBergelar: string;
}

export interface PenilaianCourseBannerDto {
  id: string;
  kodeMk: string;
  namaMk: string;
  sks: number;
}

export interface PenilaianSummaryStatsDto {
  pengajuanMahasiswa: number;
  belumDinilai: number;
  drafPenilaian: number;
  nilaiDipublikasikan: number;
}

export interface PenilaianApplicantRowDto {
  konversiId: string;
  pendataanId: string;
  mahasiswa: {
    id: string;
    nim: string;
    nama: string;
    prodi: string;
    angkatan: number;
  };
  namaInstansi: string;
  posisi: string;
  jenisProgram: JenisProgramMbkm;
  tingkatKesesuaian: TingkatKesesuaianMk;
  sksKonversi: number;
  statusBerkasAkhir: StatusBerkasAkhir | null;
  progresBerkasPersen: number;
  berkasWajibCount: number;
  logbookTotal: number;
  logbookMenungguCount: number;
  nilaiInstansiRef: number | null;
  nilaiDosen: number | null;
  nilaiAkhir: number | null;
  nilaiHuruf: GradeLetterType | null;
  statusPenilaian: StatusPenilaianKonversi;
  publishedAt: string | null;
}

export interface PenilaiansListResponseDto {
  daftarMkDiampu: PenilaianCourseBannerDto[];
  mkAktif: PenilaianCourseBannerDto | null;
  semester: {
    id: string;
    kodeSemester: string;
    namaSemester: string;
    jenisSemester: string;
    isAktif: boolean;
  } | null;
  stats: PenilaianSummaryStatsDto;
  availableAngkatans: number[];
  items: PenilaianApplicantRowDto[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface PenilaianRubrikRowDto {
  komponenRubrikId: string;
  urutan: number;
  namaKomponen: string;
  deskripsiKomponen: string;
  bobotPersen: number;
  skor: number | null;
  skorTertimbang: number | null;
}

export interface PenilaianEvaluationDetailDto {
  konversiId: string;
  pendataanId: string;
  canEvaluate: boolean;
  canUnpublish: boolean;
  isLocked: boolean;
  matakuliah: {
    id: string;
    kodeMk: string;
    namaMk: string;
    sks: number;
    dosenPengampu: PenilaianDosenRefDto;
  };
  mahasiswa: {
    id: string;
    nim: string;
    nama: string;
    email: string;
    prodi: string;
    angkatan: number;
  };
  pendataan: {
    id: string;
    namaInstansi: string;
    alamatInstansi: string;
    posisi: string;
    pembimbingLapangan: string | null;
    jenisProgram: JenisProgramMbkm;
    modeKegiatan: ModeKegiatan;
    tanggalMulai: string;
    tanggalSelesai: string;
    statusPendataan: StatusPendataan;
    dosenPembimbing: PenilaianDosenRefDto;
  };
  dokumenSks: Array<{
    id: string;
    nomorSk: string;
    jenisSk: string;
    statusPengesahan: string;
    fileSkUrl: string;
    tanggalDisahkan: string | null;
  }>;
  buktiPendukung: {
    logbookSummary: {
      totalEntri: number;
      tervalidasi: number;
      menungguValidasi: number;
      perluRevisi: number;
      items: Array<{
        id: string;
        mingguKe: number;
        tanggal: string;
        jenisCatatan: JenisCatatanLogbook;
        deskripsiKegiatan: string;
        fotoBuktiUrl: string;
        namaFileBukti: string;
        statusValidasi: StatusValidasiLogbook;
        catatanPembimbing: string | null;
      }>;
    };
    berkasAkhir: {
      statusBerkas: StatusBerkasAkhir;
      progresPersen: number;
      jumlahTerunggah: number;
      wajibTerunggahCount: number;
      nilaiInstansi: number | null;
      loaUrl: string | null;
      rubrikKonversiUrl: string | null;
      laporanAkhirUrl: string | null;
      drafPksUrl: string | null;
      transkripInstansiUrl: string | null;
      presentasiUrl: string | null;
      sertifikatUrl: string | null;
      submittedAt: string | null;
    } | null;
    rubrikKonversiPdfUrl: string | null;
  };
  evaluasi: {
    tingkatKesesuaian: TingkatKesesuaianMk;
    sksKonversi: number;
    nilaiInstansiRef: number | null;
    nilaiDosen: number | null;
    nilaiAkhir: number | null;
    nilaiHuruf: GradeLetterType | null;
    bobotMutu: number | null;
    catatanDosenPengampu: string | null;
    statusPenilaian: StatusPenilaianKonversi;
    publishedAt: string | null;
    rubrikItems: PenilaianRubrikRowDto[];
  };
}

export interface HasilKonversiItemDto {
  konversiId: string;
  matakuliahId: string;
  kodeMk: string;
  namaMk: string;
  sksKonversi: number;
  tingkatKesesuaian: TingkatKesesuaianMk;
  dosenPengampu: PenilaianDosenRefDto;
  statusPenilaian: StatusPenilaianKonversi;
  nilaiInstansiRef: number | null;
  nilaiDosen: number | null;
  nilaiAkhir: number | null;
  nilaiHuruf: GradeLetterType | null;
  bobotMutu: number | null;
  catatanDosenPengampu: string | null;
  publishedAt: string | null;
}

export interface HasilKonversiResponseDto {
  pendataan: {
    id: string;
    namaInstansi: string;
    posisi: string;
    jenisProgram: JenisProgramMbkm;
    statusPendataan: StatusPendataan;
    semester: {
      id: string;
      kodeSemester: string;
      namaSemester: string;
    };
    mahasiswa: {
      id: string;
      nim: string;
      nama: string;
      angkatan: number;
    };
  } | null;
  summary: {
    totalMkKonversi: number;
    totalSksDiajukan: number;
    mkDipublikasikan: number;
    totalSksTerpublikasi: number;
    indeksPrestasiKonversi: number | null;
  };
  items: HasilKonversiItemDto[];
}

export interface BimbinganItemDto {
  pendataanId: string;
  peranPembimbing: "PEMBIMBING_UTAMA" | "DOSEN_KUNJUNG";
  mahasiswa: {
    id: string;
    nama: string;
    nim: string;
    prodi: string;
    angkatan: number;
  };
  semester: {
    kodeSemester: string;
    namaSemester: string;
  };
  pendataan: {
    namaInstansi: string;
    alamatInstansi: string;
    posisi: string;
    jenisProgram: JenisProgramMbkm;
    modeKegiatan: ModeKegiatan;
    tanggalMulai: string;
    tanggalSelesai: string;
    pembimbingLapangan: string | null;
    fileLoaAwalUrl: string;
    fileLoaAwalNama: string;
  };
  konversiMks: Array<{
    id: string;
    kodeMk: string;
    namaMk: string;
    sksKonversi: number;
    statusPenilaian: StatusPenilaianKonversi;
    nilaiAkhir: number | null;
    nilaiHuruf: GradeLetterType | null;
  }>;
  dokumenSks: Array<{
    id: string;
    nomorSk: string;
    jenisSk: string;
    statusPengesahan: string;
  }>;
  buktiPendukung: PenilaianEvaluationDetailDto["buktiPendukung"];
}

export interface DosenBimbinganListResponseDto {
  dosen: PenilaianDosenRefDto;
  stats: {
    totalMahasiswa: number;
    totalLogbookMenunggu: number;
    berkasLengkap: number;
    totalSkDisahkan: number;
  };
  items: BimbinganItemDto[];
}
