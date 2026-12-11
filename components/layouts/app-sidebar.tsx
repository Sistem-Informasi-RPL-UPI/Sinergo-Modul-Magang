"use client";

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
  displayName?: string;
  rawIdentity?: string;
  navItems: NavMenuItem[];
  badges?: SidebarBadgesDto;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onRequestLogout: () => void;
}

export function AppSidebar({
  roleLabel,
  displayName,
  rawIdentity,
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
      <div
        suppressHydrationWarning
        className={cn(
          "fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[3px] transition-opacity duration-300 lg:hidden",
          isMobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        )}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        aria-label={`Navigasi ${roleLabel}`}
        className={cn(
          "fixed inset-y-0 left-0 z-[60] flex h-full w-[264px] max-w-[85vw] flex-shrink-0 flex-col overflow-y-auto overscroll-contain rounded-r-[24px] border border-transparent bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[12px_0_32px_rgba(15,23,42,0.16)] transition-transform duration-300 ease-out dark:border-slate-800 dark:border-r dark:border-r-slate-800 dark:bg-slate-900 dark:shadow-none lg:static lg:z-auto lg:my-4 lg:h-[calc(100%-2rem)] lg:w-[256px] lg:max-w-none lg:rounded-[24px] lg:pb-4 lg:shadow-card lg:translate-x-0 lg:pointer-events-auto",
          isMobileOpen
            ? "pointer-events-auto translate-x-0"
            : "pointer-events-none -translate-x-full",
        )}
      >
        <div className="flex flex-1 flex-col">
          <div className="flex items-center justify-between gap-2 px-1.5 pb-5 pt-1">
            <Link
              href={homeHref}
              onClick={onCloseMobile}
              className="flex min-h-[44px] items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-royal"
            >
              <span
                aria-hidden="true"
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] border border-transparent bg-white dark:border-white/15 dark:bg-[#5B6472]"
              >
                <svg
                  viewBox="0 0 38 38"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-[32px] w-[32px]"
                >
                  <path
                    d="M9.5 9.5L17.5 17L9.5 24.5"
                    stroke="#F59E0B"
                    strokeWidth="4.4"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                  />
                  <path
                    d="M18.5 9L26.5 16.8L18.5 24.5L26 31.5"
                    stroke="#172B5E"
                    strokeWidth="4.4"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                  />
                </svg>
              </span>
              <div className="flex flex-col">
                <span className="font-heading text-[18px] font-bold leading-[18.9px] tracking-[-0.02em] text-[#0300B7] dark:text-[#409CFF]">
                  SI RPL UPI
                </span>
                <span className="mt-1 text-[10px] font-semibold tracking-[1.2px] text-[#71809B] dark:text-slate-400">
                  PORTAL MAGANG
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup menu navigasi"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-slate-50/80 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700/70 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white lg:hidden"
            >
              <CloseCrossIcon className="h-4 w-4" />
            </button>
          </div>

          {displayName ? (
            <div className="mb-4 rounded-2xl border border-slate-100 bg-slate-50/90 px-3.5 py-2.5 sm:hidden dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
                  {displayName}
                </p>
                <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold text-brand-royal dark:bg-blue-950/70 dark:text-blue-300">
                  {roleLabel}
                </span>
              </div>
              {rawIdentity ? (
                <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {rawIdentity}
                </p>
              ) : null}
            </div>
          ) : null}

          <p className="px-4 pb-2 text-[10px] font-bold leading-[14px] tracking-[1.26px] text-[#9AA5BB] dark:text-slate-500">
            MENU UTAMA
          </p>

          <nav aria-label="Menu utama" className="flex flex-col gap-2">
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
                    "flex min-h-[44px] w-full items-center gap-3 rounded-full px-[13px] py-2.5 text-[12px] font-semibold leading-[18px] transition-colors duration-300",
                    isActive
                      ? "bg-[#0300B7] text-white shadow-[0_8px_9px_rgba(3,0,183,0.2)] dark:bg-slate-800 dark:text-white dark:shadow-none"
                      : "text-[#6F7A91] hover:bg-brand-soft hover:text-[#091353] dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200",
                  )}
                >
                  <span className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                    <NavMenuIcon
                      icon={item.icon}
                      className="h-[18px] w-[18px]"
                    />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {typeof resolvedBadgeCount === "number" &&
                  resolvedBadgeCount > 0 ? (
                    <span className="inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-[10px] bg-[#FFCE55] px-1 text-[9.5px] font-semibold leading-[13.5px] text-[#0300B7] dark:bg-[#FFD60A]/20 dark:text-[#FFD60A] dark:ring-1 dark:ring-[#FFD60A]/30">
                      {resolvedBadgeCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto flex flex-col gap-3 pt-4">
          <SsoStatusCard />

          <button
            type="button"
            onClick={onRequestLogout}
            className="group flex min-h-[44px] w-full items-center gap-3 rounded-[14px] px-4 py-2.5 text-[12.5px] font-semibold leading-[18px] text-[#6F7A91] transition-colors duration-300 hover:bg-[#FEE2E2] hover:text-[#B91C1C] dark:text-slate-400 dark:hover:bg-[#FF453A]/15 dark:hover:text-[#FF453A]"
          >
            <LogoutDoorIcon className="h-[18px] w-[18px] shrink-0 text-[#6F7A91] transition-colors duration-300 group-hover:text-[#B91C1C] dark:text-slate-400 dark:group-hover:text-[#FF453A]" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>
    </>
  );
}
