import type { ReactNode } from "react";
import { RoleShell } from "@/components/layouts/role-shell";
import { requireRoleSession } from "@/libs/auth";
import type { NavMenuItem } from "@/types";

export const dynamic = "force-dynamic";

const dosenNavItems: NavMenuItem[] = [
  {
    label: "Penilaian & SK",
    href: "/dosen/penilaian",
    icon: "verifikasi",
    badgeKey: "konversiBelumDinilai",
  },
];

export default async function DosenLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireRoleSession(["DOSEN"], "/dosen/penilaian");

  return (
    <RoleShell
      role="DOSEN"
      roleLabel="Dosen Pengampu"
      navItems={dosenNavItems}
      initialUser={{
        name: session.user.name,
        nipNim: session.user.nipNim,
      }}
    >
      {children}
    </RoleShell>
  );
}
