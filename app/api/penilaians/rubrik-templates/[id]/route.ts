import { RoleUser } from "@prisma/client";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { deleteDosenRubrikTemplate } from "@/features/penilaians/services/rubrik-template.server";
import { requireApiSession } from "@/libs/api-auth";
import { handleApiError } from "@/utils/api-error";
import { jsonSuccess } from "@/utils/api-response";

const paramSchema = z.object({
  id: z.string().uuid("ID template rubrik tidak sah."),
});

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiSession({ allowedRoles: [RoleUser.DOSEN] });
    if (!auth.ok) {
      return auth.response;
    }

    const { id } = paramSchema.parse(await context.params);
    await deleteDosenRubrikTemplate(auth.context, id);

    return jsonSuccess("Template rubrik berhasil dihapus.", { deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
