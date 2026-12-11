import type { ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";

export interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  headingId?: string;
  headingRef?: Ref<HTMLHeadingElement>;
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  headingId,
  headingRef,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-3 sm:gap-4",
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow ? (
          <span className="block text-xs font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            {eyebrow}
          </span>
        ) : null}
        <h2
          id={headingId}
          ref={headingRef}
          className="mb-1.5 mt-1 font-heading text-[20px] font-medium leading-tight tracking-[-0.4px] text-[#14213D] sm:mb-2 sm:text-[22px] sm:leading-[25.96px] sm:tracking-[-0.44px] dark:text-slate-100"
        >
          {title}
        </h2>
        {description ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        ) : null}
      </div>

      {action ? <div className="max-w-full shrink-0">{action}</div> : null}
    </div>
  );
}

