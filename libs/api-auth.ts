import type { NextResponse } from "next/server";
import { getAuthSession, upsertSsoUserRecord } from "@/libs/auth";
import { prisma } from "@/libs/prisma";
import type { ApiResponse, RoleUserType } from "@/types";
import { jsonError } from "@/utils/api-response";

export interface ApiMahasiswaProfile {
  id: string;
  nim: string;
  prodi: string;
  angkatan: number;
  statusAktif: boolean;
}

export interface ApiDosenProfile {
  id: string;
  nip: string;
  namaBergelar: string;
  statusAktif: boolean;
}

export interface ApiAuthContext {
  user: {
    id: string;
    ssoSub: string;
    email: string;
    nama: string;
    nipNim: string;
    role: RoleUserType;
    ssoRawRole: string;
  };
  mahasiswa: ApiMahasiswaProfile | null;
  dosen: ApiDosenProfile | null;
}

export type ApiSessionResult =
  | { ok: true; context: ApiAuthContext }
  | { ok: false; response: NextResponse<ApiResponse<null>> };

export async function requireApiSession(options?: {
  allowedRoles?: readonly RoleUserType[];
}): Promise<ApiSessionResult> {
  const session = await getAuthSession();

  if (!session?.user || session.error === "RefreshAccessTokenError") {
    return {
      ok: false,
      response: jsonError(
        "Sesi autentikasi tidak ditemukan atau telah berakhir.",
        401,
      ),
    };
  }

  if (
    options?.allowedRoles &&
    options.allowedRoles.length > 0 &&
    !options.allowedRoles.includes(session.user.role)
  ) {
    return {
      ok: false,
      response: jsonError(
        "Anda tidak memiliki hak akses untuk menjalankan operasi ini.",
        403,
      ),
    };
  }

  const includeMahasiswa = session.user.role === "MAHASISWA";
  const includeDosen =
    session.user.role === "DOSEN" || session.user.role === "KAPRODI";

  const userSelect = {
    id: true,
    ssoSub: true,
    email: true,
    nama: true,
    nipNim: true,
    role: true,
    ssoRawRole: true,
    ...(includeMahasiswa
      ? {
          mahasiswa: {
            select: {
              id: true,
              nim: true,
              prodi: true,
              angkatan: true,
              statusAktif: true,
            },
          },
        }
      : {}),
    ...(includeDosen
      ? {
          dosen: {
            select: {
              id: true,
              nip: true,
              namaBergelar: true,
              statusAktif: true,
            },
          },
        }
      : {}),
  } as const;

  let dbUser = await prisma.user.findUnique({
    where: { ssoSub: session.user.ssoSub },
    select: userSelect,
  });

  // Sinkronisasi otomatis apabila sesi browser diterbitkan sebelum basis data terhubung atau profil role belum terbentuk.
  const needsRoleProfile =
    (includeMahasiswa && !("mahasiswa" in (dbUser ?? {}) && dbUser?.mahasiswa)) ||
    (includeDosen && !("dosen" in (dbUser ?? {}) && dbUser?.dosen));

  if (!dbUser || needsRoleProfile) {
    await upsertSsoUserRecord({
      ssoSub: session.user.ssoSub,
      email: session.user.email,
      nama: session.user.name,
      nipNim: session.user.nipNim,
      mappedRole: session.user.role,
      ssoRawRole: session.user.ssoRawRole,
    });

    dbUser = await prisma.user.findUnique({
      where: { ssoSub: session.user.ssoSub },
      select: userSelect,
    });
  }

  if (!dbUser) {
    return {
      ok: false,
      response: jsonError(
        "Profil pengguna gagal disinkronkan dengan basis data.",
        500,
      ),
    };
  }

  const mahasiswaProfile =
    "mahasiswa" in dbUser && dbUser.mahasiswa ? dbUser.mahasiswa : null;
  const dosenProfile = "dosen" in dbUser && dbUser.dosen ? dbUser.dosen : null;

  return {
    ok: true,
    context: {
      user: {
        id: dbUser.id,
        ssoSub: dbUser.ssoSub,
        email: dbUser.email,
        nama: dbUser.nama,
        nipNim: dbUser.nipNim,
        role: dbUser.role,
        ssoRawRole: dbUser.ssoRawRole,
      },
      mahasiswa: mahasiswaProfile
        ? {
            id: mahasiswaProfile.id,
            nim: mahasiswaProfile.nim,
            prodi: mahasiswaProfile.prodi,
            angkatan: mahasiswaProfile.angkatan,
            statusAktif: mahasiswaProfile.statusAktif,
          }
        : null,
      dosen: dosenProfile
        ? {
            id: dosenProfile.id,
            nip: dosenProfile.nip,
            namaBergelar: dosenProfile.namaBergelar,
            statusAktif: dosenProfile.statusAktif,
          }
        : null,
    },
  };
}
