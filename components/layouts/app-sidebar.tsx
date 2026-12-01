"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CloseCrossIcon,
  LogoutDoorIcon,
  NavMenuIcon,
} from "@/components/layouts/nav-icons";
import { SsoStatusCard } from "@/components/layouts/sso-status-card";
import type { SidebarBadgesDto } from "@/features/auths/types/auth.type";
import type { NavMenuItem } from "@/types";
import { cn } from "@/utils/cn";

export interface AppSidebarProps {
  roleLabel: string;
  navItems: NavMenuItem[];
  badges?: SidebarBadgesDto;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onRequestLogout: () => void;
}

export function AppSidebar({
  roleLabel,
  navItems,
  badges,
  isMobileOpen,
  onCloseMobile,
  onRequestLogout,
}: AppSidebarProps) {
  const pathname = usePathname();
  const homeHref = navItems[0]?.href ?? "/";

  return (
    <>
      {isMobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-slate-900/45 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      <aside
        aria-label={`Navigasi ${roleLabel}`}
        className={cn(
          "fixed bottom-3 left-3 top-3 z-50 flex w-[256px] shrink-0 flex-col justify-between rounded-[24px] bg-white px-[18px] py-6 shadow-card transition-transform duration-200 lg:sticky lg:top-4 lg:h-[calc(100dvh-2rem)] lg:translate-x-0",
          isMobileOpen ? "translate-x-0" : "-translate-x-[120%]",
        )}
      >
        <div>
          <div className="flex items-center justify-between gap-2 px-2 pb-6 pt-1">
            <Link
              href={homeHref}
              onClick={onCloseMobile}
              className="flex min-h-[44px] items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-royal"
            >
              <Image
                src="/assets/images/logo.png"
                alt="Logo SI RPL UPI"
                width={38}
                height={38}
                priority
                className="h-[38px] w-[38px] shrink-0 object-contain"
              />
              <div className="flex flex-col">
                <span className="font-heading text-[16px] font-extrabold leading-[1.15] tracking-[-0.02em] text-brand-navy">
                  SI RPL UPI
                </span>
                <span className="mt-0.5 text-[10px] font-bold tracking-[0.08em] text-brand-muted">
                  PORTAL MAGANG
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup menu navigasi"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-brand-muted transition-colors hover:bg-brand-soft hover:text-brand-ink lg:hidden"
            >
              <CloseCrossIcon />
            </button>
          </div>

          <p className="px-3 pb-2.5 text-[10.5px] font-bold tracking-[0.08em] text-brand-muted">
            MENU UTAMA
          </p>

          <nav aria-label="Menu utama" className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const isExactOnly =
                item.exactMatch === true || item.href === "/mahasiswa";
              const isActive =
                item.href === "/mahasiswa"
                  ? pathname === "/mahasiswa" ||
                    pathname.startsWith("/mahasiswa/lowongans")
                  : isExactOnly
                    ? pathname === item.href
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);

              const resolvedBadgeCount = item.badgeKey
                ? badges?.[item.badgeKey]
                : item.badgeCount;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={onCloseMobile}
                  className={cn(
                    "flex min-h-[44px] w-full items-center gap-3 rounded-full px-4 py-3 text-[13.5px] font-semibold transition-all",
                    isActive
                      ? "bg-gradient-to-r from-brand-deep to-brand-royal text-white shadow-nav-active"
                      : "text-brand-muted hover:bg-brand-soft hover:text-brand-ink",
                  )}
                >
                  <span className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                    <NavMenuIcon icon={item.icon} />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {typeof resolvedBadgeCount === "number" &&
                  resolvedBadgeCount > 0 ? (
                    <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-brand-gold px-1.5 text-[11px] font-extrabold text-brand-ink">
                      {resolvedBadgeCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3.5 pt-4">
          <SsoStatusCard />

          <button
            type="button"
            onClick={onRequestLogout}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-[14px] px-3.5 py-2.5 text-[13.5px] font-semibold text-brand-muted transition-colors hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
          >
            <LogoutDoorIcon />
            <span>Keluar</span>
          </button>
        </div>
      </aside>
    </>
  );
}
