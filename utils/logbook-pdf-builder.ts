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
  // Margin A4 (595.28 x 841.89 pt) -> 4:3:3:3 cm (kiri 4cm, atas/kanan/bawah 3cm)
  const PAGE_WIDTH = 595.28;
  const PAGE_HEIGHT = 841.89;
  const MARGIN_LEFT = 113.39; // 4 cm
  const MARGIN_TOP = 85.04; // 3 cm
  const MARGIN_RIGHT = 85.04; // 3 cm
  const MARGIN_BOTTOM = 85.04; // 3 cm
  const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT; // 396.85 pt
  const TOP_Y = PAGE_HEIGHT - MARGIN_TOP; // 756.85 pt
  const lineHeight = 18; // Spasi 1.5 untuk font 12pt

  const pages: string[][] = [];
  let currentCommands: string[] = [];
  let cursorY = TOP_Y - 14;

  const startNewPage = (withTableHeader: boolean) => {
    if (currentCommands.length > 0) {
      pages.push(currentCommands);
    }
    currentCommands = [];
    cursorY = withTableHeader ? TOP_Y : TOP_Y - 12;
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

  const estimateTextWidth = (
    text: string,
    size: number,
    isBold: boolean,
  ): number => {
    let units = 0;
    for (const ch of text) {
      if (ch === " ") {
        units += 0.25;
      } else if (/[A-Z]/.test(ch)) {
        units += isBold ? 0.65 : 0.61;
      } else if (/[0-9]/.test(ch)) {
        units += 0.5;
      } else if (/[iljtfr.,:|/()-]/.test(ch)) {
        units += 0.3;
      } else if (/[mwMW]/.test(ch)) {
        units += 0.72;
      } else {
        units += isBold ? 0.48 : 0.45;
      }
    }
    return units * size;
  };

  const drawCenteredText = (
    text: string,
    y: number,
    font: "F1" | "F2",
    size: number,
  ) => {
    const approxWidth = estimateTextWidth(text, size, font === "F2");
    const startX = Math.max(
      MARGIN_LEFT,
      MARGIN_LEFT + (CONTENT_WIDTH - approxWidth) / 2,
    );
    drawText(text, startX, y, font, size);
  };

  const drawRect = (x: number, y: number, w: number, h: number) => {
    currentCommands.push(
      `0 0 0 RG 0.5 w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`,
    );
  };

  // Kolom tabel: x=113.39..510.24 (total lebar 396.85)
  const colNo = { x: MARGIN_LEFT, w: 28 };
  const colPeriode = { x: MARGIN_LEFT + 28, w: 82 };
  const colTanggal = { x: MARGIN_LEFT + 110, w: 70 };
  const colUraian = { x: MARGIN_LEFT + 180, w: 136.85 };
  const colStatus = { x: MARGIN_LEFT + 316.85, w: 80 };

  const drawTableHeader = () => {
    const headerHeight = 26;
    const bottomY = cursorY - headerHeight;
    drawRect(colNo.x, bottomY, colNo.w, headerHeight);
    drawRect(colPeriode.x, bottomY, colPeriode.w, headerHeight);
    drawRect(colTanggal.x, bottomY, colTanggal.w, headerHeight);
    drawRect(colUraian.x, bottomY, colUraian.w, headerHeight);
    drawRect(colStatus.x, bottomY, colStatus.w, headerHeight);

    const textY = bottomY + 9;
    drawText("No", colNo.x + 7, textY, "F2", 12);
    drawText("Periode", colPeriode.x + 6, textY, "F2", 12);
    drawText("Tanggal", colTanggal.x + 6, textY, "F2", 12);
    drawText("Uraian Aktivitas", colUraian.x + 6, textY, "F2", 12);
    drawText("Status / Paraf", colStatus.x + 6, textY, "F2", 12);

    cursorY = bottomY;
  };

  // Judul Dokumen (Header 14pt, spasi 1.5)
  drawCenteredText(
    "LOGBOOK KEGIATAN MBKM (WEEKLY / BIWEEKLY)",
    cursorY,
    "F2",
    14,
  );
  cursorY -= 21;
  drawCenteredText(
    "CATATAN HARIAN & KEHADIRAN PESERTA PROGRAM MAGANG",
    cursorY,
    "F1",
    12,
  );

  cursorY -= lineHeight * 1.5;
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
      "Dosen Pembimbing",
      `${data.dosenPembimbing.namaBergelar} (NIP. ${data.dosenPembimbing.nip})`,
    ],
  ];

  for (const [label, value] of metaPairs) {
    drawText(label, MARGIN_LEFT, cursorY, "F1", 12);
    drawText(":", MARGIN_LEFT + 115, cursorY, "F1", 12);
    const wrapped = wrapTextLines(value, 45);
    for (let idx = 0; idx < wrapped.length; idx += 1) {
      drawText(
        wrapped[idx] ?? "",
        MARGIN_LEFT + 125,
        cursorY,
        idx === 0 ? "F2" : "F1",
        12,
      );
      if (idx < wrapped.length - 1) {
        cursorY -= lineHeight;
      }
    }
    cursorY -= lineHeight;
  }

  cursorY -= 9;
  drawTableHeader();

  if (data.entries.length === 0) {
    const emptyHeight = 36;
    const bottomY = cursorY - emptyHeight;
    drawRect(MARGIN_LEFT, bottomY, CONTENT_WIDTH, emptyHeight);
    drawText(
      "Belum ada entri logbook kegiatan yang tercatat pada periode ini.",
      MARGIN_LEFT + 10,
      bottomY + 13,
      "F1",
      12,
    );
    cursorY = bottomY;
  } else {
    data.entries.forEach((entry, index) => {
      const periodeLabel =
        entry.jenisCatatan === "REKAP_BULANAN"
          ? `Bulan ke-${entry.mingguKe}`
          : `Minggu ke-${entry.mingguKe}`;
      const descLines = wrapTextLines(entry.deskripsiKegiatan, 21);
      if (entry.catatanPembimbing && entry.catatanPembimbing.trim()) {
        descLines.push(
          ...wrapTextLines(
            `Catatan Pembimbing: ${entry.catatanPembimbing.trim()}`,
            21,
          ),
        );
      }

      const effectiveLines = Math.max(2, descLines.length);
      const rowHeight = effectiveLines * lineHeight + 8;

      if (cursorY - rowHeight < MARGIN_BOTTOM) {
        startNewPage(true);
      }

      const bottomY = cursorY - rowHeight;
      drawRect(colNo.x, bottomY, colNo.w, rowHeight);
      drawRect(colPeriode.x, bottomY, colPeriode.w, rowHeight);
      drawRect(colTanggal.x, bottomY, colTanggal.w, rowHeight);
      drawRect(colUraian.x, bottomY, colUraian.w, rowHeight);
      drawRect(colStatus.x, bottomY, colStatus.w, rowHeight);

      const topTextY = cursorY - 16;
      drawText(String(index + 1), colNo.x + 8, topTextY, "F1", 12);
      drawText(periodeLabel, colPeriode.x + 6, topTextY, "F2", 12);
      drawText(
        entry.jenisCatatan === "REKAP_BULANAN" ? "(Rekap)" : "(Weekly)",
        colPeriode.x + 6,
        topTextY - lineHeight,
        "F1",
        12,
      );
      drawText(
        formatShortDate(entry.tanggal),
        colTanggal.x + 6,
        topTextY,
        "F1",
        12,
      );

      let descY = topTextY;
      for (const line of descLines) {
        drawText(line, colUraian.x + 6, descY, "F1", 12);
        descY -= lineHeight;
      }

      drawText(
        formatStatusValidasi(entry.statusValidasi),
        colStatus.x + 6,
        topTextY,
        "F2",
        12,
      );

      cursorY = bottomY;
    });
  }

  // Blok tanda tangan
  if (cursorY < MARGIN_BOTTOM + 126) {
    startNewPage(false);
  }

  cursorY -= lineHeight;
  drawText(
    `Diekspor melalui Portal Magang RPL UPI pada ${formatIndonesianDate(data.generatedAt)}`,
    MARGIN_LEFT,
    cursorY,
    "F1",
    12,
  );

  const signX = MARGIN_LEFT + 225;
  cursorY -= lineHeight * 1.5;
  drawText("Peserta,", signX, cursorY, "F1", 12);

  cursorY -= lineHeight * 3;
  drawText("____________________________", signX, cursorY, "F1", 12);

  cursorY -= lineHeight;
  drawText(data.mahasiswa.nama, signX, cursorY, "F2", 12);
  cursorY -= lineHeight;
  drawText(`NIM. ${data.mahasiswa.nim}`, signX, cursorY, "F1", 12);

  pages.push(currentCommands);

  // Tambahkan nomor halaman di footer setiap halaman
  const totalPages = pages.length;
  const footerX = PAGE_WIDTH - MARGIN_RIGHT - 95;
  pages.forEach((cmds, idx) => {
    const footerText = `Halaman ${idx + 1} dari ${totalPages}`;
    cmds.push(
      `BT /F1 12 Tf 1 0 0 1 ${footerX.toFixed(2)} 45.00 Tm (${sanitizePdfText(footerText)}) Tj ET`,
    );
  });

  // Rakit struktur objek PDF multi-halaman
  // 1: Catalog, 2: Pages, 3: Font Times-Roman (F1), 4: Font Times-Bold (F2)
  // Setiap halaman i: Page obj = 5 + i*2, Content obj = 6 + i*2
  const pageObjIds = pages.map((_, i) => 5 + i * 2);
  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n`,
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>\nendobj\n",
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
