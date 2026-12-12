import type { ReactNode } from "react";
import { RoleShell } from "@/components/layouts/role-shell";
import { requireRoleSession } from "@/libs/auth";
import type { NavMenuItem } from "@/types";

export const dynamic = "force-dynamic";

const kaprodiNavItems: NavMenuItem[] = [
  {
    label: "Kelola Lowongan",
    href: "/kaprodi/lowongans",
    icon: "lowongan",
  },
  {
    label: "Verifikasi & SK",
    href: "/kaprodi/verifikasis",
    icon: "verifikasi",
  },
];

export default async function KaprodiLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireRoleSession(["KAPRODI"], "/kaprodi/lowongans");

  return (
    <RoleShell
      role="KAPRODI"
      roleLabel="Kaprodi"
      navItems={kaprodiNavItems}
      initialUser={{
        name: session.user.name,
        nipNim: session.user.nipNim,
      }}
    >
      {children}
    </RoleShell>
  );
}
