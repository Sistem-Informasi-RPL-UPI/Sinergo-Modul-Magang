"use client";

import { signOut, useSession } from "next-auth/react";
import { useEffect, useState, type ReactNode } from "react";
import { AppFooter } from "@/components/layouts/app-footer";
import { AppSidebar } from "@/components/layouts/app-sidebar";
import { TopProfileHeader } from "@/components/layouts/top-profile-header";
import { ConfirmDialog } from "@/components/uis/confirm-dialog";
import { useCurrentUserProfileQuery } from "@/features/auths/hooks/use-auth-profile";
import { useUiStore } from "@/stores/use-ui-store";
import type { NavMenuItem, RoleUserType } from "@/types";

export interface RoleShellProps {
  role: RoleUserType;
  roleLabel: string;
  navItems: NavMenuItem[];
  initialUser?: {
    name?: string | null;
    nipNim?: string | null;
  };
  children: ReactNode;
}

export function RoleShell({
  role,
  roleLabel,
  navItems,
  initialUser,
  children,
}: RoleShellProps) {
  const { data: session } = useSession();
  const {
    isMobileSidebarOpen,
    isLogoutDialogOpen,
    setMobileSidebarOpen,
    toggleMobileSidebar,
    setLogoutDialogOpen,
  } = useUiStore();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isHeaderScrolled, setIsHeaderScrolled] = useState(false);

  // Server Layout sudah memverifikasi sesi via requireRoleSession sehingga profil dapat langsung dimuat tanpa menunggu /api/auth/session.
  const { data: profile } = useCurrentUserProfileQuery(true);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isMobileSidebarOpen) {
        setMobileSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileSidebarOpen, setMobileSidebarOpen]);

  const resolvedName =
    profile?.dosen?.namaBergelar ??
    profile?.user.nama ??
    session?.user?.name ??
    initialUser?.name ??
    `Akun ${roleLabel}`;

  const resolvedRawIdentity =
    profile?.mahasiswa?.nim ??
    profile?.dosen?.nip ??
    profile?.user.nipNim ??
    session?.user?.nipNim ??
    initialUser?.nipNim ??
    "";

  const handleGlobalLogout = async () => {
    setIsLoggingOut(true);
    const response = await fetch("/api/auth/sso-logout", {
      method: "POST",
    }).catch(() => null);
    const payload = (await response?.json().catch(() => null)) as
      | { data?: { logoutUrl?: string } }
      | null;
    await signOut({
      redirect: false,
    });
    window.location.assign(payload?.data?.logoutUrl ?? "/");
  };

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-brand-royal focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg"
      >
        Lewati ke konten utama
      </a>

      <div className="flex h-full w-full overflow-hidden lg:pl-4">
        <AppSidebar
          roleLabel={roleLabel}
          displayName={resolvedName}
          rawIdentity={resolvedRawIdentity}
          navItems={navItems}
          badges={profile?.badges}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onRequestLogout={() => setLogoutDialogOpen(true)}
        />

        <div
          onScroll={(event) => {
            const scrolled = event.currentTarget.scrollTop > 10;
            setIsHeaderScrolled((prev) => (prev === scrolled ? prev : scrolled));
          }}
          className="custom-scrollbar flex h-full min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden"
        >
          <div className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col">
            <TopProfileHeader
              role={role}
              roleLabel={roleLabel}
              displayName={resolvedName}
              rawIdentity={resolvedRawIdentity}
              isMobileSidebarOpen={isMobileSidebarOpen}
              onToggleMobileSidebar={toggleMobileSidebar}
              isScrolled={isHeaderScrolled}
            />

            <main
              id="main-content"
              className="min-w-0 flex-1 px-4 pb-6 pt-3 sm:px-5 sm:pt-4 md:px-6 md:pb-8 md:pt-5"
            >
              {children}
            </main>

            <AppFooter />
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isLogoutDialogOpen}
        title="Keluar dari Portal?"
        description={`Sesi SSO ${roleLabel} (${resolvedName}) akan diakhiri dan dialihkan ke halaman keluar SSO SACIBIRU.`}
        confirmLabel="Ya, Keluar"
        cancelLabel="Batal"
        tone="danger"
        isLoading={isLoggingOut}
        onClose={() => setLogoutDialogOpen(false)}
        onConfirm={handleGlobalLogout}
      />
    </div>
  );
}
