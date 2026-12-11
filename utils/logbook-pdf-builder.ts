import type {
  JenisCatatanLogbook,
  StatusValidasiLogbook,
} from "@prisma/client";

export interface LogbookPdfEntryItem {
  mingguKe: number;
  tanggal: Date;
  jenisCatatan: JenisCatatanLogbook;
  deskripsiKegiatan: string;
  statusValidasi: StatusValidasiLogbook;
  catatanPembimbing: string | null;
}

export interface LogbookPdfDocumentData {
  mahasiswa: {
    nama: string;
    nim: string;
    prodi: string;
    angkatan: number;
  };
  semester: {
    namaSemester: string;
    kodeSemester: string;
  };
  pendataan: {
    namaInstansi: string;
    posisi: string;
    jenisProgram: string;
    pembimbingLapangan: string | null;
    tanggalMulai: Date;
    tanggalSelesai: Date;
  };
  dosenPembimbing: {
    namaBergelar: string;
    nip: string;
  };
  entries: readonly LogbookPdfEntryItem[];
  generatedAt: Date;
}

function sanitizePdfText(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

export function buildLogbookPdfFileName(namaMahasiswa: string): string {
  const cleaned = namaMahasiswa
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return `Logbook_${cleaned || "Mahasiswa"}.pdf`;
}

function formatIndonesianDate(date: Date): string {
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const utcDay = date.getUTCDate();
  const utcMonth = months[date.getUTCMonth()] ?? "Januari";
  const utcYear = date.getUTCFullYear();
  return `${utcDay} ${utcMonth} ${utcYear}`;
}

function formatShortDate(date: Date): string {
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = date.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatStatusValidasi(status: StatusValidasiLogbook): string {
  switch (status) {
    case "TERVALIDASI":
      return "Tervalidasi";
    case "PERLU_REVISI":
      return "Perlu Revisi";
    default:
      return "Menunggu";
  }
}

function wrapTextLines(text: string, maxChars: number): string[] {
  const normalized = text.replace(/\r?\n/g, " ").trim();
  const words = normalized.split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return ["-"];
  }

  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (word.length > maxChars) {
      if (current) {
        lines.push(current);
        current = "";
      }
      for (let i = 0; i < word.length; i += maxChars) {
        lines.push(word.slice(i, i + maxChars));
      }
      continue;
    }

    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }

  if (current) {
    lines.push(current);
  }
  return lines;
}

