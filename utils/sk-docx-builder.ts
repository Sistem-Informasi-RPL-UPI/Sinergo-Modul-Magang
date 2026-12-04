import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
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
  jenisSk: JenisDokumenSk;
  nomorUsulan?: string;
  namaSemester: string;
  kaprodiNama: string;
  kaprodiNip: string;
  students: SkUsulanStudentRow[];
  generatedAt?: Date;
}

const JENIS_SK_LABEL: Record<JenisDokumenSk, string> = {
  SK_PENUGASAN: "SK Penugasan Magang Mahasiswa",
  SK_PEMBIMBING: "SK Dosen Pembimbing Magang UPI",
  SK_KUNJUNG_LAPANGAN: "SK Dosen Kunjung Lapangan Magang",
};

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function cellParagraph(text: string, bold = false, center = false): Paragraph {
  return new Paragraph({
    alignment: center ? AlignmentType.CENTER : AlignmentType.LEFT,
    spacing: { before: 60, after: 60 },
    children: [
      new TextRun({
        text,
        bold,
        size: 18, // 9pt
        font: "Times New Roman",
      }),
    ],
  });
}

export async function buildSkUsulanDocxBuffer(
  params: BuildSkUsulanDocxParams,
): Promise<Buffer> {
  const tanggalSurat = dateFormatter.format(params.generatedAt ?? new Date());
  const jenisLabel = JENIS_SK_LABEL[params.jenisSk];
  const nomorText = params.nomorUsulan?.trim() || "....../UN40.C10/PK.01/2026";

  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      new TableCell({
        width: { size: 6, type: WidthType.PERCENTAGE },
        shading: { fill: "EEF2FF" },
        children: [cellParagraph("No", true, true)],
      }),
      new TableCell({
        width: { size: 18, type: WidthType.PERCENTAGE },
        shading: { fill: "EEF2FF" },
        children: [cellParagraph("Mahasiswa (NIM)", true)],
      }),
      new TableCell({
        width: { size: 20, type: WidthType.PERCENTAGE },
        shading: { fill: "EEF2FF" },
        children: [cellParagraph("Instansi & Posisi", true)],
      }),
      new TableCell({
        width: { size: 14, type: WidthType.PERCENTAGE },
        shading: { fill: "EEF2FF" },
        children: [cellParagraph("Periode", true)],
      }),
      new TableCell({
        width: { size: 16, type: WidthType.PERCENTAGE },
        shading: { fill: "EEF2FF" },
        children: [cellParagraph("Dosen Pembimbing", true)],
      }),
      new TableCell({
        width: { size: 12, type: WidthType.PERCENTAGE },
        shading: { fill: "EEF2FF" },
        children: [cellParagraph("Pembimbing Lapangan", true)],
      }),
      new TableCell({
        width: { size: 14, type: WidthType.PERCENTAGE },
        shading: { fill: "EEF2FF" },
        children: [cellParagraph("MK Konversi", true)],
      }),
    ],
  });

  const bodyRows = params.students.map(
    (student, index) =>
      new TableRow({
        children: [
          new TableCell({
            children: [cellParagraph(String(index + 1), false, true)],
          }),
          new TableCell({
            children: [
              cellParagraph(`${student.nama}\nNIM ${student.nim}`, false),
            ],
          }),
          new TableCell({
            children: [
              cellParagraph(
                `${student.namaInstansi}\n(${student.posisi})`,
                false,
              ),
            ],
          }),
          new TableCell({
            children: [
              cellParagraph(
                `${student.tanggalMulai} s.d. ${student.tanggalSelesai}`,
                false,
              ),
            ],
          }),
          new TableCell({
            children: [cellParagraph(student.dosenPembimbing, false)],
          }),
          new TableCell({
            children: [
              cellParagraph(student.pembimbingLapangan?.trim() || "-", false),
            ],
          }),
          new TableCell({
            children: [
              cellParagraph(
                student.mkKonversiList.length > 0
                  ? student.mkKonversiList.join(", ")
                  : "-",
                false,
              ),
            ],
          }),
        ],
      }),
  );

  const studentTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
      left: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
      right: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
    },
    rows: [headerRow, ...bodyRows],
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1080,
              right: 1080,
              bottom: 1080,
              left: 1080,
            },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "KEMENTERIAN PENDIDIKAN TINGGI, SAINS, DAN TEKNOLOGI",
                bold: true,
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "UNIVERSITAS PENDIDIKAN INDONESIA",
                bold: true,
                size: 26,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "PROGRAM STUDI REKAYASA PERANGKAT LUNAK — KAMPUS UPI DI CIBIRU",
                bold: true,
                size: 20,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            border: {
              bottom: { style: BorderStyle.DOUBLE, size: 12, color: "0F172A" },
            },
            children: [
              new TextRun({
                text: "Jl. Pendidikan No. 15, Cibiru Wetan, Kec. Cileunyi, Kab. Bandung, Jawa Barat 40625",
                size: 18,
                font: "Times New Roman",
              }),
            ],
          }),

          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 160, after: 80 },
            children: [
              new TextRun({
                text: "USULAN PENERBITAN SURAT KEPUTUSAN (SK)",
                bold: true,
                underline: {},
                size: 24,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: `${jenisLabel} · Semester ${params.namaSemester}`,
                bold: true,
                size: 20,
                font: "Times New Roman",
              }),
            ],
          }),

          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `Nomor Usulan   : ${nomorText}`,
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `Lampiran       : 1 (satu) berkas daftar mahasiswa`,
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: `Perihal        : Usulan Penerbitan ${jenisLabel}`,
                bold: true,
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),

          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 160 },
            children: [
              new TextRun({
                text: `Dengan hormat, melalui surat ini Program Studi Rekayasa Perangkat Lunak mengajukan usulan penerbitan ${jenisLabel} untuk periode Semester ${params.namaSemester} bagi mahasiswa berikut yang pendataan magangnya telah diverifikasi:`,
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),

          studentTable,

          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 200, after: 320 },
            children: [
              new TextRun({
                text: "Demikian surat usulan penerbitan Surat Keputusan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.",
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
                text: `Bandung, ${tanggalSurat}`,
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
                text: "Diusulkan oleh,",
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 900 },
            children: [
              new TextRun({
                text: "Ketua Program Studi Rekayasa Perangkat Lunak",
                bold: true,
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
                underline: {},
                size: 22,
                font: "Times New Roman",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: `NIP. ${params.kaprodiNip}`,
                size: 20,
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
