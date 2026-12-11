import { jsonError } from "@/utils/api-response";

export async function POST() {
  return jsonError(
    "Fitur lamaran langsung di portal telah dinonaktifkan. Pendaftaran dilakukan mandiri melalui tautan atau kontak instansi, lalu laporkan LOA pada menu Pendataan Magang.",
    410,
  );
}
