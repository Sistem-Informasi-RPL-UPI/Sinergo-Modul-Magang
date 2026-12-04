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
      className="w-full rounded-[18px] border border-slate-200 bg-white px-[18px] py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 md:gap-4">
        {STEPS.map((item) => {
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
                  "flex min-h-[36px] shrink-0 items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition-colors",
                  isUnlocked
                    ? "hover:bg-brand-soft dark:hover:bg-slate-800"
                    : "opacity-60",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold transition-colors",
                    isActive || isCompleted
                      ? "bg-[#0300B7] text-white dark:bg-blue-600"
                      : "bg-[#F2F5FF] text-[#71809B] dark:bg-slate-800 dark:text-slate-400",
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
                    "whitespace-nowrap text-[12px] font-bold",
                    isActive || isCompleted
                      ? "text-[#0300B7] dark:text-blue-400"
                      : "text-[#71809B] dark:text-slate-400",
                  )}
                >
                  {item.label}
                </span>
              </button>

              <div
                aria-hidden="true"
                className={cn(
                  "hidden h-px flex-1 md:block",
                  currentStep > item.step
                    ? "bg-[#0300B7] dark:bg-blue-500"
                    : "bg-[#E7EBF6] dark:bg-slate-800",
                )}
              />
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
