"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { HamburgerMenuIcon } from "@/components/layouts/nav-icons";
import { NotificationBell } from "@/components/layouts/notification-bell";
import type { RoleUserType } from "@/types";

export interface TopProfileHeaderProps {
  role: RoleUserType;
  roleLabel: string;
  displayName: string;
  rawIdentity: string;
  isMobileSidebarOpen: boolean;
  onToggleMobileSidebar: () => void;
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
    <header className="flex items-center justify-end gap-3">
      <button
        type="button"
        onClick={onToggleMobileSidebar}
        aria-label="Buka menu navigasi"
        aria-expanded={isMobileSidebarOpen}
        className="mr-auto inline-flex h-11 w-11 items-center justify-center rounded-xl border border-transparent bg-white text-slate-900 shadow-card transition-colors duration-300 hover:bg-brand-soft dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 lg:hidden"
      >
        <HamburgerMenuIcon />
      </button>

      <div className="flex items-center gap-3.5 sm:gap-4">
        <button
          type="button"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
          title={isDark ? "Mode terang" : "Mode gelap"}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-brand-border bg-white text-slate-900 shadow-sm transition hover:border-[#09198F] hover:text-[#09198F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-blue-400 dark:hover:text-blue-400"
        >
          {isDark ? (
            <Sun className="h-[19px] w-[19px]" aria-hidden="true" />
          ) : (
            <Moon className="h-[19px] w-[19px]" aria-hidden="true" />
          )}
        </button>

        <NotificationBell />

        <div className="hidden min-w-[108px] flex-col items-start rounded-[14px] border border-brand-border bg-white px-4 py-1.5 dark:border-slate-700 dark:bg-slate-900 sm:flex">
          <span className="text-[10px] font-semibold leading-tight text-brand-muted dark:text-slate-400">
            Role
          </span>
          <span className="text-[12.5px] font-bold leading-snug text-slate-900 dark:text-slate-100">
            {roleLabel}
          </span>
        </div>

        <div className="flex items-center gap-3 py-0.5 pl-1 pr-1.5">
          <div
            aria-hidden="true"
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-royal to-brand-bright text-[14px] font-bold text-white"
          >
            {initials}
          </div>
          <div className="flex min-w-0 flex-col text-left">
            <span className="max-w-[190px] truncate text-[13.5px] font-bold leading-tight text-slate-900 dark:text-slate-100 sm:max-w-[280px]">
              {displayName}
            </span>
            <span className="mt-0.5 text-[11px] font-medium leading-tight text-brand-muted dark:text-slate-400">
              {formattedIdentity}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
