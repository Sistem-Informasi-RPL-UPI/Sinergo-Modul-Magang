import { jsonError } from "@/utils/api-response";

export async function GET() {
  return jsonError(
    "Daftar pelamar lowongan tidak tersedia karena portal lowongan hanya bersifat informasi/iklan.",
    410,
  );
}
