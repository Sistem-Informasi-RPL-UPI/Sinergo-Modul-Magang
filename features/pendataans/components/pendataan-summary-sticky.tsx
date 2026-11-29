import type { StatusPendataan } from "@prisma/client";
import { StatusBadge } from "@/components/uis/status-badge";
import { getStatusPendataanMeta } from "@/features/pendataans/components/program-mbkm-options";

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

  return (
    <aside
      aria-label="Ringkasan Pendataan"
      className="rounded-[24px] border border-brand-border/75 bg-white p-6 shadow-card lg:sticky lg:top-4"
    >
      <div
        aria-hidden="true"
        className="mb-5 flex h-12 w-12 items-center justify-center rounded-[14px] bg-brand-soft text-brand-royal"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-6 w-6"
        >
          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
          <path d="M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
      </div>

      <h2 className="font-heading text-[18px] font-extrabold text-brand-ink">
        Ringkasan Pendataan
      </h2>
      {semesterName ? (
        <p className="mt-0.5 text-[12px] font-medium text-brand-muted">
          Semester {semesterName}
        </p>
      ) : null}

      <div className="mt-5 space-y-4">
        <div>
          <span className="block text-[11.5px] font-medium text-brand-muted">
            Mahasiswa
          </span>
          <p className="mt-0.5 text-[14px] font-bold text-brand-ink">
            {studentName}
          </p>
          <p className="text-[12px] font-medium text-brand-muted">
            {studentNim}
          </p>
        </div>

        <div>
          <span className="block text-[11.5px] font-medium text-brand-muted">
            Konversi MK
          </span>
          <p className="mt-0.5 text-[14px] font-bold text-brand-ink">
            {totalCourses} mata kuliah
          </p>
          <p className="text-[12px] font-medium text-brand-muted">
            Total {totalSks} SKS
          </p>
        </div>

        <div>
          <span className="mb-1.5 block text-[11.5px] font-medium text-brand-muted">
            Status
          </span>
          <StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>
        </div>
      </div>

      <div className="mt-5 flex items-start gap-2 border-t border-slate-100 pt-4 text-[12px] leading-relaxed text-brand-muted">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]"
          aria-hidden="true"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
        <span>
          Data akan diverifikasi Admin Prodi sebelum penerbitan SK resmi.
        </span>
      </div>
    </aside>
  );
}
