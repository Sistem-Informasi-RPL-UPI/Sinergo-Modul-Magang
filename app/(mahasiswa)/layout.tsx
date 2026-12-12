import type { ReactNode } from "react";
import { RoleShell } from "@/components/layouts/role-shell";
import { requireRoleSession } from "@/libs/auth";
import type { NavMenuItem } from "@/types";

export const dynamic = "force-dynamic";

const mahasiswaNavItems: NavMenuItem[] = [
  {
    label: "Beranda",
    href: "/mahasiswa",
    icon: "beranda",
    exactMatch: true,
  },
  {
    label: "Pendataan Magang",
    href: "/mahasiswa/pendataan",
    icon: "pendataan",
  },
  {
    label: "Logbook Kegiatan",
    href: "/mahasiswa/logbooks",
    icon: "logbook",
    badgeKey: "logbookPerluPerhatian",
  },
  {
    label: "Berkas Akhir",
    href: "/mahasiswa/berkas-akhir",
    icon: "berkas",
  },
];

export default async function MahasiswaLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireRoleSession(["MAHASISWA"], "/mahasiswa");

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <RoleShell
        role="MAHASISWA"
        roleLabel="Mahasiswa"
        navItems={mahasiswaNavItems}
        initialUser={{
          name: session.user.name,
          nipNim: session.user.nipNim,
        }}
      >
        {children}
      </RoleShell>
    </div>
  );
}
