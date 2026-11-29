"use client";

import type { PendataanWizardStep } from "@/stores/use-pendataan-wizard-store";
import { cn } from "@/utils/cn";

interface PendataanStepperProps {
  currentStep: PendataanWizardStep;
  maxReachableStep: PendataanWizardStep;
  onSelectStep: (step: PendataanWizardStep) => void;
}

const STEPS: ReadonlyArray<{ step: PendataanWizardStep; label: string }> = [
  { step: 1, label: "Data Instansi" },
  { step: 2, label: "Program & Periode" },
  { step: 3, label: "Konversi MK" },
  { step: 4, label: "Konfirmasi" },
];

export function PendataanStepper({
  currentStep,
  maxReachableStep,
  onSelectStep,
}: PendataanStepperProps) {
  return (
    <nav
      aria-label="Tahapan pengisian pendataan magang"
      className="rounded-[20px] border border-brand-border/75 bg-white px-4 py-3.5 shadow-card sm:px-6"
    >
      <ol className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {STEPS.map((item, index) => {
          const isActive = currentStep === item.step;
          const isCompleted = currentStep > item.step;
          const isUnlocked = item.step <= maxReachableStep;

          return (
            <li key={item.step} className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectStep(item.step)}
                aria-current={isActive ? "step" : undefined}
                className={cn(
                  "flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors",
                  isUnlocked
                    ? "hover:bg-brand-soft"
                    : "opacity-60",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-extrabold transition-colors",
                    isActive || isCompleted
                      ? "bg-brand-royal text-white"
                      : "bg-brand-soft text-brand-muted",
                  )}
                >
                  {isCompleted ? (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : (
                    item.step
                  )}
                </span>

                <span
                  className={cn(
                    "min-w-0 truncate text-[12.5px] font-bold",
                    isActive || isCompleted
                      ? "text-brand-royal"
                      : "text-brand-muted",
                  )}
                >
                  {item.label}
                </span>
              </button>

              {index < STEPS.length - 1 ? (
                <div
                  aria-hidden="true"
                  className={cn(
                    "hidden h-[2px] w-6 shrink-0 rounded-full md:block",
                    currentStep > item.step
                      ? "bg-brand-royal"
                      : "bg-slate-200",
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
