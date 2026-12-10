import { describe, expect, it } from "vitest";
import {
  getDefaultDateForPeriod,
  getInternshipPeriodMetrics,
  getMonthDateRange,
  getMonthNumberForDate,
  getSuggestedPeriodNumber,
  getWeekDateRange,
  getWeekNumberForDate,
  validateLogbookPeriodConsistency,
  validateLogbookPeriodSequence,
} from "@/features/logbooks/utils/logbook-period";

describe("logbook-period utilities", () => {
  const start = "2026-09-01";
  const end = "2026-12-31";

  it("menghitung metrik durasi magang (total hari, minggu, dan bulan) secara akurat", () => {
    const metrics = getInternshipPeriodMetrics(start, end);
    expect(metrics).toEqual({
      startStr: "2026-09-01",
      endStr: "2026-12-31",
      totalDays: 122,
      totalWeeks: 18,
      totalMonths: 4,
    });

    const crossYear = getInternshipPeriodMetrics("2026-11-15", "2027-02-10");
    expect(crossYear.totalMonths).toBe(4); // Nov, Des, Jan, Feb
    expect(crossYear.totalWeeks).toBe(13);
  });

  it("memetakan tanggal ke nomor minggu dan rentang tanggal minggu secara konsisten", () => {
    expect(getWeekNumberForDate(start, end, "2026-09-01")).toBe(1);
    expect(getWeekNumberForDate(start, end, "2026-09-07")).toBe(1);
    expect(getWeekNumberForDate(start, end, "2026-09-08")).toBe(2);
    expect(getWeekNumberForDate(start, end, "2026-12-31")).toBe(18);
    expect(getWeekNumberForDate(start, end, "2026-08-31")).toBeNull();
    expect(getWeekNumberForDate(start, end, "2027-01-01")).toBeNull();

    expect(getWeekDateRange(start, end, 1)).toMatchObject({
      start: "2026-09-01",
      end: "2026-09-07",
    });
    expect(getWeekDateRange(start, end, 18)).toMatchObject({
      start: "2026-12-29",
      end: "2026-12-31",
    });
    expect(getWeekDateRange(start, end, 19)).toBeNull();
  });

  it("memetakan tanggal ke bulan ke- dan rentang tanggal bulan dengan benar termasuk awal/akhir parsial", () => {
    const partialStart = "2026-09-15";
    const partialEnd = "2026-12-10";

    expect(getMonthNumberForDate(partialStart, partialEnd, "2026-09-15")).toBe(1);
    expect(getMonthNumberForDate(partialStart, partialEnd, "2026-10-01")).toBe(2);
    expect(getMonthNumberForDate(partialStart, partialEnd, "2026-12-10")).toBe(4);
    expect(getMonthNumberForDate(partialStart, partialEnd, "2026-09-14")).toBeNull();

    expect(getMonthDateRange(partialStart, partialEnd, 1)).toMatchObject({
      start: "2026-09-15",
      end: "2026-09-30",
    });
    expect(getMonthDateRange(partialStart, partialEnd, 4)).toMatchObject({
      start: "2026-12-01",
      end: "2026-12-10",
    });
    expect(getMonthDateRange(partialStart, partialEnd, 5)).toBeNull();
  });

  it("menyarankan periode berikutnya secara berurutan dari minggu/bulan ke-1", () => {
    expect(
      getSuggestedPeriodNumber(
        "MINGGUAN",
        start,
        end,
        new Set(),
        "2026-09-25", // Minggu ke-4, namun minggu ke-1 belum diisi
      ),
    ).toBe(1);

    expect(
      getSuggestedPeriodNumber(
        "MINGGUAN",
        start,
        end,
        new Set([1, 2]),
        "2026-09-10", // Minggu ke-2 (sudah dipakai)
      ),
    ).toBe(3);

    expect(
      getSuggestedPeriodNumber(
        "REKAP_BULANAN",
        start,
        end,
        new Set([1, 2, 3, 4]),
        "2026-10-15",
      ),
    ).toBeNull();
  });

  it("memvalidasi urutan pengisian minggu/bulan agar harus dimulai dari ke-1 terlebih dahulu", () => {
    expect(
      validateLogbookPeriodSequence({
        jenisCatatan: "MINGGUAN",
        mingguKe: 1,
        existingPeriods: new Set(),
      }).valid,
    ).toBe(true);

    const skipWeekOne = validateLogbookPeriodSequence({
      jenisCatatan: "MINGGUAN",
      mingguKe: 2,
      existingPeriods: new Set(),
    });
    expect(skipWeekOne.valid).toBe(false);
    if (!skipWeekOne.valid) {
      expect(skipWeekOne.missingPeriod).toBe(1);
    }

    const skipMonthTwo = validateLogbookPeriodSequence({
      jenisCatatan: "REKAP_BULANAN",
      mingguKe: 3,
      existingPeriods: new Set([1]),
    });
    expect(skipMonthTwo.valid).toBe(false);
    if (!skipMonthTwo.valid) {
      expect(skipMonthTwo.missingPeriod).toBe(2);
    }

    expect(
      validateLogbookPeriodSequence({
        jenisCatatan: "REKAP_BULANAN",
        mingguKe: 3,
        existingPeriods: new Set([1, 2]),
      }).valid,
    ).toBe(true);
  });

  it("menentukan tanggal default yang valid berada dalam rentang periode terpilih", () => {
    expect(
      getDefaultDateForPeriod("MINGGUAN", start, end, 2, "2026-09-10"),
    ).toBe("2026-09-10");
    expect(
      getDefaultDateForPeriod("MINGGUAN", start, end, 2, "2026-10-01"),
    ).toBe("2026-09-14");
    expect(
      getDefaultDateForPeriod("MINGGUAN", start, end, 2, "2026-09-02"),
    ).toBe("2026-09-08");
  });

  it("memvalidasi konsistensi tanggal dan minggu/bulan terhadap rentang magang", () => {
    expect(
      validateLogbookPeriodConsistency({
        jenisCatatan: "MINGGUAN",
        tanggal: "2026-09-08",
        mingguKe: 2,
        tanggalMulai: start,
        tanggalSelesai: end,
      }).valid,
    ).toBe(true);

    const mismatchWeek = validateLogbookPeriodConsistency({
      jenisCatatan: "MINGGUAN",
      tanggal: "2026-09-08",
      mingguKe: 1,
      tanggalMulai: start,
      tanggalSelesai: end,
    });
    expect(mismatchWeek.valid).toBe(false);
    if (!mismatchWeek.valid) {
      expect(mismatchWeek.field).toBe("mingguKe");
    }

    const exceedMonths = validateLogbookPeriodConsistency({
      jenisCatatan: "REKAP_BULANAN",
      tanggal: "2026-12-15",
      mingguKe: 5,
      tanggalMulai: start,
      tanggalSelesai: end,
    });
    expect(exceedMonths.valid).toBe(false);
    if (!exceedMonths.valid) {
      expect(exceedMonths.field).toBe("mingguKe");
    }
  });
});
