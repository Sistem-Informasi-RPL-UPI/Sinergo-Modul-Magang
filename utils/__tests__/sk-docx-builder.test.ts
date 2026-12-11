import { JenisDokumenSk } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { buildSkUsulanDocxBuffer } from "@/utils/sk-docx-builder";

describe("buildSkUsulanDocxBuffer (Unit Test · Generator DOCX SK Dosen Pembimbing UPI)", () => {
  it("menghasilkan buffer file .docx valid (ZIP signature PK) untuk Nota Dinas SK Dosen Pembimbing UPI", async () => {
    const buffer = await buildSkUsulanDocxBuffer({
      jenisSk: JenisDokumenSk.SK_PEMBIMBING,
      nomorUsulan: "B-285/UN40.C1.4.4/KM.07.05/2026",
      namaSemester: "Ganjil 2026/2027",
      kaprodiNama: "Mochamad Iqbal Ardimansyah",
      kaprodiNip: "920190219910328101",
      students: [
        {
          nama: "Mahasiswa Pertama",
          nim: "2308165",
          namaInstansi: "PT Tri Adi Bersama",
          posisi: "Software Engineer Intern",
          tanggalMulai: "2026-09-01",
          tanggalSelesai: "2026-12-31",
          dosenPembimbing: "Asyifa Imanda Septiana, S.Pd., M.Eng.",
          pembimbingLapangan: "Bapak Arif Budiman",
          mkKonversiList: ["RL510 (4 SKS)"],
        },
        {
          nama: "Mahasiswa Kedua",
          nim: "2307519",
          namaInstansi: "Urbansolv",
          posisi: "Frontend Intern",
          tanggalMulai: "2026-09-01",
          tanggalSelesai: "2026-12-31",
          dosenPembimbing: "Asyifa Imanda Septiana, S.Pd., M.Eng.",
          pembimbingLapangan: null,
          mkKonversiList: [],
        },
      ],
    });

    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.byteLength).toBeGreaterThan(1000);
    // File .docx adalah arsip OOXML ZIP yang selalu diawali magic bytes 'PK' (0x50 0x4B)
    expect(buffer[0]).toBe(0x50);
    expect(buffer[1]).toBe(0x4b);
  });
});
