import { randomUUID } from "node:crypto";
import path from "node:path";
import { del, put } from "@vercel/blob";
import type { RoleUserType, UploadCategoryType } from "@/types";
import { prisma } from "@/libs/prisma";
import { ApiHttpError } from "@/utils/api-error";
import { uploadCategorySchema } from "@/features/uploads/schemas/upload.schema";
import type { UploadedFileDto } from "@/features/uploads/types/upload.type";

type SupportedMimeType =
  | "application/pdf"
  | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  | "video/mp4"
  | "image/jpeg"
  | "image/png"
  | "image/webp";

interface CategoryRule {
  maxBytes: number;
  allowedMimes: readonly SupportedMimeType[];
  allowedRoles: readonly RoleUserType[];
  label: string;
}

const CATEGORY_RULES: Record<UploadCategoryType, CategoryRule> = {
  "loa-awal": {
    maxBytes: 4 * 1024 * 1024,
    allowedMimes: ["application/pdf", "image/jpeg", "image/png"],
    allowedRoles: ["MAHASISWA", "ADMIN", "KAPRODI"],
    label: "Berkas LOA Awal",
  },
  "logbook-bukti": {
    maxBytes: 4 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png"],
    allowedRoles: ["MAHASISWA", "ADMIN", "KAPRODI"],
    label: "Foto Bukti Logbook",
  },
  "berkas-akhir": {
    maxBytes: 10 * 1024 * 1024,
    allowedMimes: [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    allowedRoles: ["MAHASISWA", "ADMIN", "KAPRODI"],
    label: "Dokumen Berkas Akhir",
  },
  "berkas-akhir-video": {
    maxBytes: 50 * 1024 * 1024,
    allowedMimes: ["video/mp4"],
    allowedRoles: ["MAHASISWA", "ADMIN", "KAPRODI"],
    label: "Video Rekaman Presentasi",
  },
  "logo-instansi": {
    maxBytes: 2 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp"],
    allowedRoles: ["ADMIN", "KAPRODI"],
    label: "Logo Instansi Mitra",
  },
  "poster-lowongan": {
    maxBytes: 4 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp"],
    allowedRoles: ["ADMIN", "KAPRODI"],
    label: "Poster Lowongan Magang",
  },
  "dokumen-sk": {
    maxBytes: 4 * 1024 * 1024,
    allowedMimes: ["application/pdf"],
    allowedRoles: ["ADMIN", "KAPRODI"],
    label: "Dokumen Surat Keputusan (SK) Kampus",
  },
  "panduan-berkas": {
    maxBytes: 15 * 1024 * 1024,
    allowedMimes: [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    allowedRoles: ["ADMIN", "KAPRODI"],
    label: "Dokumen Panduan Berkas Akhir",
  },
};

const MIME_TO_EXT: Record<SupportedMimeType, string> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "video/mp4": "mp4",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const EXT_TO_MIME: Record<string, SupportedMimeType> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  mp4: "video/mp4",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const SAFE_STORED_FILENAME_REGEX =
  /^[0-9a-f-]{36}\.(pdf|docx|mp4|jpg|png|webp)$/;
const LEGACY_UPLOAD_URL_REGEX =
  /^\/api\/uploads\/([a-z-]+)\/([0-9a-f-]{36}\.(pdf|docx|mp4|jpg|png|webp))$/i;

function getVercelBlobToken(): string | null {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  return token && token.length > 0 ? token : null;
}

function isManagedVercelBlobUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.toLowerCase().endsWith(".blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

// Deteksi tipe berkas asli dari magic bytes biner untuk mencegah penyamaran ekstensi file berbahaya.
function detectMimeFromSignature(buffer: Buffer): SupportedMimeType | null {
  if (
    buffer.length >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return "application/pdf";
  }

  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  // DOCX adalah kontainer OOXML (ZIP) yang memuat [Content_Types].xml atau folder word/.
  if (
    buffer.length >= 30 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  ) {
    const asciiPreview = buffer.subarray(0, Math.min(buffer.length, 65536)).toString("latin1");
    if (
      asciiPreview.includes("word/") ||
      asciiPreview.includes("[Content_Types].xml")
    ) {
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    }
  }

  // MP4 menggunakan ISO Base Media File Format dengan signature 'ftyp' pada offset 4..8.
  if (
    buffer.length >= 12 &&
    buffer.subarray(4, 8).toString("ascii") === "ftyp"
  ) {
    return "video/mp4";
  }

  return null;
}

function sanitizeOriginalFilename(rawName: string): string {
  const cleaned = path
    .basename(rawName)
    .replace(/[^\w.\- ]+/g, "_")
    .trim();
  return cleaned.slice(0, 120) || "dokumen";
}

export function assertCategoryPermission(
  category: UploadCategoryType,
  role: RoleUserType,
): void {
  const rule = CATEGORY_RULES[category];
  if (!rule.allowedRoles.includes(role)) {
    throw new ApiHttpError(
      403,
      `Peran ${role} tidak memiliki izin mengunggah kategori ${rule.label}.`,
    );
  }
}

export async function saveUploadedFile(params: {
  file: File;
  category: UploadCategoryType;
  role: RoleUserType;
}): Promise<UploadedFileDto> {
  const { file, category, role } = params;
  const rule = CATEGORY_RULES[category];

  assertCategoryPermission(category, role);

  if (file.size <= 0) {
    throw new ApiHttpError(400, "Berkas yang diunggah kosong.");
  }

  if (file.size > rule.maxBytes) {
    const maxMb = Math.round(rule.maxBytes / (1024 * 1024));
    throw new ApiHttpError(
      400,
      `Ukuran ${rule.label} melebihi batas maksimum ${maxMb} MB.`,
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detectedMime = detectMimeFromSignature(buffer);

  if (!detectedMime || !rule.allowedMimes.includes(detectedMime)) {
    const readableFormats = rule.allowedMimes
      .map((m) => MIME_TO_EXT[m].toUpperCase())
      .join(", ");
    throw new ApiHttpError(
      400,
      `Format ${rule.label} tidak sah. Gunakan berkas asli berformat ${readableFormats}.`,
    );
  }

  const ext = MIME_TO_EXT[detectedMime];
  const storedFileName = `${randomUUID()}.${ext}`;
  const originalName = sanitizeOriginalFilename(file.name);
  const blobToken = getVercelBlobToken();

  if (blobToken) {
    const uploaded = await put(`${category}/${storedFileName}`, buffer, {
      access: "public",
      contentType: detectedMime,
      addRandomSuffix: false,
      token: blobToken,
    });

    return {
      fileUrl: uploaded.url,
      fileName: storedFileName,
      originalName,
      mimeType: detectedMime,
      sizeBytes: buffer.byteLength,
      category,
    };
  }

  await prisma.storedFile.create({
    data: {
      category,
      fileName: storedFileName,
      originalName,
      mimeType: detectedMime,
      sizeBytes: buffer.byteLength,
      data: buffer,
    },
  });

  return {
    fileUrl: `/api/uploads/${category}/${storedFileName}`,
    fileName: storedFileName,
    originalName,
    mimeType: detectedMime,
    sizeBytes: buffer.byteLength,
    category,
  };
}

export async function saveGeneratedFileBuffer(params: {
  buffer: Buffer;
  originalName: string;
  category: UploadCategoryType;
  mimeType: SupportedMimeType;
}): Promise<UploadedFileDto> {
  const { buffer, originalName, category, mimeType } = params;
  const ext = MIME_TO_EXT[mimeType];
  const storedFileName = `${randomUUID()}.${ext}`;
  const safeOriginalName = sanitizeOriginalFilename(originalName);
  const blobToken = getVercelBlobToken();

  if (blobToken) {
    const uploaded = await put(`${category}/${storedFileName}`, buffer, {
      access: "public",
      contentType: mimeType,
      addRandomSuffix: false,
      token: blobToken,
    });

    return {
      fileUrl: uploaded.url,
      fileName: storedFileName,
      originalName: safeOriginalName,
      mimeType,
      sizeBytes: buffer.byteLength,
      category,
    };
  }

  await prisma.storedFile.create({
    data: {
      category,
      fileName: storedFileName,
      originalName: safeOriginalName,
      mimeType,
      sizeBytes: buffer.byteLength,
      data: Uint8Array.from(buffer),
    },
  });

  return {
    fileUrl: `/api/uploads/${category}/${storedFileName}`,
    fileName: storedFileName,
    originalName: safeOriginalName,
    mimeType,
    sizeBytes: buffer.byteLength,
    category,
  };
}

// Hapus berkas lama secara best-effort (Vercel Blob maupun sisa stored_files MySQL) agar storage dan DB tetap bersih.
export async function deleteStoredFileByUrl(
  rawUrl: string | null | undefined,
): Promise<void> {
  const normalized = rawUrl?.trim();
  if (!normalized) {
    return;
  }

  try {
    if (isManagedVercelBlobUrl(normalized)) {
      const blobToken = getVercelBlobToken();
      if (blobToken) {
        await del(normalized, { token: blobToken });
      }
      return;
    }

    const legacyMatch = LEGACY_UPLOAD_URL_REGEX.exec(normalized);
    if (legacyMatch?.[1] && legacyMatch[2]) {
      const categoryParsed = uploadCategorySchema.safeParse(legacyMatch[1]);
      if (categoryParsed.success) {
        await prisma.storedFile.deleteMany({
          where: {
            category: categoryParsed.data,
            fileName: legacyMatch[2],
          },
        });
      }
    }
  } catch (error: unknown) {
    console.warn("[storage] Gagal menghapus berkas lama:", normalized, error);
  }
}

export async function deleteStoredFilesByUrls(
  urls: Array<string | null | undefined>,
): Promise<void> {
  const uniqueUrls = Array.from(
    new Set(
      urls
        .map((url) => url?.trim())
        .filter((url): url is string => Boolean(url && url.length > 0)),
    ),
  );

  if (uniqueUrls.length === 0) {
    return;
  }

  await Promise.allSettled(uniqueUrls.map((url) => deleteStoredFileByUrl(url)));
}

export async function readStoredLocalFile(params: {
  rawCategory: string;
  rawFilename: string;
}): Promise<{
  buffer: Buffer;
  mimeType: SupportedMimeType;
  fileName: string;
}> {
  const categoryParsed = uploadCategorySchema.safeParse(params.rawCategory);
  if (!categoryParsed.success) {
    throw new ApiHttpError(400, "Kategori berkas tidak sah.");
  }

  if (!SAFE_STORED_FILENAME_REGEX.test(params.rawFilename)) {
    throw new ApiHttpError(400, "Nama berkas tidak sah.");
  }

  const ext = params.rawFilename.split(".").pop() ?? "";
  const mimeType = EXT_TO_MIME[ext];
  if (!mimeType) {
    throw new ApiHttpError(400, "Ekstensi berkas tidak didukung.");
  }

  const stored = await prisma.storedFile.findUnique({
    where: {
      category_fileName: {
        category: categoryParsed.data,
        fileName: params.rawFilename,
      },
    },
    select: {
      data: true,
    },
  });

  if (!stored) {
    throw new ApiHttpError(404, "Berkas yang diminta tidak ditemukan.");
  }

  return {
    buffer: Buffer.from(stored.data),
    mimeType,
    fileName: params.rawFilename,
  };
}
