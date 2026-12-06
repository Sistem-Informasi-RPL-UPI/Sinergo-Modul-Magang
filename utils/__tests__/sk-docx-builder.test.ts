import { JenisDokumenSk } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { buildSkUsulanDocxBuffer } from "@/utils/sk-docx-builder";

describe("buildSkUsulanDocxBuffer (Unit Test · Generator DOCX Usulan SK)", () => {
  it("menghasilkan buffer file .docx valid (ZIP signature PK) untuk usulan SK mahasiswa", async () => {
    const buffer = await buildSkUsulanDocxBuffer({
      jenisSk: JenisDokumenSk.SK_PENUGASAN,
      nomorUsulan: "120/UN40.C10/PK.01/2026",
      namaSemester: "Ganjil 2026/2027",
      kaprodiNama: "Dr. Iqbal Al-Farisi, M.Kom.",
      kaprodiNip: "198204152008121002",
      students: [
        {
          nama: "Mahasiswa RPL",
          nim: "2105001",
          namaInstansi: "PT Telkom Indonesia",
          posisi: "Software Engineer Intern",
          tanggalMulai: "2026-09-01",
          tanggalSelesai: "2026-12-31",
          dosenPembimbing: "Raditya Muhammad, S.T., M.T.",
          pembimbingLapangan: "Bapak Arif Budiman",
          mkKonversiList: ["RL510 (4 SKS)", "KA593 (6 SKS)"],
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
