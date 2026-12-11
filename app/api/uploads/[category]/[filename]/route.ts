import { NextResponse, type NextRequest } from "next/server";
import { requireApiSession } from "@/libs/api-auth";
import { readStoredLocalFile } from "@/libs/storage";
import { handleApiError } from "@/utils/api-error";

interface UploadRouteContext {
  params: Promise<{
    category: string;
    filename: string;
  }>;
}

export async function GET(
  request: NextRequest,
  context: UploadRouteContext,
) {
  try {
    const auth = await requireApiSession();
    if (!auth.ok) {
      return auth.response;
    }

    const { category, filename } = await context.params;
    const stored = await readStoredLocalFile({
      rawCategory: category,
      rawFilename: filename,
    });

    const totalSize = stored.buffer.byteLength;
    const rangeHeader = request.headers.get("range");

    if (rangeHeader && stored.mimeType === "video/mp4") {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (match) {
        const start = match[1] ? Number.parseInt(match[1], 10) : 0;
        const end = match[2]
          ? Math.min(Number.parseInt(match[2], 10), totalSize - 1)
          : totalSize - 1;

        if (
          Number.isFinite(start) &&
          Number.isFinite(end) &&
          start >= 0 &&
          start <= end &&
          end < totalSize
        ) {
          const chunk = stored.buffer.subarray(start, end + 1);
          return new NextResponse(new Uint8Array(chunk), {
            status: 206,
            headers: {
              "Content-Type": stored.mimeType,
              "Content-Length": String(chunk.byteLength),
              "Content-Range": `bytes ${start}-${end}/${totalSize}`,
              "Accept-Ranges": "bytes",
              "Content-Disposition": `inline; filename="${stored.fileName}"`,
              "X-Content-Type-Options": "nosniff",
              "Cache-Control": "private, max-age=3600",
            },
          });
        }
      }
    }

    return new NextResponse(new Uint8Array(stored.buffer), {
      status: 200,
      headers: {
        "Content-Type": stored.mimeType,
        "Content-Length": String(totalSize),
        "Accept-Ranges": "bytes",
        "Content-Disposition": `inline; filename="${stored.fileName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error: unknown) {
    return handleApiError(error, "Gagal membaca berkas penyimpanan.");
  }
}
