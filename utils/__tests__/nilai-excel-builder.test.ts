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

  it("membangun workbook 1 sheet (NA) ringkas tanpa blok kanan atau baris kosong di tabel", async () => {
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

    expect(wb.worksheets.map((ws) => ws.name)).toEqual(["NA"]);

    const wsNa = wb.getWorksheet("NA")!;
    expect(wsNa.getCell("A1").value).toBe("Course Result");
    expect(wsNa.getCell("A2").value).toBe("Universitas Pendidikan Indonesia");
    expect(wsNa.getCell("A6").value).toBeNull();
    expect(wsNa.getCell("A7").value).toBe("No");
    expect(wsNa.getCell("B7").value).toBe("Student ID");
    expect(wsNa.getCell("C7").value).toBe("Student Name");
    expect(wsNa.getCell("D8").value).toBe("Nilai MBKM");
    expect(wsNa.getCell("D9").value).toBe(100);
    expect(wsNa.getCell("E8").value).toBe("Total");

    // Data mahasiswa langsung di baris 10 (tanpa baris kosong setelah header bobot)
    expect(wsNa.getCell("A10").value).toBe(1);
    expect(wsNa.getCell("B10").value).toBe("2004060");
    expect(wsNa.getCell("D10").value).toBe(84);
    expect(wsNa.getCell("G10").result).toBe("B+");
    expect(wsNa.getCell("G11").result).toBe("A");
    expect(wsNa.getCell("H10").value).toBe("NF");

    // Pastikan seluruh kolom tabel data memiliki border
    expect(wsNa.getCell("A10").border?.top?.style).toBe("thin");
    expect(wsNa.getCell("H10").border?.right?.style).toBe("thin");

    // Pastikan tidak ada kolom blok kanan di luar Status (kolom H = 8)
    expect(wsNa.getCell("J1").value).toBeNull();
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
    expect(wsNa.getCell("D8").value).toBe("Laporan");
    expect(wsNa.getCell("E8").value).toBe("Implementasi");
    expect(wsNa.getCell("F8").value).toBe("Presentasi");
    expect(wsNa.getCell("G8").value).toBe("Total");
    expect(wsNa.getCell("D9").value).toBe(30);
    expect(wsNa.getCell("E9").value).toBe(40);
    expect(wsNa.getCell("F9").value).toBe(30);
    // 80*0.3 + 90*0.4 + 85*0.3 = 24 + 36 + 25.5 = 85.5 -> rounded 86 -> A-
    expect(wsNa.getCell("G10").result).toBe(86);
    expect(wsNa.getCell("I10").result).toBe("A-");
    expect(wsNa.getCell("J10").value).toBe("NS");
  });
});
