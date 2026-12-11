"use client";

import type { CSSProperties } from "react";
import type { StatusPendataan } from "@prisma/client";
import Image from "next/image";
import { StatusBadge } from "@/components/uis/status-badge";
import { getStatusPendataanMeta } from "@/features/pendataans/components/program-mbkm-options";
import { useAdaptiveStickyMaxHeight } from "@/hooks/use-adaptive-sticky-max-height";

interface PendataanSummaryStickyProps {
  studentName: string;
  studentNim: string;
  semesterName?: string | null;
  totalCourses: number;
  totalSks: number;
  statusPendataan?: StatusPendataan;
}

export function PendataanSummarySticky({
  studentName,
  studentNim,
  semesterName,
  totalCourses,
  totalSks,
  statusPendataan,
}: PendataanSummaryStickyProps) {
  const statusMeta = getStatusPendataanMeta(statusPendataan);
  const { ref, maxHeightPx } = useAdaptiveStickyMaxHeight<HTMLElement>();

  return (
    <aside
      ref={ref}
      aria-label="Ringkasan Pendataan"
      style={
        maxHeightPx
          ? ({ "--sticky-max-h": `${maxHeightPx}px` } as CSSProperties)
          : undefined
      }
      className="flex flex-col rounded-[20px] border border-[#E1E5F2]/85 bg-white p-5 shadow-[0px_10px_18px_rgba(32,45,104,0.07)] sm:p-[22px] lg:sticky lg:top-[106px] lg:h-full lg:min-h-fit lg:max-h-[var(--sticky-max-h)] lg:overflow-y-auto dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
    >
      <div
        aria-hidden="true"
        className="mb-4 flex h-[66px] w-[66px] items-center justify-center rounded-[21px] bg-[linear-gradient(145deg,#DFF4FF_6%,#EEEBFF_94%)] dark:bg-[linear-gradient(145deg,rgba(14,116,144,0.28),rgba(79,70,229,0.28))]"
      >
        <Image
          src="/assets/icons/pendataan/graduation-cap.svg"
          alt=""
          width={34}
          height={34}
          className="h-[34px] w-[34px] shrink-0 dark:brightness-0 dark:invert"
        />
      </div>

      <h2 className="font-heading text-[16px] font-medium text-[#14213D] dark:text-slate-100">
        Ringkasan Pendataan
      </h2>
      {semesterName ? (
        <p className="mt-0.5 text-[11.5px] font-normal text-[#71809B] dark:text-slate-400">
          Semester {semesterName}
        </p>
      ) : null}

      <div className="mt-4 space-y-3.5">
        <div>
          <span className="block text-[11px] font-normal text-[#71809B] dark:text-slate-400">
            Mahasiswa
          </span>
          <p className="mt-0.5 text-[13.5px] font-bold text-[#14213D] dark:text-slate-100">
            {studentName}
          </p>
          <p className="text-[11.5px] font-normal text-[#71809B] dark:text-slate-400">
            {studentNim}
          </p>
        </div>

        <div>
          <span className="block text-[11px] font-normal text-[#71809B] dark:text-slate-400">
            Konversi MK
          </span>
          <p className="mt-0.5 text-[13.5px] font-bold text-[#14213D] dark:text-slate-100">
            {totalCourses} mata kuliah
          </p>
          <p className="text-[11.5px] font-normal text-[#71809B] dark:text-slate-400">
            Total {totalSks} SKS
          </p>
        </div>

        <div>
          <span className="mb-1.5 block text-[11px] font-normal text-[#71809B] dark:text-slate-400">
            Status
          </span>
          <StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>
        </div>
      </div>

      <div className="mt-auto flex items-start gap-2 pt-5 text-[11.5px] leading-[1.45] text-[#71809B] dark:text-slate-400">
        <Image
          src="/assets/icons/pendataan/check-green.svg"
          alt=""
          width={15}
          height={15}
          className="mt-0.5 h-[15px] w-[15px] shrink-0"
        />
        <span>
          Data akan diverifikasi Admin Prodi sebelum penerbitan SK resmi.
        </span>
      </div>
    </aside>
  );
}
