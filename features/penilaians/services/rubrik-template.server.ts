import type { ApiAuthContext } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import { ApiHttpError } from "@/utils/api-error";

export interface RubrikTemplateKomponenItem {
  namaKomponen: string;
  deskripsiKomponen: string;
  bobotPersen: number;
}

export interface RubrikTemplateDto {
  id: string;
  namaTemplate: string;
  deskripsi: string | null;
  isPreset: boolean;
  items: RubrikTemplateKomponenItem[];
  createdAt: string;
}

export const BUILTIN_RUBRIK_PRESETS: readonly RubrikTemplateDto[] = [
  {
    id: "preset-upi-mbkm-100",
    namaTemplate: "Standar UPI · Nilai MBKM (100%)",
    deskripsi:
      "Template default UPI dengan 1 kolom Nilai MBKM (bobot 100%) selaras format Excel konversi MBKM.",
    isPreset: true,
    items: [
      {
        namaKomponen: "Nilai MBKM",
        deskripsiKomponen:
          "Penilaian keseluruhan hasil konversi kegiatan MBKM berdasarkan audit logbook, laporan akhir, transkrip instansi, dan bukti pendukung.",
        bobotPersen: 100,
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "preset-upi-multi-3",
    namaTemplate: "Standar UPI · 3 Komponen MBKM",
    deskripsi:
      "Template multi-komponen (Laporan 30%, Implementasi & Luaran 40%, Presentasi & Kinerja Instansi 30%).",
    isPreset: true,
    items: [
      {
        namaKomponen: "Laporan & Dokumentasi",
        deskripsiKomponen:
          "Kelengkapan dan kualitas laporan akhir MBKM serta dokumentasi logbook mingguan.",
        bobotPersen: 30,
      },
      {
        namaKomponen: "Implementasi & Luaran Teknis",
        deskripsiKomponen:
          "Kualitas hasil kerja, kontribusi proyek, dan kesesuaian capaian dengan mata kuliah.",
        bobotPersen: 40,
      },
      {
        namaKomponen: "Presentasi & Kinerja Instansi",
        deskripsiKomponen:
          "Penilaian kinerja dari instansi mitra, sertifikat, serta kualitas presentasi aplikasi/kegiatan.",
        bobotPersen: 30,
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

function parseKomponenJson(raw: string): RubrikTemplateKomponenItem[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter(
        (item): item is RubrikTemplateKomponenItem =>
          Boolean(item) &&
          typeof item.namaKomponen === "string" &&
          typeof item.deskripsiKomponen === "string" &&
          typeof item.bobotPersen === "number",
      )
      .map((item) => ({
        namaKomponen: item.namaKomponen,
        deskripsiKomponen: item.deskripsiKomponen,
        bobotPersen: item.bobotPersen,
      }));
  } catch {
    return [];
  }
}

export async function listDosenRubrikTemplates(
  context: ApiAuthContext,
): Promise<RubrikTemplateDto[]> {
  if (!context.dosen) {
    throw new ApiHttpError(
      403,
      "Hanya akun Dosen yang dapat mengakses template rubrik penilaian.",
    );
  }

  const saved = await prisma.templateRubrikDosen.findMany({
    where: { dosenId: context.dosen.id },
    orderBy: { createdAt: "desc" },
  });

  const customTemplates: RubrikTemplateDto[] = saved.map((row) => ({
    id: row.id,
    namaTemplate: row.namaTemplate,
    deskripsi: row.deskripsi,
    isPreset: false,
    items: parseKomponenJson(row.komponenJson),
    createdAt: row.createdAt.toISOString(),
  }));

  return [...BUILTIN_RUBRIK_PRESETS, ...customTemplates];
}

export async function createDosenRubrikTemplate(
  context: ApiAuthContext,
  input: {
    namaTemplate: string;
    deskripsi?: string | null;
    items: RubrikTemplateKomponenItem[];
  },
): Promise<RubrikTemplateDto> {
  if (!context.dosen) {
    throw new ApiHttpError(
      403,
      "Hanya akun Dosen yang dapat menyimpan template rubrik penilaian.",
    );
  }

  const totalBobot = input.items.reduce((sum, item) => sum + item.bobotPersen, 0);
  if (Math.abs(totalBobot - 100) > 0.01) {
    throw new ApiHttpError(
      400,
      `Total bobot template rubrik harus tepat 100% (saat ini ${totalBobot.toFixed(2)}%).`,
    );
  }

  const created = await prisma.templateRubrikDosen.create({
    data: {
      dosenId: context.dosen.id,
      namaTemplate: input.namaTemplate.trim(),
      deskripsi: input.deskripsi?.trim() || null,
      komponenJson: JSON.stringify(
        input.items.map((item) => ({
          namaKomponen: item.namaKomponen.trim(),
          deskripsiKomponen: item.deskripsiKomponen.trim(),
          bobotPersen: Math.round(item.bobotPersen * 100) / 100,
        })),
      ),
    },
  });

  return {
    id: created.id,
    namaTemplate: created.namaTemplate,
    deskripsi: created.deskripsi,
    isPreset: false,
    items: parseKomponenJson(created.komponenJson),
    createdAt: created.createdAt.toISOString(),
  };
}

export async function deleteDosenRubrikTemplate(
  context: ApiAuthContext,
  templateId: string,
): Promise<void> {
  if (!context.dosen) {
    throw new ApiHttpError(
      403,
      "Hanya akun Dosen yang dapat menghapus template rubrik penilaian.",
    );
  }

  const existing = await prisma.templateRubrikDosen.findUnique({
    where: { id: templateId },
    select: { id: true, dosenId: true },
  });

  if (!existing) {
    throw new ApiHttpError(404, "Template rubrik tidak ditemukan.");
  }

  if (existing.dosenId !== context.dosen.id) {
    throw new ApiHttpError(
      403,
      "Anda tidak berwenang menghapus template rubrik milik dosen lain.",
    );
  }

  await prisma.templateRubrikDosen.delete({
    where: { id: templateId },
  });
}
