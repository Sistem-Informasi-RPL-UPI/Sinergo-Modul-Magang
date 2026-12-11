"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { HamburgerMenuIcon } from "@/components/layouts/nav-icons";
import { NotificationBell } from "@/components/layouts/notification-bell";
import type { RoleUserType } from "@/types";
import { cn } from "@/utils/cn";

export interface TopProfileHeaderProps {
  role: RoleUserType;
  roleLabel: string;
  displayName: string;
  rawIdentity: string;
  isMobileSidebarOpen: boolean;
  onToggleMobileSidebar: () => void;
  isScrolled?: boolean;
}

const ACADEMIC_TITLE_PREFIXES = new Set([
  "prof",
  "dr",
  "drs",
  "dra",
  "ir",
  "h",
  "hj",
]);

function computeInitials(fullName: string): string {
  const withoutDegrees = fullName.split(",")[0] ?? fullName;
  const meaningfulWords = withoutDegrees
    .trim()
    .split(/\s+/)
    .filter((token) => {
      const cleaned = token.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
      return cleaned.length > 0 && !ACADEMIC_TITLE_PREFIXES.has(cleaned);
    });

  const targetWords =
    meaningfulWords.length > 0
      ? meaningfulWords
      : fullName.trim().split(/\s+/).filter(Boolean);

  const chars = targetWords
    .slice(0, 2)
    .map((word) => word.replace(/[^a-zA-Z0-9]/g, "")[0]?.toUpperCase() ?? "")
    .join("");

  return chars || "SI";
}

function formatRoleIdentity(role: RoleUserType, rawIdentity: string): string {
  const trimmed = rawIdentity.trim();
  if (!trimmed) {
    return "Sesi SSO SACIBIRU";
  }

  if (role === "MAHASISWA") {
    return /^nim\b/i.test(trimmed) ? trimmed : `NIM ${trimmed}`;
  }

  if (role === "DOSEN" || role === "KAPRODI") {
    return /^nip\b/i.test(trimmed) ? trimmed : `NIP ${trimmed}`;
  }

  return trimmed;
}

const emptySubscribe = () => () => {};

export function TopProfileHeader({
  role,
  roleLabel,
  displayName,
  rawIdentity,
  isMobileSidebarOpen,
  onToggleMobileSidebar,
  isScrolled = false,
}: TopProfileHeaderProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const isDark = isMounted && resolvedTheme === "dark";

  const initials = computeInitials(displayName);
  const formattedIdentity = formatRoleIdentity(role, rawIdentity);

  return (
    <div className="sticky top-0 z-40 px-4 pt-2 sm:px-5 md:px-6 md:pt-4">
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 -bottom-3 top-0 bg-gradient-to-b from-slate-50 from-35% via-slate-50/85 via-65% to-transparent transition-opacity duration-300 dark:from-slate-950 dark:via-slate-950/85",
          isScrolled ? "opacity-100" : "opacity-0",
        )}
      />
      <header
        className={cn(
          "relative flex items-center justify-between rounded-2xl border py-2 transition-all duration-300 md:py-3",
          isScrolled
            ? isDark
              ? "border-slate-800/70 bg-slate-900/85 px-3 shadow-sm backdrop-blur-md md:px-5"
              : "border-slate-200/70 bg-white/85 px-3 shadow-sm backdrop-blur-md md:px-5"
            : "border-transparent bg-transparent px-0 shadow-none",
        )}
      >
      <button
        type="button"
        onClick={onToggleMobileSidebar}
        aria-label="Buka menu navigasi"
        aria-expanded={isMobileSidebarOpen}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-900 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-700/60 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800 sm:h-11 sm:w-11 lg:hidden"
      >
        <HamburgerMenuIcon />
      </button>

      <div className="ml-auto flex min-w-0 items-center gap-2 md:gap-4">
        <button
          type="button"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
          title={isDark ? "Mode terang" : "Mode gelap"}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-700/60 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800 sm:h-11 sm:w-11"
        >
          {isDark ? (
            <Sun
              className="h-[17px] w-[17px] sm:h-[19px] sm:w-[19px]"
              aria-hidden="true"
            />
          ) : (
            <Moon
              className="h-[17px] w-[17px] sm:h-[19px] sm:w-[19px]"
              aria-hidden="true"
            />
          )}
        </button>

        <NotificationBell />

        <div className="hidden min-w-[108px] flex-col items-start rounded-xl border border-slate-200 bg-white px-4 py-1.5 dark:border-slate-700/60 dark:bg-slate-800/50 dark:text-slate-200 sm:flex">
          <span className="text-[10px] font-semibold leading-tight text-slate-500 dark:text-slate-400">
            Role
          </span>
          <span className="text-[12.5px] font-bold leading-snug text-slate-900 dark:text-slate-200">
            {roleLabel}
          </span>
        </div>

        <div className="flex min-w-0 items-center gap-2 py-0.5 pl-0.5 pr-1 sm:gap-3 sm:pl-1 sm:pr-1.5">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-royal to-brand-bright text-[12px] font-bold text-white sm:h-[42px] sm:w-[42px] sm:text-[14px]"
          >
            {initials}
          </div>
          <div className="hidden min-w-0 text-left sm:block">
            <span className="block max-w-[160px] truncate text-[13.5px] font-bold leading-tight text-slate-900 dark:text-slate-100 md:max-w-[220px] lg:max-w-[280px]">
              {displayName}
            </span>
            <span className="mt-0.5 block text-[11px] font-medium leading-tight text-brand-muted dark:text-slate-400">
              {formattedIdentity}
            </span>
          </div>
        </div>
      </div>
      </header>
    </div>
  );
}
