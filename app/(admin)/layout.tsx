import type { ReactNode } from "react";
import { RoleShell } from "@/components/layouts/role-shell";
import { requireRoleSession } from "@/libs/auth";
import type { NavMenuItem } from "@/types";

export const dynamic = "force-dynamic";

const adminNavItems: NavMenuItem[] = [
  {
    label: "Kelola Lowongan",
    href: "/admin/lowongans",
    icon: "lowongan",
  },
  {
    label: "Verifikasi & SK",
    href: "/admin/verifikasis",
    icon: "verifikasi",
  },
];

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireRoleSession(["ADMIN"], "/admin/lowongans");

  return (
    <RoleShell
      role="ADMIN"
      roleLabel="Admin"
      navItems={adminNavItems}
      initialUser={{
        name: session.user.name,
        nipNim: session.user.nipNim,
      }}
    >
      {children}
    </RoleShell>
  );
}
