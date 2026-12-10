"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Renders modal overlays directly into `document.body` so they are never
 * clipped by parent overflow/stacking contexts or shifted by `space-y-*` margins.
 */
export function ModalPortal({ children }: { children: ReactNode }) {
  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(children, document.body);
}
