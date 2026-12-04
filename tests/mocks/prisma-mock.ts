import { vi } from "vitest";

interface PrismaDelegateMock {
  findUnique: ReturnType<typeof vi.fn>;
  findFirst: ReturnType<typeof vi.fn>;
  findMany: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  upsert: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  count: ReturnType<typeof vi.fn>;
}

function createModelMock(): PrismaDelegateMock {
  return {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  };
}

export const prismaMock = {
  user: createModelMock(),
  mahasiswa: createModelMock(),
  dosen: createModelMock(),
  periodeSemester: createModelMock(),
  mataKuliah: createModelMock(),
  komponenRubrikMk: createModelMock(),
  lowonganMagang: createModelMock(),
  lamaranLowongan: createModelMock(),
  pendataanMagang: createModelMock(),
  dokumenSk: createModelMock(),
  logbook: createModelMock(),
  berkasAkhir: createModelMock(),
  konversiMataKuliah: createModelMock(),
  nilaiRubrikMahasiswa: createModelMock(),
  $transaction: vi.fn(),
  $connect: vi.fn(),
  $disconnect: vi.fn(),
};

/** Mengembalikan semua fungsi mock Prisma ke state awal di antara test case. */
export function resetPrismaMock(): void {
  for (const entry of Object.values(prismaMock)) {
    if (typeof entry === "function") {
      entry.mockReset();
      continue;
    }
    for (const method of Object.values(entry)) {
      method.mockReset();
    }
  }
}
