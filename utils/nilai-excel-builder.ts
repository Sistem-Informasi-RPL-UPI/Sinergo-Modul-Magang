import ExcelJS from "exceljs";
import {
  UPI_GRADE_SCALE,
  convertScoreToLetterGrade,
} from "@/utils/grade-converter";

export interface ExcelRubrikComponent {
  id: string;
  namaKomponen: string;
  bobotPersen: number;
}

export interface ExcelStudentGradeRow {
  nim: string;
  nama: string;
  status: "NF" | "NS";
  scoresByComponentId: Record<string, number | null>;
  nilaiAkhir: number | null;
}

export interface BuildNilaiKonversiExcelParams {
  kodeMk: string;
  namaMk: string;
  sks: number;
  instructorName: string;
  academicYear: string;
  semesterLabel: string;
  prodi?: string;
  components: ExcelRubrikComponent[];
  students: ExcelStudentGradeRow[];
  issueDate?: Date;
}

function colLetter(colNumber: number): string {
  let n = colNumber;
  let letter = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

function sanitizeFileSegment(value: string): string {
  return value.replace(/[<>:"/\\|?*]+/g, "").replace(/\s+/g, " ").trim();
}

function buildNestedGradeFormula(
  scoreCellRef: string,
  kind: "gp" | "grade",
): string {
  const lowest = UPI_GRADE_SCALE[UPI_GRADE_SCALE.length - 1];
  let expr = kind === "gp" ? String(lowest.bobotMutu) : `"${lowest.nilaiHuruf}"`;

  for (let i = UPI_GRADE_SCALE.length - 2; i >= 0; i--) {
    const item = UPI_GRADE_SCALE[i];
    const val = kind === "gp" ? String(item.bobotMutu) : `"${item.nilaiHuruf}"`;
    expr = `IF(${scoreCellRef}>=${item.minScore},${val},${expr})`;
  }

  return `IF(${scoreCellRef}="","",${expr})`;
}

export function buildNilaiExcelFileName(params: {
  kodeMk: string;
  namaMk: string;
  allFinal: boolean;
}): string {
  const statusTag = params.allFinal ? "NF" : "NS";
  const kode = sanitizeFileSegment(params.kodeMk);
  const nama = sanitizeFileSegment(params.namaMk);
  return `Nilai Konversi MBKM - ${kode} - ${nama} (${statusTag}) - Ok.xlsx`;
}

export async function buildNilaiKonversiExcelBuffer(
  params: BuildNilaiKonversiExcelParams,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SI RPL UPI - Portal Magang";
  workbook.created = params.issueDate ?? new Date();

  const components: ExcelRubrikComponent[] =
    params.components.length > 0
      ? params.components
      : [{ id: "default-mbkm", namaKomponen: "Nilai MBKM", bobotPersen: 100 }];

  const wsNa = workbook.addWorksheet("NA", {
    views: [{ showGridLines: true }],
    pageSetup: {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  const borderEdge: ExcelJS.Border = {
    style: "thin",
    color: { argb: "FF595959" },
  };
  const thinBorder: Partial<ExcelJS.Borders> = {
    top: borderEdge,
    left: borderEdge,
    bottom: borderEdge,
    right: borderEdge,
  };
  const greenFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFE2EFD9" },
  };
  const blueFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFDEEAF6" },
  };

  // Column indices (mulai dari Kolom A / 1 tanpa whitespace kiri)
  const noCol = 1; // A
  const nimCol = 2; // B
  const nameCol = 3; // C
  const compStartCol = 4; // D
  const compEndCol = compStartCol + components.length - 1;
  const totalCol = compEndCol + 1;
  const gpCol = totalCol + 1;
  const gradeCol = gpCol + 1;
  const statusCol = gradeCol + 1;

  const compStartLetter = colLetter(compStartCol);
  const compEndLetter = colLetter(compEndCol);
  const totalColLetter = colLetter(totalCol);

  const prodiName = params.prodi?.trim() || "Rekayasa Perangkat Lunak";

  // Row 1: Title
  wsNa.mergeCells(1, noCol, 1, statusCol);
  const titleCell = wsNa.getCell(1, noCol);
  titleCell.value = "Course Result";
  titleCell.font = {
    name: "Calibri",
    size: 14,
    bold: true,
    color: { argb: "FF111827" },
  };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  wsNa.getRow(1).height = 28;

  // Rows 2-5: Metadata Institusi & Periode (lebar penuh sejajar tabel)
  const metaRows: ReadonlyArray<{ row: number; text: string; bold: boolean }> = [
    { row: 2, text: "Universitas Pendidikan Indonesia", bold: true },
    { row: 3, text: prodiName, bold: true },
    { row: 4, text: `Academic Year: ${params.academicYear}`, bold: false },
    { row: 5, text: `Semester: ${params.semesterLabel}`, bold: false },
  ];

  for (const meta of metaRows) {
    wsNa.mergeCells(meta.row, noCol, meta.row, statusCol);
    wsNa.getRow(meta.row).height = 20;
    const cell = wsNa.getCell(meta.row, noCol);
    cell.value = meta.text;
    cell.font = {
      name: "Calibri",
      size: meta.bold ? 11 : 10.5,
      bold: meta.bold,
      color: { argb: "FF111827" },
    };
    cell.alignment = { horizontal: "left", vertical: "middle", indent: 1 };

    for (let c = noCol; c <= statusCol; c++) {
      const target = wsNa.getCell(meta.row, c);
      target.fill = greenFill;
      target.border = {
        top: meta.row === 2 ? borderEdge : undefined,
        bottom: meta.row === 5 ? borderEdge : undefined,
        left: c === noCol ? borderEdge : undefined,
        right: c === statusCol ? borderEdge : undefined,
      };
    }
  }

  // Row 6: Baris pemisah antara blok metadata dan tabel utama
  wsNa.getRow(6).height = 12;

  // Rows 7-9: Table Headers
  const headerTopRow = 7;
  const headerCompRow = 8;
  const headerWeightRow = 9;

  wsNa.mergeCells(headerTopRow, noCol, headerWeightRow, noCol);
  wsNa.getCell(headerTopRow, noCol).value = "No";

  wsNa.mergeCells(headerTopRow, nimCol, headerWeightRow, nimCol);
  wsNa.getCell(headerTopRow, nimCol).value = "Student ID";

  wsNa.mergeCells(headerTopRow, nameCol, headerWeightRow, nameCol);
  wsNa.getCell(headerTopRow, nameCol).value = "Student Name";

  wsNa.mergeCells(headerTopRow, compStartCol, headerTopRow, totalCol);
  wsNa.getCell(headerTopRow, compStartCol).value = "Komponen Penilaian";

  wsNa.mergeCells(headerTopRow, gpCol, headerWeightRow, gpCol);
  wsNa.getCell(headerTopRow, gpCol).value = "Grade\nPoints";

  wsNa.mergeCells(headerTopRow, gradeCol, headerWeightRow, gradeCol);
  wsNa.getCell(headerTopRow, gradeCol).value = "Grade";

  wsNa.mergeCells(headerTopRow, statusCol, headerWeightRow, statusCol);
  wsNa.getCell(headerTopRow, statusCol).value = "Status (NF / NS)";

  // Dynamic Rubric Component Headers (Row 7) & Weights (Row 8)
  components.forEach((comp, idx) => {
    const col = compStartCol + idx;

    const nameCell = wsNa.getCell(headerCompRow, col);
    nameCell.value = comp.namaKomponen;
    nameCell.fill = greenFill;
    nameCell.font = { name: "Calibri", size: 10, bold: true };
    nameCell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };
    nameCell.border = thinBorder;

    const weightCell = wsNa.getCell(headerWeightRow, col);
    weightCell.value = Number(comp.bobotPersen);
    weightCell.fill = blueFill;
    weightCell.font = { name: "Calibri", size: 10, bold: true };
    weightCell.alignment = { horizontal: "center", vertical: "middle" };
    weightCell.numFmt = "0";
    weightCell.border = thinBorder;
  });

  // Total Header (Row 7) & Total Weight Formula (Row 8)
  const totalHeaderCell = wsNa.getCell(headerCompRow, totalCol);
  totalHeaderCell.value = "Total";
  totalHeaderCell.fill = greenFill;
  totalHeaderCell.font = { name: "Calibri", size: 10, bold: true };
  totalHeaderCell.alignment = { horizontal: "center", vertical: "middle" };
  totalHeaderCell.border = thinBorder;

  const totalWeightSum = components.reduce(
    (sum, c) => sum + Number(c.bobotPersen),
    0,
  );
  const totalWeightCell = wsNa.getCell(headerWeightRow, totalCol);
  totalWeightCell.value = {
    formula: `SUM(${compStartLetter}${headerWeightRow}:${compEndLetter}${headerWeightRow})`,
    result: totalWeightSum,
  };
  totalWeightCell.fill = greenFill;
  totalWeightCell.font = { name: "Calibri", size: 10, bold: true };
  totalWeightCell.alignment = { horizontal: "center", vertical: "middle" };
  totalWeightCell.numFmt = "0";
  totalWeightCell.border = thinBorder;

  // Style static merged header cells & full border on all header cells
  for (const col of [noCol, nimCol, nameCol, gpCol, gradeCol, statusCol]) {
    const topCell = wsNa.getCell(headerTopRow, col);
    topCell.fill = greenFill;
    topCell.font = { name: "Calibri", size: 10, bold: true };
    topCell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };
    for (let r = headerTopRow; r <= headerWeightRow; r++) {
      const cell = wsNa.getCell(r, col);
      cell.fill = greenFill;
      cell.border = thinBorder;
    }
  }

  const compGroupCell = wsNa.getCell(headerTopRow, compStartCol);
  compGroupCell.fill = greenFill;
  compGroupCell.font = { name: "Calibri", size: 10, bold: true };
  compGroupCell.alignment = { horizontal: "center", vertical: "middle" };
  for (let c = compStartCol; c <= totalCol; c++) {
    const cell = wsNa.getCell(headerTopRow, c);
    cell.fill = greenFill;
    cell.border = thinBorder;
  }

  // Row heights (dinamis untuk Row 7 agar teks komponen tidak terpotong)
  const compColWidth = components.length === 1 ? 18 : 22;
  const charsPerLine = Math.max(12, compColWidth - 3);
  const maxCompLines = components.reduce((max, comp) => {
    const lines = Math.max(1, Math.ceil(comp.namaKomponen.trim().length / charsPerLine));
    return Math.max(max, lines);
  }, 1);

  wsNa.getRow(headerTopRow).height = 22;
  wsNa.getRow(headerCompRow).height = Math.max(30, maxCompLines * 15 + 10);
  wsNa.getRow(headerWeightRow).height = 22;

  // Student Rows (langsung mulai di Row 9 tanpa baris kosong)
  const firstStudentRow = headerWeightRow + 1;

  params.students.forEach((student, idx) => {
    const r = firstStudentRow + idx;
    wsNa.getRow(r).height = 22;

    const noCell = wsNa.getCell(r, noCol);
    noCell.value = idx + 1;
    noCell.alignment = { horizontal: "center", vertical: "middle" };

    const nimCell = wsNa.getCell(r, nimCol);
    nimCell.value = student.nim;
    nimCell.numFmt = "@";
    nimCell.alignment = { horizontal: "center", vertical: "middle" };

    const nameCell = wsNa.getCell(r, nameCol);
    nameCell.value = student.nama.toUpperCase();
    nameCell.alignment = { horizontal: "left", vertical: "middle", indent: 1 };

    let hasAnyScore = false;
    let weightedSum = 0;

    components.forEach((comp, compIdx) => {
      const col = compStartCol + compIdx;
      const rawScore = student.scoresByComponentId[comp.id];
      const cell = wsNa.getCell(r, col);
      if (typeof rawScore === "number" && Number.isFinite(rawScore)) {
        hasAnyScore = true;
        weightedSum += (rawScore * comp.bobotPersen) / 100;
        cell.value = rawScore;
        cell.numFmt = "0";
      } else if (
        components.length === 1 &&
        typeof student.nilaiAkhir === "number" &&
        Number.isFinite(student.nilaiAkhir)
      ) {
        hasAnyScore = true;
        weightedSum = student.nilaiAkhir;
        cell.value = student.nilaiAkhir;
        cell.numFmt = "0";
      } else {
        cell.value = null;
      }
      cell.alignment = { horizontal: "center", vertical: "middle" };
      cell.font = { name: "Calibri", size: 10 };
      cell.border = thinBorder;
    });

    const computedRounded = hasAnyScore ? Math.round(weightedSum) : null;
    const converted =
      computedRounded !== null
        ? convertScoreToLetterGrade(Math.min(100, Math.max(0, computedRounded)))
        : null;

    const totalFormula =
      components.length === 1
        ? `IF(COUNT(${compStartLetter}${r})=0,"",ROUND(${compStartLetter}${r}*${compStartLetter}$${headerWeightRow}/100,0))`
        : `IF(COUNT(${compStartLetter}${r}:${compEndLetter}${r})=0,"",ROUND(SUMPRODUCT(${compStartLetter}${r}:${compEndLetter}${r},${compStartLetter}$${headerWeightRow}:${compEndLetter}$${headerWeightRow})/100,0))`;

    const totalCell = wsNa.getCell(r, totalCol);
    totalCell.value = {
      formula: totalFormula,
      result: computedRounded ?? "",
    };
    totalCell.numFmt = "0";
    totalCell.alignment = { horizontal: "center", vertical: "middle" };

    const scoreRef = `${totalColLetter}${r}`;
    const gpCell = wsNa.getCell(r, gpCol);
    gpCell.value = {
      formula: buildNestedGradeFormula(scoreRef, "gp"),
      result: converted ? converted.bobotMutu : "",
    };
    gpCell.numFmt = "0.0";
    gpCell.alignment = { horizontal: "center", vertical: "middle" };

    const gradeCell = wsNa.getCell(r, gradeCol);
    gradeCell.value = {
      formula: buildNestedGradeFormula(scoreRef, "grade"),
      result: converted ? converted.nilaiHuruf : "",
    };
    gradeCell.alignment = { horizontal: "center", vertical: "middle" };

    const statusCell = wsNa.getCell(r, statusCol);
    statusCell.value = student.status;
    statusCell.alignment = { horizontal: "center", vertical: "middle" };

    for (const c of [noCol, nimCol, nameCol, totalCol, gpCol, gradeCol, statusCol]) {
      const cell = wsNa.getCell(r, c);
      cell.font = {
        name: "Calibri",
        size: 10,
        bold: c === totalCol || c === gradeCol,
      };
      cell.border = thinBorder;
    }
  });

  const lastStudentRow =
    params.students.length > 0
      ? firstStudentRow + params.students.length - 1
      : headerWeightRow;

  // Footer (Legend + Issue Date + Reviewed by)
  const spacerAfterTableRow = lastStudentRow + 1;
  wsNa.getRow(spacerAfterTableRow).height = 10;

  const legendRow = spacerAfterTableRow + 1;
  wsNa.getRow(legendRow).height = 19;
  wsNa.getCell(legendRow, noCol).value = "NF";
  wsNa.getCell(legendRow, noCol).font = { name: "Calibri", size: 10, bold: true };
  wsNa.getCell(legendRow, noCol).alignment = { horizontal: "center", vertical: "middle" };
  wsNa.mergeCells(legendRow, nimCol, legendRow, nameCol);
  wsNa.getCell(legendRow, nimCol).value = "Nilai Final";
  wsNa.getCell(legendRow, nimCol).font = { name: "Calibri", size: 10 };
  wsNa.getCell(legendRow, nimCol).alignment = { horizontal: "left", vertical: "middle" };

  const nsRow = legendRow + 1;
  wsNa.getRow(nsRow).height = 19;
  wsNa.getCell(nsRow, noCol).value = "NS";
  wsNa.getCell(nsRow, noCol).font = { name: "Calibri", size: 10, bold: true };
  wsNa.getCell(nsRow, noCol).alignment = { horizontal: "center", vertical: "middle" };
  wsNa.mergeCells(nsRow, nimCol, nsRow, nameCol);
  wsNa.getCell(nsRow, nimCol).value = "Nilai Sementara";
  wsNa.getCell(nsRow, nimCol).font = { name: "Calibri", size: 10 };
  wsNa.getCell(nsRow, nimCol).alignment = { horizontal: "left", vertical: "middle" };

  const spacerBeforeIssueRow = nsRow + 1;
  wsNa.getRow(spacerBeforeIssueRow).height = 8;

  const issueDateStr = (params.issueDate ?? new Date()).toLocaleDateString(
    "id-ID",
    {
      day: "2-digit",
      month: "long",
      year: "numeric",
    },
  );
  const issueRow = spacerBeforeIssueRow + 1;
  wsNa.getRow(issueRow).height = 19;
  wsNa.mergeCells(issueRow, noCol, issueRow, nimCol);
  wsNa.getCell(issueRow, noCol).value = "Issue Date:";
  wsNa.getCell(issueRow, noCol).font = { name: "Calibri", size: 10, bold: true };
  wsNa.getCell(issueRow, noCol).alignment = { horizontal: "left", vertical: "middle" };
  wsNa.mergeCells(issueRow, nameCol, issueRow, Math.min(statusCol, nameCol + 1));
  wsNa.getCell(issueRow, nameCol).value = issueDateStr;
  wsNa.getCell(issueRow, nameCol).font = { name: "Calibri", size: 10 };
  wsNa.getCell(issueRow, nameCol).alignment = { horizontal: "left", vertical: "middle" };

  const reviewedLabelRow = issueRow + 1;
  wsNa.getRow(reviewedLabelRow).height = 19;
  wsNa.mergeCells(reviewedLabelRow, noCol, reviewedLabelRow, nimCol);
  wsNa.getCell(reviewedLabelRow, noCol).value = "Reviewed by:";
  wsNa.getCell(reviewedLabelRow, noCol).font = { name: "Calibri", size: 10, bold: true };
  wsNa.getCell(reviewedLabelRow, noCol).alignment = { horizontal: "left", vertical: "middle" };

  const reviewerNameRow = reviewedLabelRow + 1;
  wsNa.getRow(reviewerNameRow).height = 19;
  wsNa.mergeCells(reviewerNameRow, noCol, reviewerNameRow, Math.min(statusCol, nameCol + 1));
  wsNa.getCell(reviewerNameRow, noCol).value = `1) ${params.instructorName}`;
  wsNa.getCell(reviewerNameRow, noCol).font = { name: "Calibri", size: 10 };
  wsNa.getCell(reviewerNameRow, noCol).alignment = {
    horizontal: "left",
    vertical: "middle",
    indent: 1,
  };

  // Column Widths
  const maxStudentNameLen = params.students.reduce(
    (max, s) => Math.max(max, s.nama.trim().length),
    0,
  );
  wsNa.getColumn(noCol).width = 6;
  wsNa.getColumn(nimCol).width = 16;
  wsNa.getColumn(nameCol).width = Math.min(42, Math.max(28, maxStudentNameLen + 4));
  for (let c = compStartCol; c <= compEndCol; c++) {
    wsNa.getColumn(c).width = compColWidth;
  }
  wsNa.getColumn(totalCol).width = 11;
  wsNa.getColumn(gpCol).width = 13;
  wsNa.getColumn(gradeCol).width = 10;
  wsNa.getColumn(statusCol).width = 16;

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
