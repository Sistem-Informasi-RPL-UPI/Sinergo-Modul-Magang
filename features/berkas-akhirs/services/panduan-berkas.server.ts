import {
  DEFAULT_PANDUAN_BERKAS,
  type PanduanBerkasDto,
  type UpdatePanduanBerkasInput,
} from "@/features/berkas-akhirs/schemas/panduan-berkas.schema";
import type { ApiAuthContext } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import { ApiHttpError } from "@/utils/api-error";

const PANDUAN_CONFIG_KODE = "DEFAULT";

function parseNotesJson(raw: string, fallback: string[]): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned = parsed
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean);
      if (cleaned.length > 0) {
        return cleaned;
      }
    }
  } catch {
    // Gunakan fallback bawaan apabila JSON tidak valid.
  }
  return fallback;
}

export async function getPanduanBerkasConfig(): Promise<PanduanBerkasDto> {
  const row = await prisma.panduanBerkasConfig.findUnique({
    where: { kode: PANDUAN_CONFIG_KODE },
  });

  if (!row) {
    return DEFAULT_PANDUAN_BERKAS;
  }

  return {
    judulTranskrip: row.judulTranskrip,
    catatanTranskrip: parseNotesJson(
      row.catatanTranskripJson,
      DEFAULT_PANDUAN_BERKAS.catatanTranskrip,
    ),
    judulPks: row.judulPks,
    catatanPks: parseNotesJson(
      row.catatanPksJson,
      DEFAULT_PANDUAN_BERKAS.catatanPks,
    ),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function updatePanduanBerkasConfig(
  context: ApiAuthContext,
  input: UpdatePanduanBerkasInput,
): Promise<PanduanBerkasDto> {
  if (context.user.role !== "KAPRODI" && context.user.role !== "ADMIN") {
    throw new ApiHttpError(
      403,
      "Hanya Kaprodi atau Admin Program Studi yang dapat mengubah catatan panduan berkas akhir.",
    );
  }

  const saved = await prisma.panduanBerkasConfig.upsert({
    where: { kode: PANDUAN_CONFIG_KODE },
    update: {
      judulTranskrip: input.judulTranskrip,
      catatanTranskripJson: JSON.stringify(input.catatanTranskrip),
      judulPks: input.judulPks,
      catatanPksJson: JSON.stringify(input.catatanPks),
      updatedByUserId: context.user.id,
    },
    create: {
      kode: PANDUAN_CONFIG_KODE,
      judulTranskrip: input.judulTranskrip,
      catatanTranskripJson: JSON.stringify(input.catatanTranskrip),
      judulPks: input.judulPks,
      catatanPksJson: JSON.stringify(input.catatanPks),
      updatedByUserId: context.user.id,
    },
  });

  return {
    judulTranskrip: saved.judulTranskrip,
    catatanTranskrip: parseNotesJson(
      saved.catatanTranskripJson,
      input.catatanTranskrip,
    ),
    judulPks: saved.judulPks,
    catatanPks: parseNotesJson(saved.catatanPksJson, input.catatanPks),
    updatedAt: saved.updatedAt.toISOString(),
  };
}
