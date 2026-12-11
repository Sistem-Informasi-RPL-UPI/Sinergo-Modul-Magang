import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import {
  buildNilaiExcelFileName,
  buildNilaiKonversiExcelBuffer,
} from "@/utils/nilai-excel-builder";

describe("nilai-excel-builder", () => {
  it("menghasilkan nama file sesuai format UPI (NF vs NS)", () => {
    expect(
      buildNilaiExcelFileName({
        kodeMk: "KM429",
        namaMk: "Pemecahan Masalah Kompleks",
        allFinal: true,
      }),
    ).toBe("Nilai Konversi MBKM - KM429 - Pemecahan Masalah Kompleks (NF) - Ok.xlsx");

    expect(
      buildNilaiExcelFileName({
        kodeMk: "KM429",
        namaMk: "Pemecahan Masalah Kompleks",
        allFinal: false,
      }),
    ).toBe("Nilai Konversi MBKM - KM429 - Pemecahan Masalah Kompleks (NS) - Ok.xlsx");
  });

  it("membangun workbook 2 sheet (NA & Main) dengan kolom default Nilai MBKM (100%)", async () => {
    const buffer = await buildNilaiKonversiExcelBuffer({
      kodeMk: "KM429",
      namaMk: "Pemecahan Masalah Kompleks",
      sks: 2,
      instructorName: "Yulia Retnowati, S.Pd., M.T.",
      academicYear: "2023/2024",
      semesterLabel: "Genap 2023/2024",
      components: [{ id: "c1", namaKomponen: "Nilai MBKM", bobotPersen: 100 }],
      students: [
        {
          nim: "2004060",
          nama: "Adnan Arsy Akbar",
          status: "NF",
          scoresByComponentId: { c1: 84 },
          nilaiAkhir: 84,
        },
        {
          nim: "2007162",
          nama: "Fikri Arif Rahman",
          status: "NF",
          scoresByComponentId: { c1: 93 },
          nilaiAkhir: 93,
        },
      ],
    });

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);

    expect(wb.worksheets.map((ws) => ws.name)).toEqual(["NA", "Main"]);

    const wsNa = wb.getWorksheet("NA")!;
    expect(wsNa.getCell("B8").value).toBe("No");
    expect(wsNa.getCell("C8").value).toBe("Student ID");
    expect(wsNa.getCell("D8").value).toBe("Student Name");
    expect(wsNa.getCell("E9").value).toBe("Nilai MBKM");
    expect(wsNa.getCell("E10").value).toBe(100);
    expect(wsNa.getCell("F9").value).toBe("Total");
    expect(wsNa.getCell("C13").value).toBe("2004060");
    expect(wsNa.getCell("E13").value).toBe(84);
    expect(wsNa.getCell("H13").result).toBe("B+");
    expect(wsNa.getCell("H14").result).toBe("A");
    expect(wsNa.getCell("I13").value).toBe("NF");

    const wsMain = wb.getWorksheet("Main")!;
    expect(wsMain.getCell("B3").value).toBe(92);
    expect(wsMain.getCell("G3").value).toBe("A");
  });

  it("menyesuaikan kolom nilai dinamis mengikuti kustomisasi rubrik multi-komponen", async () => {
    const buffer = await buildNilaiKonversiExcelBuffer({
      kodeMk: "RL301",
      namaMk: "Rekayasa Perangkat Lunak",
      sks: 3,
      instructorName: "Dr. Budi Santoso, M.T.",
      academicYear: "2025/2026",
      semesterLabel: "Genap 2025/2026",
      components: [
        { id: "c1", namaKomponen: "Laporan", bobotPersen: 30 },
        { id: "c2", namaKomponen: "Implementasi", bobotPersen: 40 },
        { id: "c3", namaKomponen: "Presentasi", bobotPersen: 30 },
      ],
      students: [
        {
          nim: "2201234",
          nama: "Siti Rahma",
          status: "NS",
          scoresByComponentId: { c1: 80, c2: 90, c3: 85 },
          nilaiAkhir: 85.5,
        },
      ],
    });

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);

    const wsNa = wb.getWorksheet("NA")!;
    expect(wsNa.getCell("E9").value).toBe("Laporan");
    expect(wsNa.getCell("F9").value).toBe("Implementasi");
    expect(wsNa.getCell("G9").value).toBe("Presentasi");
    expect(wsNa.getCell("H9").value).toBe("Total");
    expect(wsNa.getCell("E10").value).toBe(30);
    expect(wsNa.getCell("F10").value).toBe(40);
    expect(wsNa.getCell("G10").value).toBe(30);
    // 80*0.3 + 90*0.4 + 85*0.3 = 24 + 36 + 25.5 = 85.5 -> rounded 86 -> A-
    expect(wsNa.getCell("H13").result).toBe(86);
    expect(wsNa.getCell("J13").result).toBe("A-");
    expect(wsNa.getCell("K13").value).toBe("NS");
  });
});
