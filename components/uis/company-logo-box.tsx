"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/utils/cn";

export interface CompanyLogoBoxProps {
  companyName: string;
  logoUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const KNOWN_COMPANY_ASSETS: ReadonlyArray<{
  pattern: RegExp;
  assetPath: string;
}> = [
  { pattern: /\bgojek\b/i, assetPath: "/assets/images/Gojek.png" },
  { pattern: /\btraveloka\b/i, assetPath: "/assets/images/Traveloka.png" },
  {
    pattern: /\b(telkom|telkomsel)\b/i,
    assetPath: "/assets/images/Telkomsel.png",
  },
  { pattern: /\bdicoding\b/i, assetPath: "/assets/images/Dicoding.png" },
  { pattern: /\bshopee\b/i, assetPath: "/assets/images/Shopee.svg" },
  { pattern: /\b(lab rpl|upi)\b/i, assetPath: "/assets/images/logo.png" },
];

const SIZE_CLASSES: Record<
  "sm" | "md" | "lg",
  { box: string; px: number; text: string }
> = {
  sm: { box: "h-10 w-10 rounded-[11px]", px: 28, text: "text-[11px]" },
  md: { box: "h-11 w-11 rounded-[12px]", px: 30, text: "text-[12px]" },
  lg: { box: "h-[52px] w-[52px] rounded-[14px]", px: 36, text: "text-[14px]" },
};

function resolveKnownAsset(companyName: string): string | null {
  for (const item of KNOWN_COMPANY_ASSETS) {
    if (item.pattern.test(companyName)) {
      return item.assetPath;
    }
  }
  return null;
}

function getCompanyMonogram(companyName: string): string {
  const words = companyName
    .replace(/\b(PT|CV|Tbk|Persero)\b\.?/gi, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return "MI";
  }

  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function CompanyLogoBox({
  companyName,
  logoUrl,
  size = "md",
  className,
}: CompanyLogoBoxProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const dimension = SIZE_CLASSES[size];
  const localAsset = resolveKnownAsset(companyName);
  const trimmedLogo = logoUrl?.trim() || null;

  const candidateSrc = trimmedLogo ?? localAsset;
  const effectiveSrc =
    candidateSrc && candidateSrc !== failedSrc
      ? candidateSrc
      : localAsset && localAsset !== failedSrc
        ? localAsset
        : null;

  if (effectiveSrc) {
    const isLocalRaster =
      effectiveSrc.startsWith("/assets/") && !effectiveSrc.endsWith(".svg");
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ring-1 ring-slate-100",
          dimension.box,
          className,
        )}
      >
        {isLocalRaster ? (
          <Image
            src={effectiveSrc}
            alt={`Logo ${companyName}`}
            width={dimension.px}
            height={dimension.px}
            className="h-full w-full object-contain p-1"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={effectiveSrc}
            alt={`Logo ${companyName}`}
            width={dimension.px}
            height={dimension.px}
            onError={() => setFailedSrc(effectiveSrc)}
            className="h-full w-full object-contain p-1"
          />
        )}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center bg-brand-soft font-heading font-extrabold text-brand-royal ring-1 ring-brand-border/60 dark:bg-slate-800 dark:text-blue-400 dark:ring-slate-700",
        dimension.box,
        dimension.text,
        className,
      )}
    >
      {getCompanyMonogram(companyName)}
    </div>
  );
}
