"use client";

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

export function TopProfileHeader({
  role,
  roleLabel,
  displayName,
  rawIdentity,
  isMobileSidebarOpen,
  onToggleMobileSidebar,
}: TopProfileHeaderProps) {
  const initials = computeInitials(displayName);
  const formattedIdentity = formatRoleIdentity(role, rawIdentity);

  return (
    <header className="flex items-center justify-end gap-3">
      <button
        type="button"
        onClick={onToggleMobileSidebar}
        aria-label="Buka menu navigasi"
        aria-expanded={isMobileSidebarOpen}
        className="mr-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-ink shadow-card transition-colors hover:bg-brand-soft lg:hidden"
      >
        <HamburgerMenuIcon />
      </button>

      <div className="flex items-center gap-3.5 sm:gap-4">
        <NotificationBell />

        <div className="hidden min-w-[108px] flex-col items-start rounded-[14px] border border-brand-border bg-white px-4 py-1.5 sm:flex">
          <span className="text-[10px] font-semibold leading-tight text-brand-muted">
            Role
          </span>
          <span className="text-[12.5px] font-bold leading-snug text-brand-ink">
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
            <span className="max-w-[190px] truncate text-[13.5px] font-bold leading-tight text-brand-ink sm:max-w-[280px]">
              {displayName}
            </span>
            <span className="mt-0.5 text-[11px] font-medium leading-tight text-brand-muted">
              {formattedIdentity}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
