import ExcelJS from "exceljs";
import { convertScoreToLetterGrade } from "@/utils/grade-converter";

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

const UPI_MAIN_SCALE: ReadonlyArray<{
  min: number;
  max: number;
  code: number;
  value: number;
  grade: string;
}> = [
  { min: 92, max: 100.0, code: 1, value: 4.0, grade: "A" },
  { min: 86, max: 91.9, code: 2, value: 3.7, grade: "A-" },
  { min: 81, max: 85.9, code: 3, value: 3.3, grade: "B+" },
  { min: 76, max: 80.9, code: 4, value: 3.0, grade: "B" },
  { min: 71, max: 75.9, code: 5, value: 2.7, grade: "B-" },
  { min: 66, max: 70.9, code: 6, value: 2.3, grade: "C+" },
  { min: 60, max: 65.9, code: 7, value: 2.0, grade: "C" },
  { min: 55, max: 59.9, code: 8, value: 1.0, grade: "D" },
  { min: 0, max: 54.9, code: 9, value: 0.0, grade: "E" },
];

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

  const wsNa = workbook.addWorksheet("NA");
  const wsMain = workbook.addWorksheet("Main");

  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: "FFBFBFBF" } },
    left: { style: "thin", color: { argb: "FFBFBFBF" } },
    bottom: { style: "thin", color: { argb: "FFBFBFBF" } },
    right: { style: "thin", color: { argb: "FFBFBFBF" } },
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
  const yellowFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFFFFF00" },
  };

  // --- Sheet 2: Main (Skala Grade UPI) ---
  wsMain.mergeCells("B2:D2");
  wsMain.getCell("B2").value = "Range";
  wsMain.getCell("E2").value = "Code";
  wsMain.getCell("F2").value = "Value";
  wsMain.getCell("G2").value = "Grade";

  for (let c = 2; c <= 7; c++) {
    const cell = wsMain.getCell(2, c);
    cell.font = { name: "Calibri", size: 11, bold: true };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.fill = greenFill;
    cell.border = thinBorder;
  }

  UPI_MAIN_SCALE.forEach((row, idx) => {
    const r = 3 + idx;
    wsMain.getCell(r, 2).value = row.min;
    wsMain.getCell(r, 3).value = "-";
    wsMain.getCell(r, 4).value = row.max;
    wsMain.getCell(r, 4).numFmt = "0.0";
    wsMain.getCell(r, 5).value = row.code;
    wsMain.getCell(r, 6).value = row.value;
    wsMain.getCell(r, 6).numFmt = "0.0";
    wsMain.getCell(r, 7).value = row.grade;

    for (let c = 2; c <= 7; c++) {
      const cell = wsMain.getCell(r, c);
      cell.font = { name: "Calibri", size: 11 };
      cell.alignment = { horizontal: "center", vertical: "middle" };
      cell.border = thinBorder;
    }
  });

  wsMain.columns = [
    { width: 4 },
    { width: 8 },
    { width: 4 },
    { width: 8 },
    { width: 8 },
    { width: 10 },
    { width: 10 },
  ];

  // --- Sheet 1: NA ---
  const compStartCol = 5; // E
  const compEndCol = compStartCol + components.length - 1;
  const totalCol = compEndCol + 1;
  const gpCol = totalCol + 1;
  const gradeCol = gpCol + 1;
  const statusCol = gradeCol + 1;

  // Right-side Course Information block starts 2 columns after Status
  const infoStartCol = statusCol + 2; // K when K=1
  const infoLabelStartCol = infoStartCol + 1; // L
  const infoLabelEndCol = infoLabelStartCol + 1; // M
  const infoValStartCol = infoLabelEndCol + 1; // N
  const distTotalCol = infoValStartCol + UPI_MAIN_SCALE.length; // Total column in distribution table

  const prodiName = params.prodi?.trim() || "Rekayasa Perangkat Lunak";

  // Title Row 1
  wsNa.mergeCells(1, 2, 1, gradeCol);
  wsNa.getCell(1, 2).value = "Course Result";
  wsNa.getCell(1, 2).font = { name: "Calibri", size: 14, bold: true };
  wsNa.getCell(1, 2).alignment = { horizontal: "center", vertical: "middle" };

  wsNa.mergeCells(1, infoLabelStartCol, 1, distTotalCol);
  wsNa.getCell(1, infoLabelStartCol).value =
    "Course Information and Grades Distribution";
  wsNa.getCell(1, infoLabelStartCol).font = {
    name: "Calibri",
    size: 14,
    bold: true,
  };
  wsNa.getCell(1, infoLabelStartCol).alignment = {
    horizontal: "center",
    vertical: "middle",
  };

  // Left Header Metadata (Rows 3-6) linked to Right Info Block
  const infoStartLetter = colLetter(infoStartCol);
  const infoValLetter = colLetter(infoValStartCol);

  wsNa.mergeCells("A3:D3");
  wsNa.getCell("A3").value = {
    formula: `${infoStartLetter}3`,
    result: "Universitas Pendidikan Indonesia",
  };
  wsNa.mergeCells("A4:D4");
  wsNa.getCell("A4").value = {
    formula: `${infoStartLetter}4`,
    result: prodiName,
  };
  wsNa.mergeCells("A5:D5");
  wsNa.getCell("A5").value = {
    formula: `"Academic Year: "&${infoValLetter}14`,
    result: `Academic Year: ${params.academicYear}`,
  };
  wsNa.mergeCells("A6:D6");
  wsNa.getCell("A6").value = {
    formula: `"Semester: "&${infoValLetter}13`,
    result: `Semester: ${params.semesterLabel}`,
  };

  for (let r = 3; r <= 6; r++) {
    wsNa.mergeCells(r, compStartCol, r, gradeCol);
    const leftCell = wsNa.getCell(r, 1);
    leftCell.font = { name: "Calibri", size: 11, bold: r <= 4 };
    leftCell.fill = greenFill;
    wsNa.getCell(r, compStartCol).fill = greenFill;
  }

  // Right Institution Header
  wsNa.mergeCells(3, infoStartCol, 3, infoValStartCol + 3);
  wsNa.getCell(3, infoStartCol).value = "Universitas Pendidikan Indonesia";
  wsNa.getCell(3, infoStartCol).font = { name: "Calibri", size: 12, bold: true };

  wsNa.mergeCells(4, infoStartCol, 4, infoValStartCol + 3);
  wsNa.getCell(4, infoStartCol).value = prodiName;
  wsNa.getCell(4, infoStartCol).font = { name: "Calibri", size: 11, bold: true };

  // Table Headers (Rows 8-10)
  wsNa.mergeCells("B8:B10");
  wsNa.getCell("B8").value = "No";
  wsNa.mergeCells("C8:C10");
  wsNa.getCell("C8").value = "Student ID";
  wsNa.mergeCells("D8:D10");
  wsNa.getCell("D8").value = "Student Name";

  wsNa.mergeCells(8, compStartCol, 8, totalCol);
  wsNa.getCell(8, compStartCol).value = "Komponen Penilaian";

  wsNa.mergeCells(8, gpCol, 10, gpCol);
  wsNa.getCell(8, gpCol).value = "Grade\nPoints";
  wsNa.mergeCells(8, gradeCol, 10, gradeCol);
  wsNa.getCell(8, gradeCol).value = "Grade";
  wsNa.mergeCells(8, statusCol, 10, statusCol);
  wsNa.getCell(8, statusCol).value = "Status (NF / NS)";

  // Dynamic Rubric Component Headers (Row 9) and Weights (Row 10)
  components.forEach((comp, idx) => {
    const col = compStartCol + idx;
    const nameCell = wsNa.getCell(9, col);
    nameCell.value = comp.namaKomponen;
    nameCell.fill = greenFill;
    nameCell.font = { name: "Calibri", size: 10, bold: true };
    nameCell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };
    nameCell.border = thinBorder;

    const weightCell = wsNa.getCell(10, col);
    weightCell.value = Number(comp.bobotPersen);
    weightCell.fill = blueFill;
    weightCell.font = { name: "Calibri", size: 10, bold: true };
    weightCell.alignment = { horizontal: "center", vertical: "middle" };
    weightCell.numFmt = "0";
    weightCell.border = thinBorder;
  });

  // Total Header (Row 9) & Total Weight Formula (Row 10)
  const compStartLetter = colLetter(compStartCol);
  const compEndLetter = colLetter(compEndCol);
  const totalColLetter = colLetter(totalCol);
  const gpColLetter = colLetter(gpCol);
  const gradeColLetter = colLetter(gradeCol);

  wsNa.getCell(9, totalCol).value = "Total";
  wsNa.getCell(9, totalCol).fill = greenFill;
  wsNa.getCell(9, totalCol).font = { name: "Calibri", size: 10, bold: true };
  wsNa.getCell(9, totalCol).alignment = {
    horizontal: "center",
    vertical: "middle",
  };
  wsNa.getCell(9, totalCol).border = thinBorder;

  wsNa.getCell(10, totalCol).value = {
    formula: `SUM(${compStartLetter}10:${compEndLetter}10)`,
    result: 100,
  };
  wsNa.getCell(10, totalCol).fill = greenFill;
  wsNa.getCell(10, totalCol).font = { name: "Calibri", size: 10, bold: true };
  wsNa.getCell(10, totalCol).alignment = {
    horizontal: "center",
    vertical: "middle",
  };
  wsNa.getCell(10, totalCol).numFmt = "0";
  wsNa.getCell(10, totalCol).border = thinBorder;

  // Style static header cells (B8:D10, compStartCol..totalCol row 8, gp/grade/status)
  for (const col of [2, 3, 4, gpCol, gradeCol, statusCol]) {
    const cell = wsNa.getCell(8, col);
    cell.fill = greenFill;
    cell.font = { name: "Calibri", size: 10, bold: true };
    cell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };
    for (let r = 8; r <= 10; r++) {
      wsNa.getCell(r, col).border = thinBorder;
    }
  }
  const compTitleCell = wsNa.getCell(8, compStartCol);
  compTitleCell.fill = greenFill;
  compTitleCell.font = { name: "Calibri", size: 10, bold: true };
  compTitleCell.alignment = { horizontal: "center", vertical: "middle" };
  for (let c = compStartCol; c <= totalCol; c++) {
    wsNa.getCell(8, c).border = thinBorder;
  }

  wsNa.getRow(8).height = 20;
  wsNa.getRow(9).height = 26;
  wsNa.getRow(10).height = 20;

  // Student Rows (starting at Row 13)
  const firstStudentRow = 13;
  const gradeCounts: Record<string, number> = {};
  for (const g of UPI_MAIN_SCALE) {
    gradeCounts[g.grade] = 0;
  }

  params.students.forEach((student, idx) => {
    const r = firstStudentRow + idx;
    wsNa.getCell(r, 2).value = idx + 1;
    wsNa.getCell(r, 2).alignment = { horizontal: "center", vertical: "middle" };
    wsNa.getCell(r, 3).value = student.nim;
    wsNa.getCell(r, 3).alignment = { horizontal: "center", vertical: "middle" };
    wsNa.getCell(r, 4).value = student.nama.toUpperCase();
    wsNa.getCell(r, 4).alignment = { horizontal: "left", vertical: "middle" };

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

    if (converted) {
      gradeCounts[converted.nilaiHuruf] =
        (gradeCounts[converted.nilaiHuruf] ?? 0) + 1;
    }

    const totalFormula =
      components.length === 1
        ? `IF(COUNT(${compStartLetter}${r})=0,"",ROUND(${compStartLetter}${r}*${compStartLetter}$10/100,0))`
        : `IF(COUNT(${compStartLetter}${r}:${compEndLetter}${r})=0,"",ROUND(SUMPRODUCT(${compStartLetter}${r}:${compEndLetter}${r},${compStartLetter}$10:${compEndLetter}$10)/100,0))`;

    const totalCell = wsNa.getCell(r, totalCol);
    totalCell.value = {
      formula: totalFormula,
      result: computedRounded ?? "",
    };
    totalCell.numFmt = "0";
    totalCell.alignment = { horizontal: "center", vertical: "middle" };

    const gpCell = wsNa.getCell(r, gpCol);
    gpCell.value = {
      formula: `IF(${totalColLetter}${r}="","",VLOOKUP(MATCH(${totalColLetter}${r},Main!$D$3:$D$11,-1),Main!$E$3:$F$11,2))`,
      result: converted ? converted.bobotMutu : "",
    };
    gpCell.numFmt = "0.0";
    gpCell.alignment = { horizontal: "center", vertical: "middle" };

    const gradeCell = wsNa.getCell(r, gradeCol);
    gradeCell.value = {
      formula: `IF(${gpColLetter}${r}="","",VLOOKUP(${gpColLetter}${r},Main!$F$3:$G$11,2,FALSE))`,
      result: converted ? converted.nilaiHuruf : "",
    };
    gradeCell.alignment = { horizontal: "center", vertical: "middle" };

    const statusCell = wsNa.getCell(r, statusCol);
    statusCell.value = student.status;
    statusCell.alignment = { horizontal: "center", vertical: "middle" };

    for (const c of [2, 3, 4, totalCol, gpCol, gradeCol, statusCol]) {
      wsNa.getCell(r, c).font = { name: "Calibri", size: 10 };
      wsNa.getCell(r, c).border = thinBorder;
    }
  });

  const lastStudentRow = Math.max(
    firstStudentRow,
    firstStudentRow + params.students.length - 1,
  );

  // Legend & Footer under student table
  const legendRow = lastStudentRow + 2;
  wsNa.getCell(legendRow, 2).value = "NF";
  wsNa.getCell(legendRow, 2).font = { name: "Calibri", size: 10, bold: true };
  wsNa.getCell(legendRow, 3).value = "Nilai Final";
  wsNa.getCell(legendRow, 3).font = { name: "Calibri", size: 10 };

  wsNa.getCell(legendRow + 1, 2).value = "NS";
  wsNa.getCell(legendRow + 1, 2).font = {
    name: "Calibri",
    size: 10,
    bold: true,
  };
  wsNa.getCell(legendRow + 1, 3).value = "Nilai Sementara";
  wsNa.getCell(legendRow + 1, 3).font = { name: "Calibri", size: 10 };

  const issueDateStr = (params.issueDate ?? new Date()).toLocaleDateString(
    "id-ID",
    {
      day: "2-digit",
      month: "long",
      year: "numeric",
    },
  );
  wsNa.getCell(legendRow + 3, 2).value = "Issue Date:";
  wsNa.getCell(legendRow + 3, 2).font = {
    name: "Calibri",
    size: 10,
    bold: true,
  };
  wsNa.getCell(legendRow + 3, 3).value = issueDateStr;
  wsNa.getCell(legendRow + 3, 3).font = { name: "Calibri", size: 10 };

  wsNa.getCell(legendRow + 4, 2).value = "Reviewed by:";
  wsNa.getCell(legendRow + 4, 2).font = {
    name: "Calibri",
    size: 10,
    bold: true,
  };
  wsNa.getCell(legendRow + 5, 3).value = `1) ${params.instructorName}`;
  wsNa.getCell(legendRow + 5, 3).font = { name: "Calibri", size: 10 };

  // Right Side: Course Information (Rows 13-20)
  const courseInfoRows: Array<{
    row: number;
    label: string;
    value: string | number;
    fill: ExcelJS.Fill;
  }> = [
    { row: 13, label: "Semester:", value: params.semesterLabel, fill: blueFill },
    {
      row: 14,
      label: "Academic Year:",
      value: params.academicYear,
      fill: blueFill,
    },
    { row: 15, label: "Course Title:", value: params.namaMk, fill: yellowFill },
    { row: 16, label: "Course ID:", value: params.kodeMk, fill: yellowFill },
    { row: 17, label: "Course Cr.Hr.:", value: params.sks, fill: yellowFill },
    {
      row: 18,
      label: "No. of Students:",
      value: params.students.length,
      fill: yellowFill,
    },
    { row: 19, label: "Group:", value: "MBKM", fill: blueFill },
    {
      row: 20,
      label: "Instructor:",
      value: params.instructorName,
      fill: yellowFill,
    },
  ];

  for (const item of courseInfoRows) {
    wsNa.mergeCells(item.row, infoLabelStartCol, item.row, infoLabelEndCol);
    wsNa.mergeCells(item.row, infoValStartCol, item.row, distTotalCol);

    const lblCell = wsNa.getCell(item.row, infoLabelStartCol);
    lblCell.value = item.label;
    lblCell.font = { name: "Calibri", size: 10, bold: true };
    lblCell.alignment = { horizontal: "left", vertical: "middle" };

    const valCell = wsNa.getCell(item.row, infoValStartCol);
    valCell.value = item.value;
    valCell.font = { name: "Calibri", size: 10 };
    valCell.fill = item.fill;
    valCell.alignment = { horizontal: "left", vertical: "middle" };

    for (let c = infoLabelStartCol; c <= distTotalCol; c++) {
      wsNa.getCell(item.row, c).border = thinBorder;
    }
  }

  // Right Side: Grades Distribution Table (Rows 25-28)
  const distLabels = [
    { row: 25, label: "Grade Points" },
    { row: 26, label: "Grade" },
    { row: 27, label: "No. of Students" },
    { row: 28, label: "%" },
  ];

  for (const d of distLabels) {
    wsNa.mergeCells(d.row, infoLabelStartCol, d.row, infoLabelEndCol);
    const cell = wsNa.getCell(d.row, infoLabelStartCol);
    cell.value = d.label;
    cell.font = { name: "Calibri", size: 10, bold: true };
    cell.fill = greenFill;
    cell.alignment = { horizontal: "left", vertical: "middle" };
    for (let c = infoLabelStartCol; c <= infoLabelEndCol; c++) {
      wsNa.getCell(d.row, c).border = thinBorder;
    }
  }

  const totalGradedCount = Object.values(gradeCounts).reduce(
    (sum, n) => sum + n,
    0,
  );
  const distStartLetter = colLetter(infoValStartCol);
  const distLastGradeLetter = colLetter(distTotalCol - 1);
  const distTotalLetter = colLetter(distTotalCol);

  UPI_MAIN_SCALE.forEach((item, idx) => {
    const col = infoValStartCol + idx;
    const cLetter = colLetter(col);
    const countVal = gradeCounts[item.grade] ?? 0;

    const gpCell = wsNa.getCell(25, col);
    gpCell.value = item.value;
    gpCell.numFmt = "0.0";
    gpCell.fill = greenFill;

    const grCell = wsNa.getCell(26, col);
    grCell.value = item.grade;
    grCell.fill = greenFill;

    const cntCell = wsNa.getCell(27, col);
    cntCell.value = {
      formula: `COUNTIF($${gradeColLetter}$${firstStudentRow}:$${gradeColLetter}$${lastStudentRow},${cLetter}26)`,
      result: countVal,
    };
    cntCell.numFmt = "0";

    const pctCell = wsNa.getCell(28, col);
    pctCell.value = {
      formula: `IF($${distTotalLetter}$27<>0,${cLetter}27/$${distTotalLetter}$27,0)`,
      result: totalGradedCount > 0 ? countVal / totalGradedCount : 0,
    };
    pctCell.numFmt = "0.0%";

    for (let r = 25; r <= 28; r++) {
      const cell = wsNa.getCell(r, col);
      cell.font = { name: "Calibri", size: 10, bold: r <= 26 };
      cell.alignment = { horizontal: "center", vertical: "middle" };
      cell.border = thinBorder;
    }
  });

  // Total column for Grades Distribution
  wsNa.getCell(26, distTotalCol).value = "Total";
  wsNa.getCell(26, distTotalCol).fill = greenFill;
  wsNa.getCell(27, distTotalCol).value = {
    formula: `SUM(${distStartLetter}27:${distLastGradeLetter}27)`,
    result: totalGradedCount,
  };
  wsNa.getCell(27, distTotalCol).numFmt = "0";
  wsNa.getCell(28, distTotalCol).value = {
    formula: `SUM(${distStartLetter}28:${distLastGradeLetter}28)`,
    result: totalGradedCount > 0 ? 1 : 0,
  };
  wsNa.getCell(28, distTotalCol).numFmt = "0.0%";

  for (let r = 26; r <= 28; r++) {
    const cell = wsNa.getCell(r, distTotalCol);
    cell.font = { name: "Calibri", size: 10, bold: true };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = thinBorder;
  }

  // Column Widths
  wsNa.getColumn(1).width = 3;
  wsNa.getColumn(2).width = 6;
  wsNa.getColumn(3).width = 14;
  wsNa.getColumn(4).width = 32;
  for (let c = compStartCol; c <= compEndCol; c++) {
    wsNa.getColumn(c).width = components.length === 1 ? 14 : 18;
  }
  wsNa.getColumn(totalCol).width = 10;
  wsNa.getColumn(gpCol).width = 10;
  wsNa.getColumn(gradeCol).width = 9;
  wsNa.getColumn(statusCol).width = 14;
  wsNa.getColumn(statusCol + 1).width = 3;
  wsNa.getColumn(infoStartCol).width = 3;
  wsNa.getColumn(infoLabelStartCol).width = 10;
  wsNa.getColumn(infoLabelEndCol).width = 10;
  for (let c = infoValStartCol; c <= distTotalCol; c++) {
    wsNa.getColumn(c).width = 7.5;
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
