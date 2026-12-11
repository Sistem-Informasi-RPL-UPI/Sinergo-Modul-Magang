import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  VerticalMergeType,
  WidthType,
} from "docx";
import type { JenisDokumenSk } from "@prisma/client";

export interface SkUsulanStudentRow {
  nama: string;
  nim: string;
  namaInstansi: string;
  posisi: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  dosenPembimbing: string;
  pembimbingLapangan: string | null;
  mkKonversiList: string[];
}

export interface BuildSkUsulanDocxParams {
  jenisSk?: JenisDokumenSk;
  nomorUsulan?: string;
  namaSemester: string;
  kaprodiNama: string;
  kaprodiNip: string;
  students: SkUsulanStudentRow[];
  generatedAt?: Date;
}

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function cellParagraph(
  text: string,
  options: {
    bold?: boolean;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
  } = {},
): Paragraph {
  const { bold = false, align = AlignmentType.LEFT } = options;
  return new Paragraph({
    alignment: align,
    spacing: { before: 40, after: 40, line: 240 },
    children: [
      new TextRun({
        text,
        bold,
        size: 22, // 11pt sesuai tabel Nota Dinas PDF
        font: "Times New Roman",
      }),
    ],
  });
}

const CELL_MARGINS = {
  top: 60,
  bottom: 60,
  left: 110,
  right: 110,
} as const;

export async function buildSkUsulanDocxBuffer(
  params: BuildSkUsulanDocxParams,
): Promise<Buffer> {
  const tanggalSurat = dateFormatter.format(params.generatedAt ?? new Date());
  const nomorText =
    params.nomorUsulan?.trim() || "....../UN40.C1.4.4/KM.07.05/2026";

  // Kelompokkan mahasiswa berdasarkan Dosen Pembimbing UPI agar kolom terakhir bisa di-merge vertikal seperti Nota Dinas resmi
  const sortedStudents = [...params.students].sort((a, b) => {
    const dosenCmp = a.dosenPembimbing.localeCompare(b.dosenPembimbing, "id");
    if (dosenCmp !== 0) {
      return dosenCmp;
    }
    return a.nim.localeCompare(b.nim, "id");
  });

  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      new TableCell({
        width: { size: 6, type: WidthType.PERCENTAGE },
        margins: CELL_MARGINS,
        verticalAlign: VerticalAlign.CENTER,
        borders: {
          top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
        },
        children: [
          cellParagraph("No", { bold: true, align: AlignmentType.CENTER }),
        ],
      }),
      new TableCell({
        width: { size: 11, type: WidthType.PERCENTAGE },
        margins: CELL_MARGINS,
        verticalAlign: VerticalAlign.CENTER,
        borders: {
          top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
        },
        children: [
          cellParagraph("NIM", { bold: true, align: AlignmentType.CENTER }),
        ],
      }),
      new TableCell({
        width: { size: 25, type: WidthType.PERCENTAGE },
        margins: CELL_MARGINS,
        verticalAlign: VerticalAlign.CENTER,
        borders: {
          top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
        },
        children: [
          cellParagraph("Nama Mahasiswa", {
            bold: true,
            align: AlignmentType.LEFT,
          }),
        ],
      }),
      new TableCell({
        width: { size: 28, type: WidthType.PERCENTAGE },
        margins: CELL_MARGINS,
        verticalAlign: VerticalAlign.CENTER,
        borders: {
          top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
        },
        children: [
          cellParagraph("Tempat MBKM", {
            bold: true,
            align: AlignmentType.CENTER,
          }),
        ],
      }),
      new TableCell({
        width: { size: 30, type: WidthType.PERCENTAGE },
        margins: CELL_MARGINS,
        verticalAlign: VerticalAlign.CENTER,
        borders: {
          top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
        },
        children: [
          cellParagraph("Pembimbing Akademik (Dosen PA)", {
            bold: true,
            align: AlignmentType.CENTER,
          }),
        ],
      }),
    ],
  });

  const bodyRows = sortedStudents.map((student, index) => {
    const prevStudent = index > 0 ? sortedStudents[index - 1] : null;
    const isSameGroupAsPrev =
      prevStudent !== null &&
      prevStudent.dosenPembimbing.trim() === student.dosenPembimbing.trim();

    return new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          margins: CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            cellParagraph(String(index + 1), { align: AlignmentType.CENTER }),
          ],
        }),
        new TableCell({
          margins: CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            cellParagraph(student.nim, { align: AlignmentType.CENTER }),
          ],
        }),
        new TableCell({
          margins: CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          children: [cellParagraph(student.nama.toUpperCase())],
        }),
        new TableCell({
          margins: CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          children: [cellParagraph(student.namaInstansi)],
        }),
        new TableCell({
          margins: CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          verticalMerge: isSameGroupAsPrev
            ? VerticalMergeType.CONTINUE
            : VerticalMergeType.RESTART,
          children: isSameGroupAsPrev
            ? [new Paragraph({ children: [] })]
            : [
                cellParagraph(student.dosenPembimbing, {
                  align: AlignmentType.CENTER,
                }),
              ],
        }),
      ],
    });
  });

  const studentTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
      left: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
      right: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
    },
    rows: [headerRow, ...bodyRows],
  });

  const doc = new Document({
    sections: [
      // Section (Landscape): Lampiran Nota Dinas + Tabel Daftar Pembimbing
      {
        properties: {
          page: {
            size: {
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: {
              top: 720,
              right: 900,
              bottom: 720,
              left: 900,
            },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: "Lampiran Nota Dinas",
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: `Nomor : ${nomorText}`,
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: `Tanggal: ${tanggalSurat}`,
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),

          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "DAFTAR PEGAWAI YANG DITUGASKAN MEMBIMBING MAHASISWA MAGANG",
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: "PROGRAM STUDI REKAYASA PERANGKAT LUNAK",
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),

          studentTable,

          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { before: 320, after: 900 },
            children: [
              new TextRun({
                text: "Ketua,",
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: params.kaprodiNama,
                bold: true,
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: `NIP ${params.kaprodiNip}`,
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),
        ],
      },
    ],
  });

  return Packer.toBuffer(doc);
}
