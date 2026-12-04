import {
  BookOpen,
  Briefcase,
  Building2,
  ClipboardCheck,
  FileText,
  LayoutGrid,
  LogOut,
  Sparkles,
} from "lucide-react";
import type { SVGProps } from "react";
import type { NavIconKey } from "@/types";

type IconProps = SVGProps<SVGSVGElement>;

export function NavMenuIcon({
  icon,
  className = "h-[18px] w-[18px]",
  ...props
}: IconProps & { icon: NavIconKey }) {
  switch (icon) {
    case "beranda":
      return <LayoutGrid className={className} aria-hidden="true" {...props} />;
    case "pendataan":
      return <Briefcase className={className} aria-hidden="true" {...props} />;
    case "logbook":
      return <BookOpen className={className} aria-hidden="true" {...props} />;
    case "berkas":
      return <FileText className={className} aria-hidden="true" {...props} />;
    case "lowongan":
      return <Building2 className={className} aria-hidden="true" {...props} />;
    case "verifikasi":
      return (
        <ClipboardCheck className={className} aria-hidden="true" {...props} />
      );
  }
}

export function SsoSyncIcon({
  className = "h-[18px] w-[18px]",
  ...props
}: IconProps) {
  return <Sparkles className={className} aria-hidden="true" {...props} />;
}

export function LogoutDoorIcon({
  className = "h-[18px] w-[18px]",
  ...props
}: IconProps) {
  return <LogOut className={className} aria-hidden="true" {...props} />;
}

export function HamburgerMenuIcon({
  className = "h-5 w-5",
  ...props
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

export function CloseCrossIcon({
  className = "h-5 w-5",
  ...props
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
