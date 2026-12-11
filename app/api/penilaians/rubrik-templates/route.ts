import { RoleUser } from "@prisma/client";
import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  createDosenRubrikTemplate,
  listDosenRubrikTemplates,
} from "@/features/penilaians/services/rubrik-template.server";
import { requireApiSession } from "@/libs/api-auth";
import { handleApiError } from "@/utils/api-error";
import { jsonSuccess } from "@/utils/api-response";

const createTemplateSchema = z.object({
  namaTemplate: z
    .string()
    .trim()
    .min(3, "Nama template minimal 3 karakter.")
    .max(150, "Nama template maksimal 150 karakter."),
  deskripsi: z
    .string()
    .trim()
    .max(300, "Deskripsi maksimal 300 karakter.")
    .optional()
    .nullable(),
  items: z
    .array(
      z.object({
        namaKomponen: z.string().trim().min(3).max(150),
        deskripsiKomponen: z.string().trim().min(5).max(500),
        bobotPersen: z.coerce.number().gt(0).lte(100),
      }),
    )
    .min(1, "Minimal 1 komponen rubrik.")
    .max(10, "Maksimal 10 komponen rubrik."),
});

export async function GET() {
  try {
    const auth = await requireApiSession({ allowedRoles: [RoleUser.DOSEN] });
    if (!auth.ok) {
      return auth.response;
    }

    const templates = await listDosenRubrikTemplates(auth.context);
    return jsonSuccess("Daftar template rubrik berhasil dimuat.", templates);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiSession({ allowedRoles: [RoleUser.DOSEN] });
    if (!auth.ok) {
      return auth.response;
    }

    const body = await request.json();
    const parsed = createTemplateSchema.parse(body);

    const created = await createDosenRubrikTemplate(auth.context, parsed);
    return jsonSuccess("Template rubrik berhasil disimpan.", created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
