import { describe, expect, it } from "vitest";
import {
  calculateWeightedRubricScore,
  convertScoreToLetterGrade,
  evaluateRubricConversion,
} from "@/utils/grade-converter";

describe("grade-converter (Unit Test · White-box & BVA)", () => {
  describe("calculateWeightedRubricScore", () => {
    it("menghitung skor tertimbang rubrik secara akurat untuk bobot 40/35/25", () => {
      const score = calculateWeightedRubricScore([
        { skor: 80, bobotPersen: 40 },
        { skor: 70, bobotPersen: 35 },
        { skor: 90, bobotPersen: 25 },
      ]);
      // 32 + 24.5 + 22.5 = 79.00
      expect(score).toBe(79);
    });

    it("menangani presisi floating-point pada kombinasi nilai campuran (60, 92, 36 bobot 30/30/40 = tepat 60)", () => {
      const score = calculateWeightedRubricScore([
        { skor: 60, bobotPersen: 30 },
        { skor: 92, bobotPersen: 30 },
        { skor: 36, bobotPersen: 40 },
      ]);
      expect(score).toBe(60);
    });

    it("menolak daftar komponen rubrik kosong", () => {
      expect(() => calculateWeightedRubricScore([])).toThrow(
        "Daftar komponen rubrik penilaian tidak boleh kosong.",
      );
    });

    it("menolak skor di bawah 0 atau di atas 100 (BVA: -1 dan 101)", () => {
      expect(() =>
        calculateWeightedRubricScore([
          { skor: -1, bobotPersen: 50 },
          { skor: 80, bobotPersen: 50 },
        ]),
      ).toThrow("rentang 0 hingga 100");

      expect(() =>
        calculateWeightedRubricScore([
          { skor: 101, bobotPersen: 50 },
          { skor: 80, bobotPersen: 50 },
        ]),
      ).toThrow("rentang 0 hingga 100");
    });

    it("menolak total bobot yang tidak tepat 100%", () => {
      expect(() =>
        calculateWeightedRubricScore([
          { skor: 80, bobotPersen: 40 },
          { skor: 80, bobotPersen: 40 },
        ]),
      ).toThrow("harus tepat 100%");
    });
  });

  describe("convertScoreToLetterGrade (BVA Skala UPI)", () => {
    const cases: Array<[number, string, number]> = [
      [0, "E", 0.0],
      [54.99, "E", 0.0],
      [55, "D", 1.0],
      [59.99, "D", 1.0],
      [60, "C", 2.0],
      [66, "C+", 2.3],
      [71, "B-", 2.7],
      [76, "B", 3.0],
      [81, "B+", 3.3],
      [86, "A-", 3.7],
      [92, "A", 4.0],
      [100, "A", 4.0],
    ];

    it.each(cases)(
      "mengonversi skor %s menjadi huruf %s (bobot mutu %s)",
      (score, expectedLetter, expectedBobot) => {
        const res = convertScoreToLetterGrade(score);
        expect(res.nilaiHuruf).toBe(expectedLetter);
        expect(res.bobotMutu).toBe(expectedBobot);
      },
    );

    it("menolak skor akhir di luar rentang 0-100", () => {
      expect(() => convertScoreToLetterGrade(-0.01)).toThrow();
      expect(() => convertScoreToLetterGrade(100.01)).toThrow();
    });
  });

  describe("evaluateRubricConversion", () => {
    it("mengembalikan nilaiDosen, nilaiAkhir, nilaiHuruf, dan bobotMutu yang konsisten", () => {
      const result = evaluateRubricConversion([
        { skor: 90, bobotPersen: 40 },
        { skor: 85, bobotPersen: 35 },
        { skor: 88, bobotPersen: 25 },
      ]);
      // 36 + 29.75 + 22 = 87.75 -> A- (3.7)
      expect(result).toEqual({
        nilaiDosen: 87.75,
        nilaiAkhir: 87.75,
        nilaiHuruf: "A-",
        bobotMutu: 3.7,
      });
    });
  });
});
