import type { BerkasSlotKeyType } from "@/features/berkas-akhirs/types/berkas-akhir.type";

function sanitizeSubjectSegment(raw: string, fallback: string): string {
  const cleaned = raw
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || fallback;
}

function extractUrlExtension(fileUrl: string | null): string {
  if (!fileUrl) {
    return "";
  }
  const clean = fileUrl.split("?")[0]?.split("#")[0] ?? "";
  const dotIdx = clean.lastIndexOf(".");
  if (dotIdx === -1) {
    return "";
  }
  return clean.slice(dotIdx + 1).toLowerCase();
}

export function buildBerkasSubjectFileName(params: {
  slotKey: BerkasSlotKeyType;
  namaMahasiswa: string;
  namaInstansi: string;
  fileUrl: string | null;
}): string | null {
  if (!params.fileUrl) {
    return null;
  }

  const mhs = sanitizeSubjectSegment(params.namaMahasiswa, "Mahasiswa");
  const instansi = sanitizeSubjectSegment(params.namaInstansi, "Perusahaan");
  const ext = extractUrlExtension(params.fileUrl);

  switch (params.slotKey) {
    case "loa":
      return `LoA_${mhs}.pdf`;
    case "logbook":
      return `Logbook_${mhs}.pdf`;
    case "laporanMbkm":
      return `Laporan_MBKM_${mhs}.pdf`;
    case "drafPks": {
      const pksExt = ext === "docx" ? "docx" : "pdf";
      return `PKS_${instansi}.${pksExt}`;
    }
    case "transkripInstansi":
      return `Transkrip_Nilai_${mhs}.pdf`;
    case "presentasi":
      return `presentasi_${mhs}.mp4`;
    case "sertifikat":
      return `Sertifikat_Kegiatan_${mhs}.pdf`;
  }
}
