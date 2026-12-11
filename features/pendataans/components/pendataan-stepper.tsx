"use client";

import { motion } from "framer-motion";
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
      className="w-full rounded-[18px] border border-slate-200 bg-white px-3 py-2.5 shadow-sm sm:px-[18px] sm:py-3 dark:border-slate-800 dark:bg-slate-900"
    >
      <ol className="notif-tabs-scroll flex flex-nowrap items-center gap-2 overflow-x-auto sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible lg:grid-cols-4 lg:gap-4">
        {STEPS.map((item) => {
          const isActive = currentStep === item.step;
          const isCompleted = currentStep > item.step;
          const isUnlocked = item.step <= maxReachableStep;

          return (
            <li key={item.step} className="flex shrink-0 items-center gap-2.5 sm:shrink">
              <button
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectStep(item.step)}
                aria-current={isActive ? "step" : undefined}
                className={cn(
                  "relative flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl px-2 py-1 text-left transition-colors duration-200 sm:min-h-[38px]",
                  isUnlocked
                    ? "hover:bg-brand-soft/70 dark:hover:bg-slate-800/70"
                    : "opacity-60",
                )}
              >
                {isActive ? (
                  <motion.span
                    layoutId="pendataan-active-pill"
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 30,
                    }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-[#0300B7]/[0.06] dark:bg-blue-500/15"
                  />
                ) : null}

                <motion.span
                  initial={false}
                  animate={{
                    scale: isActive ? 1.06 : 1,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 26,
                  }}
                  className={cn(
                    "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold transition-colors duration-300",
                    isActive
                      ? "bg-[#0300B7] text-white ring-4 ring-[#0300B7]/15 dark:bg-blue-600 dark:ring-blue-500/25"
                      : isCompleted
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
                      <motion.path
                        d="M20 6L9 17l-5-5"
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.28, ease: "easeOut" }}
                      />
                    </svg>
                  ) : (
                    item.step
                  )}
                </motion.span>

                <span
                  className={cn(
                    "relative z-10 whitespace-nowrap text-[12px] font-bold transition-colors duration-300",
                    isActive || isCompleted
                      ? "text-[#0300B7] dark:text-blue-400"
                      : "text-[#71809B] dark:text-slate-400",
                  )}
                >
                  {item.label}
                </span>
              </button>

              {item.step < STEPS.length ? (
                <div
                  aria-hidden="true"
                  className="relative hidden h-[2px] flex-1 overflow-hidden rounded-full bg-[#E7EBF6] lg:block dark:bg-slate-800"
                >
                  <motion.div
                    initial={false}
                    animate={{ scaleX: isCompleted ? 1 : 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: "left" }}
                    className="absolute inset-0 rounded-full bg-[#0300B7] dark:bg-blue-500"
                  />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