// Merakit dokumen multi-halaman PDF 1.4 standar (A4) secara deterministik tanpa dependensi eksternal.
export function buildLogbookPdfBuffer(data: LogbookPdfDocumentData): Buffer {
  const pages: string[][] = [];
  let currentCommands: string[] = [];
  let cursorY = 790;

  const startNewPage = (withTableHeader: boolean) => {
    if (currentCommands.length > 0) {
      pages.push(currentCommands);
    }
    currentCommands = [];
    cursorY = 790;
    if (withTableHeader) {
      drawTableHeader();
    }
  };

  const drawText = (
    text: string,
    x: number,
    y: number,
    font: "F1" | "F2",
    size: number,
  ) => {
    currentCommands.push(
      `BT /${font} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${sanitizePdfText(text)}) Tj ET`,
    );
  };

  const drawCenteredText = (
    text: string,
    y: number,
    font: "F1" | "F2",
    size: number,
  ) => {
    const approxWidth = text.length * size * 0.48;
    const startX = Math.max(44, (595.28 - approxWidth) / 2);
    drawText(text, startX, y, font, size);
  };

  const drawRect = (x: number, y: number, w: number, h: number) => {
    currentCommands.push(
      `0.2 0.25 0.35 RG 0.5 w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`,
    );
  };

  const drawFilledRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    g: number,
    b: number,
  ) => {
    currentCommands.push(
      `${r} ${g} ${b} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f 0 0 0 rg`,
    );
  };

  // Kolom tabel: x=44..551 (total lebar 507)
  const colNo = { x: 44, w: 28 };
  const colPeriode = { x: 72, w: 80 };
  const colTanggal = { x: 152, w: 66 };
  const colUraian = { x: 218, w: 255 };
  const colStatus = { x: 473, w: 78 };

  const drawTableHeader = () => {
    const headerHeight = 22;
    const bottomY = cursorY - headerHeight;
    drawFilledRect(44, bottomY, 507, headerHeight, 0.92, 0.94, 0.99);
    drawRect(colNo.x, bottomY, colNo.w, headerHeight);
    drawRect(colPeriode.x, bottomY, colPeriode.w, headerHeight);
    drawRect(colTanggal.x, bottomY, colTanggal.w, headerHeight);
    drawRect(colUraian.x, bottomY, colUraian.w, headerHeight);
    drawRect(colStatus.x, bottomY, colStatus.w, headerHeight);

    const textY = bottomY + 7;
    drawText("No", colNo.x + 8, textY, "F2", 8.5);
    drawText("Periode", colPeriode.x + 6, textY, "F2", 8.5);
    drawText("Tanggal", colTanggal.x + 6, textY, "F2", 8.5);
    drawText("Uraian Aktivitas Kegiatan", colUraian.x + 6, textY, "F2", 8.5);
    drawText("Status / Paraf", colStatus.x + 6, textY, "F2", 8.5);

    cursorY = bottomY;
  };

  // Kop Dokumen
  drawCenteredText(
    "UNIVERSITAS PENDIDIKAN INDONESIA - KAMPUS UPI DI CIBIRU",
    cursorY,
    "F2",
    10.5,
  );
  cursorY -= 14;
  drawCenteredText(
    "PROGRAM STUDI S1 REKAYASA PERANGKAT LUNAK",
    cursorY,
    "F2",
    11.5,
  );
  cursorY -= 12;
  drawCenteredText(
    "Jl. Raya Cibiru KM 15, Bandung 40264 | Email: rpl_cibiru@upi.edu",
    cursorY,
    "F1",
    8.5,
  );

  cursorY -= 8;
  currentCommands.push(
    `0.04 0.1 0.56 RG 1.4 w 44 ${cursorY.toFixed(2)} m 551 ${cursorY.toFixed(2)} l S`,
  );
  cursorY -= 3;
  currentCommands.push(
    `0 0 0 RG 0.5 w 44 ${cursorY.toFixed(2)} m 551 ${cursorY.toFixed(2)} l S`,
  );

  cursorY -= 20;
  drawCenteredText(
    "LOGBOOK KEGIATAN MBKM (WEEKLY / BIWEEKLY)",
    cursorY,
    "F2",
    11,
  );
  cursorY -= 13;
  drawCenteredText(
    "CATATAN HARIAN & KEHADIRAN PESERTA PROGRAM MSIB / P3NK (MAGANG MANDIRI)",
    cursorY,
    "F1",
    8.5,
  );

  cursorY -= 20;
  const metaPairs: ReadonlyArray<[string, string]> = [
    ["Nama Mahasiswa", `${data.mahasiswa.nama} (${data.mahasiswa.nim})`],
    ["Program Studi", `${data.mahasiswa.prodi} - Angkatan ${data.mahasiswa.angkatan}`],
    ["Semester / Program", `${data.semester.namaSemester} / ${data.pendataan.jenisProgram}`],
    ["Instansi Mitra", `${data.pendataan.namaInstansi} (${data.pendataan.posisi})`],
    [
      "Periode Kegiatan",
      `${formatIndonesianDate(data.pendataan.tanggalMulai)} s.d. ${formatIndonesianDate(data.pendataan.tanggalSelesai)}`,
    ],
    [
      "Penyelia Mitra",
      data.pendataan.pembimbingLapangan?.trim() || "____________________________",
    ],
    [
      "Dosen Pembimbing",
      `${data.dosenPembimbing.namaBergelar} (NIP. ${data.dosenPembimbing.nip})`,
    ],
  ];

  for (const [label, value] of metaPairs) {
    drawText(label, 46, cursorY, "F1", 8.5);
    drawText(":", 148, cursorY, "F1", 8.5);
    const wrapped = wrapTextLines(value, 68);
    for (let idx = 0; idx < wrapped.length; idx += 1) {
      drawText(wrapped[idx] ?? "", 156, cursorY, idx === 0 ? "F2" : "F1", 8.5);
      if (idx < wrapped.length - 1) {
        cursorY -= 11;
      }
    }
    cursorY -= 12.5;
  }

  cursorY -= 6;
  drawTableHeader();

  if (data.entries.length === 0) {
    const emptyHeight = 28;
    const bottomY = cursorY - emptyHeight;
    drawRect(44, bottomY, 507, emptyHeight);
    drawText(
      "Belum ada entri logbook kegiatan yang tercatat pada periode ini.",
      54,
      bottomY + 10,
      "F1",
      8.5,
    );
    cursorY = bottomY;
  } else {
    data.entries.forEach((entry, index) => {
      const periodeLabel =
        entry.jenisCatatan === "REKAP_BULANAN"
          ? `Bulan ke-${entry.mingguKe}`
          : `Minggu ke-${entry.mingguKe}`;
      const descLines = wrapTextLines(entry.deskripsiKegiatan, 48);
      if (entry.catatanPembimbing && entry.catatanPembimbing.trim()) {
        descLines.push(
          ...wrapTextLines(
            `Catatan Pembimbing: ${entry.catatanPembimbing.trim()}`,
            48,
          ),
        );
      }

      const lineHeight = 11;
      const rowHeight = Math.max(24, descLines.length * lineHeight + 10);

      if (cursorY - rowHeight < 68) {
        startNewPage(true);
      }

      const bottomY = cursorY - rowHeight;
      drawRect(colNo.x, bottomY, colNo.w, rowHeight);
      drawRect(colPeriode.x, bottomY, colPeriode.w, rowHeight);
      drawRect(colTanggal.x, bottomY, colTanggal.w, rowHeight);
      drawRect(colUraian.x, bottomY, colUraian.w, rowHeight);
      drawRect(colStatus.x, bottomY, colStatus.w, rowHeight);

      const topTextY = cursorY - 13;
      drawText(String(index + 1), colNo.x + 8, topTextY, "F1", 8.5);
      drawText(periodeLabel, colPeriode.x + 6, topTextY, "F2", 8);
      drawText(
        entry.jenisCatatan === "REKAP_BULANAN" ? "(Rekap)" : "(Weekly)",
        colPeriode.x + 6,
        topTextY - 10,
        "F1",
        7.5,
      );
      drawText(
        formatShortDate(entry.tanggal),
        colTanggal.x + 6,
        topTextY,
        "F1",
        8,
      );

      let descY = topTextY;
      for (const line of descLines) {
        drawText(line, colUraian.x + 6, descY, "F1", 8);
        descY -= lineHeight;
      }

      drawText(
        formatStatusValidasi(entry.statusValidasi),
        colStatus.x + 6,
        topTextY,
        "F2",
        8,
      );

      cursorY = bottomY;
    });
  }

  // Blok tanda tangan
  if (cursorY < 155) {
    startNewPage(false);
  }

  cursorY -= 26;
  drawText(
    `Diekspor melalui Portal Magang RPL UPI pada ${formatIndonesianDate(data.generatedAt)}`,
    44,
    cursorY,
    "F1",
    8,
  );

  cursorY -= 22;
  drawText("Peserta,", 70, cursorY, "F1", 9);
  drawText("Penyelia / Pembimbing Mitra,", 355, cursorY, "F1", 9);

  cursorY -= 50;
  drawText("____________________________", 70, cursorY, "F1", 9);
  drawText("____________________________", 355, cursorY, "F1", 9);

  cursorY -= 13;
  drawText(data.mahasiswa.nama, 70, cursorY, "F2", 8.5);
  drawText(
    data.pendataan.pembimbingLapangan?.trim() || "Tandatangan & Nama Jelas",
    355,
    cursorY,
    "F2",
    8.5,
  );
  cursorY -= 11;
  drawText(`NIM. ${data.mahasiswa.nim}`, 70, cursorY, "F1", 8);

  pages.push(currentCommands);

  // Tambahkan nomor halaman di footer setiap halaman
  const totalPages = pages.length;
  pages.forEach((cmds, idx) => {
    const footerText = `Halaman ${idx + 1} dari ${totalPages}`;
    cmds.push(
      `BT /F1 8 Tf 1 0 0 1 485.00 28.00 Tm (${sanitizePdfText(footerText)}) Tj ET`,
    );
  });

  // Rakit struktur objek PDF multi-halaman
  // 1: Catalog, 2: Pages, 3: Font Helvetica (F1), 4: Font Helvetica-Bold (F2)
  // Setiap halaman i: Page obj = 5 + i*2, Content obj = 6 + i*2
  const pageObjIds = pages.map((_, i) => 5 + i * 2);
  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n`,
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n",
  ];

  pages.forEach((cmds, i) => {
    const pageId = 5 + i * 2;
    const contentId = 6 + i * 2;
    const stream = `${cmds.join("\n")}\n`;
    const streamLen = Buffer.byteLength(stream, "ascii");
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${streamLen} >>\nstream\n${stream}endstream\nendobj\n`,
    );
  });

  const header = "%PDF-1.4\n";
  const offsets: number[] = [];
  let runningOffset = Buffer.byteLength(header, "ascii");

  for (const obj of objects) {
    offsets.push(runningOffset);
    runningOffset += Buffer.byteLength(obj, "ascii");
  }

  const xrefOffset = runningOffset;
  const xrefLines = [
    `xref\n0 ${objects.length + 1}`,
    "0000000000 65535 f ",
    ...offsets.map((off) => `${String(off).padStart(10, "0")} 00000 n `),
  ];

  const trailer = `${xrefLines.join("\n")}\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(`${header}${objects.join("")}${trailer}`, "ascii");
}
