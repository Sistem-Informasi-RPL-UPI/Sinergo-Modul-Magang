import {
  DEFAULT_PANDUAN_BERKAS,
  isSafePanduanFileUrl,
  type PanduanBerkasDto,
  type UpdatePanduanBerkasInput,
} from "@/features/berkas-akhirs/schemas/panduan-berkas.schema";
import type { ApiAuthContext } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import { deleteStoredFilesByUrls } from "@/libs/storage";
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
    pedomanUrl:
      row.pedomanUrl && isSafePanduanFileUrl(row.pedomanUrl)
        ? row.pedomanUrl
        : DEFAULT_PANDUAN_BERKAS.pedomanUrl,
    pedomanNama:
      row.pedomanNama?.trim() || DEFAULT_PANDUAN_BERKAS.pedomanNama,
    pedomanDeskripsi:
      row.pedomanDeskripsi?.trim() || DEFAULT_PANDUAN_BERKAS.pedomanDeskripsi,
    contohPksUrl:
      row.contohPksUrl && isSafePanduanFileUrl(row.contohPksUrl)
        ? row.contohPksUrl
        : DEFAULT_PANDUAN_BERKAS.contohPksUrl,
    contohPksNama:
      row.contohPksNama?.trim() || DEFAULT_PANDUAN_BERKAS.contohPksNama,
    contohPksDeskripsi:
      row.contohPksDeskripsi?.trim() ||
      DEFAULT_PANDUAN_BERKAS.contohPksDeskripsi,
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

  const nextPedomanUrl =
    input.pedomanUrl ?? DEFAULT_PANDUAN_BERKAS.pedomanUrl;
  const nextContohPksUrl =
    input.contohPksUrl ?? DEFAULT_PANDUAN_BERKAS.contohPksUrl;

  if (
    !isSafePanduanFileUrl(nextPedomanUrl) ||
    !isSafePanduanFileUrl(nextContohPksUrl)
  ) {
    throw new ApiHttpError(
      400,
      "URL berkas panduan tidak valid atau tidak diizinkan.",
    );
  }

  const nextPedomanNama =
    input.pedomanNama?.trim() || DEFAULT_PANDUAN_BERKAS.pedomanNama;
  const nextPedomanDeskripsi =
    input.pedomanDeskripsi?.trim() || DEFAULT_PANDUAN_BERKAS.pedomanDeskripsi;
  const nextContohPksNama =
    input.contohPksNama?.trim() || DEFAULT_PANDUAN_BERKAS.contohPksNama;
  const nextContohPksDeskripsi =
    input.contohPksDeskripsi?.trim() ||
    DEFAULT_PANDUAN_BERKAS.contohPksDeskripsi;

  const existing = await prisma.panduanBerkasConfig.findUnique({
    where: { kode: PANDUAN_CONFIG_KODE },
    select: {
      pedomanUrl: true,
      contohPksUrl: true,
    },
  });

  const saved = await prisma.panduanBerkasConfig.upsert({
    where: { kode: PANDUAN_CONFIG_KODE },
    update: {
      judulTranskrip: input.judulTranskrip,
      catatanTranskripJson: JSON.stringify(input.catatanTranskrip),
      judulPks: input.judulPks,
      catatanPksJson: JSON.stringify(input.catatanPks),
      pedomanUrl: nextPedomanUrl,
      pedomanNama: nextPedomanNama,
      pedomanDeskripsi: nextPedomanDeskripsi,
      contohPksUrl: nextContohPksUrl,
      contohPksNama: nextContohPksNama,
      contohPksDeskripsi: nextContohPksDeskripsi,
      updatedByUserId: context.user.id,
    },
    create: {
      kode: PANDUAN_CONFIG_KODE,
      judulTranskrip: input.judulTranskrip,
      catatanTranskripJson: JSON.stringify(input.catatanTranskrip),
      judulPks: input.judulPks,
      catatanPksJson: JSON.stringify(input.catatanPks),
      pedomanUrl: nextPedomanUrl,
      pedomanNama: nextPedomanNama,
      pedomanDeskripsi: nextPedomanDeskripsi,
      contohPksUrl: nextContohPksUrl,
      contohPksNama: nextContohPksNama,
      contohPksDeskripsi: nextContohPksDeskripsi,
      updatedByUserId: context.user.id,
    },
  });

  const staleUrls: string[] = [];
  if (existing?.pedomanUrl && existing.pedomanUrl !== nextPedomanUrl) {
    staleUrls.push(existing.pedomanUrl);
  }
  if (existing?.contohPksUrl && existing.contohPksUrl !== nextContohPksUrl) {
    staleUrls.push(existing.contohPksUrl);
  }
  if (staleUrls.length > 0) {
    await deleteStoredFilesByUrls(staleUrls);
  }

  return {
    judulTranskrip: saved.judulTranskrip,
    catatanTranskrip: parseNotesJson(
      saved.catatanTranskripJson,
      input.catatanTranskrip,
    ),
    judulPks: saved.judulPks,
    catatanPks: parseNotesJson(saved.catatanPksJson, input.catatanPks),
    pedomanUrl: saved.pedomanUrl ?? nextPedomanUrl,
    pedomanNama: saved.pedomanNama ?? nextPedomanNama,
    pedomanDeskripsi: saved.pedomanDeskripsi ?? nextPedomanDeskripsi,
    contohPksUrl: saved.contohPksUrl ?? nextContohPksUrl,
    contohPksNama: saved.contohPksNama ?? nextContohPksNama,
    contohPksDeskripsi: saved.contohPksDeskripsi ?? nextContohPksDeskripsi,
    updatedAt: saved.updatedAt.toISOString(),
  };
}
