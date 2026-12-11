"use client";

import { Check, ChevronDown } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/utils/cn";

export interface CustomSelectOption {
  value: string;
  label: string;
}

export interface CustomSelectProps {
  id?: string;
  value: string;
  options: ReadonlyArray<CustomSelectOption>;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  variant?: "default" | "banner";
  className?: string;
  triggerClassName?: string;
}

/**
 * Custom dropdown konsisten bergaya popover rounded-2xl dengan active highlight & checkmark,
 * dirender melalui Portal agar tidak pernah terpotong oleh `overflow-hidden` pada banner/modal.
 */
export function CustomSelect({
  id,
  value,
  options,
  onChange,
  placeholder = "Pilih opsi...",
  ariaLabel,
  disabled = false,
  variant = "default",
  className,
  triggerClassName,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<{
    top: number;
    left: number;
    width: number;
    openUpward: boolean;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLUListElement | null>(null);

  const selectedOption = options.find((option) => option.value === value);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) {
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    const estimatedMenuHeight = Math.min(options.length * 40 + 16, 252);
    const spaceBelow = viewportHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward =
      spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow;

    const maxMenuWidth = Math.max(rect.width, Math.min(320, viewportWidth - 24));
    const width = Math.min(Math.max(rect.width, 180), maxMenuWidth, viewportWidth - 24);
    const left = Math.max(12, Math.min(rect.left, viewportWidth - width - 12));

    setMenuStyle({
      top: openUpward ? rect.top - 8 : rect.bottom + 8,
      left,
      width,
      openUpward,
    });
  }, [options.length]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    updatePosition();

    const handleClickOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = () => {
      updatePosition();
    };

    document.addEventListener("pointerdown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleScrollOrResize, { passive: true });
    window.addEventListener("scroll", handleScrollOrResize, {
      passive: true,
      capture: true,
    });

    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, {
        capture: true,
      });
    };
  }, [isOpen, updatePosition]);

  const baseTriggerClass =
    variant === "banner"
      ? "min-h-[42px] w-full rounded-xl border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs hover:bg-white/20 focus-visible:border-white sm:min-h-[44px] sm:px-4 sm:text-sm"
      : "min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 hover:border-[#09198F]/40 focus-visible:border-[#09198F] focus-visible:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-blue-400/50 dark:focus-visible:border-blue-400";

  return (
    <div className={cn("relative w-full min-w-0", className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => {
          if (!disabled) {
            setIsOpen((prev) => !prev);
          }
        }}
        className={cn(
          "flex items-center justify-between gap-2 text-left outline-none transition disabled:cursor-not-allowed disabled:opacity-55",
          baseTriggerClass,
          isOpen &&
            (variant === "banner"
              ? "border-white bg-white/20"
              : "border-[#09198F] bg-white ring-2 ring-[#09198F]/10 dark:border-blue-400 dark:ring-blue-500/20"),
          triggerClassName,
        )}
      >
        <span
          className={cn(
            "min-w-0 flex-1 truncate",
            !selectedOption &&
              (variant === "banner"
                ? "text-white/75"
                : "text-slate-400 dark:text-slate-400"),
          )}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 transition-transform duration-150",
            variant === "banner"
              ? "text-white/90"
              : "text-[#09198F] dark:text-blue-400",
            isOpen && "rotate-180",
          )}
          strokeWidth={2.1}
          aria-hidden="true"
        />
      </button>

      {isOpen && menuStyle && typeof document !== "undefined"
        ? createPortal(
            <ul
              ref={menuRef}
              role="listbox"
              aria-label={ariaLabel ?? placeholder}
              style={{
                top: menuStyle.top,
                left: menuStyle.left,
                width: menuStyle.width,
                transform: menuStyle.openUpward
                  ? "translateY(-100%)"
                  : undefined,
              }}
              className="popover-enter fixed z-[90] max-h-60 overflow-y-auto overscroll-contain rounded-2xl border border-brand-border/80 bg-white p-1.5 shadow-[0_14px_34px_rgba(15,23,42,0.16)] dark:border-slate-700 dark:bg-slate-800 dark:shadow-slate-950/80"
            >
              {options.length === 0 ? (
                <li className="px-3 py-2 text-xs text-slate-400 dark:text-slate-400">
                  Tidak ada opsi tersedia
                </li>
              ) : (
                options.map((option) => {
                  const isSelected = option.value === value;
                  return (
                    <li
                      key={option.value}
                      role="option"
                      aria-selected={isSelected}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onChange(option.value);
                          setIsOpen(false);
                        }}
                        className={cn(
                          "flex min-h-[40px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition sm:min-h-[36px] sm:py-2 sm:text-xs",
                          isSelected
                            ? "bg-[#EEF2FF] font-semibold text-[#09198F] dark:bg-blue-950/60 dark:text-blue-300"
                            : "font-medium text-brand-ink hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60",
                        )}
                      >
                        <span className="min-w-0 flex-1 break-words leading-snug">
                          {option.label}
                        </span>
                        {isSelected ? (
                          <Check
                            className="h-3.5 w-3.5 shrink-0"
                            strokeWidth={2.2}
                            aria-hidden="true"
                          />
                        ) : null}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>,
            document.body,
          )
        : null}
    </div>
  );
}
