import type { JenisCatatanLogbook } from "@prisma/client";

const MS_PER_DAY = 86_400_000;
const YYYY_MM_DD_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

const monthNameFormatter = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const shortDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export interface InternshipPeriodMetrics {
  startStr: string;
  endStr: string;
  totalDays: number;
  totalWeeks: number;
  totalMonths: number;
}

export interface PeriodDateRange {
  start: string;
  end: string;
  label: string;
}

export type LogbookPeriodValidationResult =
  | {
      valid: true;
      expectedPeriod: number;
      periodRange: PeriodDateRange;
    }
  | {
      valid: false;
      field: "tanggal" | "mingguKe";
      message: string;
      fieldMessage: string;
    };

export function toYyyyMmDd(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  const trimmed = value.trim();
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (match) {
    return match[1];
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }
  return parsed.toISOString().slice(0, 10);
}

export function isValidYyyyMmDd(value: string): boolean {
  const match = YYYY_MM_DD_REGEX.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

export function getTodayWibYyyyMmDd(): string {
  const shiftedWib = new Date(Date.now() + 7 * 3600_000);
  return shiftedWib.toISOString().slice(0, 10);
}

function parseUtcDateMs(yyyyMmDd: string): number {
  const [year, month, day] = yyyyMmDd.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function parseYearMonth(yyyyMmDd: string): { year: number; month: number } {
  const [year, month] = yyyyMmDd.split("-").map(Number);
  return { year, month };
}

function addCalendarDays(yyyyMmDd: string, days: number): string {
  const ms = parseUtcDateMs(yyyyMmDd) + days * MS_PER_DAY;
  return new Date(ms).toISOString().slice(0, 10);
}

function diffCalendarDays(startStr: string, endStr: string): number {
  return Math.floor(
    (parseUtcDateMs(endStr) - parseUtcDateMs(startStr)) / MS_PER_DAY,
  );
}

function formatUtcShortDate(yyyyMmDd: string): string {
  if (!isValidYyyyMmDd(yyyyMmDd)) {
    return yyyyMmDd;
  }
  return shortDateFormatter.format(new Date(`${yyyyMmDd}T00:00:00.000Z`));
}

export function formatPeriodDateRangeLabel(start: string, end: string): string {
  if (start === end) {
    return formatUtcShortDate(start);
  }
  return `${formatUtcShortDate(start)} – ${formatUtcShortDate(end)}`;
}

export function getInternshipPeriodMetrics(
  tanggalMulai: Date | string,
  tanggalSelesai: Date | string,
): InternshipPeriodMetrics {
  const startStr = toYyyyMmDd(tanggalMulai);
  const endStr = toYyyyMmDd(tanggalSelesai);

  if (!isValidYyyyMmDd(startStr) || !isValidYyyyMmDd(endStr) || endStr < startStr) {
    return {
      startStr,
      endStr,
      totalDays: 0,
      totalWeeks: 1,
      totalMonths: 1,
    };
  }

  const diffDays = diffCalendarDays(startStr, endStr);
  const totalWeeks = Math.floor(diffDays / 7) + 1;

  const startYm = parseYearMonth(startStr);
  const endYm = parseYearMonth(endStr);
  const totalMonths =
    (endYm.year - startYm.year) * 12 + (endYm.month - startYm.month) + 1;

  return {
    startStr,
    endStr,
    totalDays: diffDays + 1,
    totalWeeks,
    totalMonths,
  };
}

export function getMaxPeriodNumber(
  jenisCatatan: JenisCatatanLogbook,
  tanggalMulai: Date | string,
  tanggalSelesai: Date | string,
): number {
  const metrics = getInternshipPeriodMetrics(tanggalMulai, tanggalSelesai);
  return jenisCatatan === "REKAP_BULANAN"
    ? metrics.totalMonths
    : metrics.totalWeeks;
}

export function getWeekNumberForDate(
  tanggalMulai: Date | string,
  tanggalSelesai: Date | string,
  tanggal: Date | string,
): number | null {
  const startStr = toYyyyMmDd(tanggalMulai);
  const endStr = toYyyyMmDd(tanggalSelesai);
  const targetStr = toYyyyMmDd(tanggal);

  if (
    !isValidYyyyMmDd(startStr) ||
    !isValidYyyyMmDd(endStr) ||
    !isValidYyyyMmDd(targetStr)
  ) {
    return null;
  }

  if (targetStr < startStr || targetStr > endStr) {
    return null;
  }

  const diffDays = diffCalendarDays(startStr, targetStr);
  return Math.floor(diffDays / 7) + 1;
}

export function getMonthNumberForDate(
  tanggalMulai: Date | string,
  tanggalSelesai: Date | string,
  tanggal: Date | string,
): number | null {
  const startStr = toYyyyMmDd(tanggalMulai);
  const endStr = toYyyyMmDd(tanggalSelesai);
  const targetStr = toYyyyMmDd(tanggal);

  if (
    !isValidYyyyMmDd(startStr) ||
    !isValidYyyyMmDd(endStr) ||
    !isValidYyyyMmDd(targetStr)
  ) {
    return null;
  }

  if (targetStr < startStr || targetStr > endStr) {
    return null;
  }

  const startYm = parseYearMonth(startStr);
  const targetYm = parseYearMonth(targetStr);
  return (targetYm.year - startYm.year) * 12 + (targetYm.month - startYm.month) + 1;
}

export function getPeriodNumberForDate(
  jenisCatatan: JenisCatatanLogbook,
  tanggalMulai: Date | string,
  tanggalSelesai: Date | string,
  tanggal: Date | string,
): number | null {
  return jenisCatatan === "REKAP_BULANAN"
    ? getMonthNumberForDate(tanggalMulai, tanggalSelesai, tanggal)
    : getWeekNumberForDate(tanggalMulai, tanggalSelesai, tanggal);
}

export function getWeekDateRange(
  tanggalMulai: Date | string,
  tanggalSelesai: Date | string,
  weekNumber: number,
): PeriodDateRange | null {
  const metrics = getInternshipPeriodMetrics(tanggalMulai, tanggalSelesai);
  if (
    !Number.isInteger(weekNumber) ||
    weekNumber < 1 ||
    weekNumber > metrics.totalWeeks ||
    !isValidYyyyMmDd(metrics.startStr) ||
    !isValidYyyyMmDd(metrics.endStr)
  ) {
    return null;
  }

  const rawStart = addCalendarDays(metrics.startStr, (weekNumber - 1) * 7);
  const rawEnd = addCalendarDays(metrics.startStr, weekNumber * 7 - 1);
  const end = rawEnd > metrics.endStr ? metrics.endStr : rawEnd;

  return {
    start: rawStart,
    end,
    label: formatPeriodDateRangeLabel(rawStart, end),
  };
}

export function getMonthDateRange(
  tanggalMulai: Date | string,
  tanggalSelesai: Date | string,
  monthNumber: number,
): (PeriodDateRange & { monthLabel: string }) | null {
  const metrics = getInternshipPeriodMetrics(tanggalMulai, tanggalSelesai);
  if (
    !Number.isInteger(monthNumber) ||
    monthNumber < 1 ||
    monthNumber > metrics.totalMonths ||
    !isValidYyyyMmDd(metrics.startStr) ||
    !isValidYyyyMmDd(metrics.endStr)
  ) {
    return null;
  }

  const startYm = parseYearMonth(metrics.startStr);
  const zeroBasedMonth = startYm.year * 12 + (startYm.month - 1) + (monthNumber - 1);
  const targetYear = Math.floor(zeroBasedMonth / 12);
  const targetMonth = (zeroBasedMonth % 12) + 1;

  const firstDay = `${String(targetYear).padStart(4, "0")}-${String(targetMonth).padStart(2, "0")}-01`;
  const lastDayDate = new Date(Date.UTC(targetYear, targetMonth, 0));
  const lastDay = lastDayDate.toISOString().slice(0, 10);

  const start = firstDay < metrics.startStr ? metrics.startStr : firstDay;
  const end = lastDay > metrics.endStr ? metrics.endStr : lastDay;
  const monthLabel = monthNameFormatter.format(
    new Date(Date.UTC(targetYear, targetMonth - 1, 1)),
  );

  return {
    start,
    end,
    label: formatPeriodDateRangeLabel(start, end),
    monthLabel,
  };
}

export function getPeriodDateRange(
  jenisCatatan: JenisCatatanLogbook,
  tanggalMulai: Date | string,
  tanggalSelesai: Date | string,
  periodNumber: number,
): PeriodDateRange | null {
  return jenisCatatan === "REKAP_BULANAN"
    ? getMonthDateRange(tanggalMulai, tanggalSelesai, periodNumber)
    : getWeekDateRange(tanggalMulai, tanggalSelesai, periodNumber);
}

export function getDefaultDateForPeriod(
  jenisCatatan: JenisCatatanLogbook,
  tanggalMulai: Date | string,
  tanggalSelesai: Date | string,
  periodNumber: number,
  todayStr: string = getTodayWibYyyyMmDd(),
): string {
  const range = getPeriodDateRange(
    jenisCatatan,
    tanggalMulai,
    tanggalSelesai,
    periodNumber,
  );
  if (!range) {
    return toYyyyMmDd(tanggalMulai);
  }
  if (todayStr >= range.start && todayStr <= range.end) {
    return todayStr;
  }
  if (todayStr > range.end) {
    return range.end;
  }
  return range.start;
}

export function getSuggestedPeriodNumber(
  jenisCatatan: JenisCatatanLogbook,
  tanggalMulai: Date | string,
  tanggalSelesai: Date | string,
  usedPeriods: ReadonlySet<number>,
  _todayStr: string = getTodayWibYyyyMmDd(),
): number | null {
  void _todayStr;
  const metrics = getInternshipPeriodMetrics(tanggalMulai, tanggalSelesai);
  const maxPeriod =
    jenisCatatan === "REKAP_BULANAN" ? metrics.totalMonths : metrics.totalWeeks;

  for (let period = 1; period <= maxPeriod; period += 1) {
    if (!usedPeriods.has(period)) {
      return period;
    }
  }

  return null;
}

export type LogbookSequenceValidationResult =
  | { valid: true }
  | {
      valid: false;
      missingPeriod: number;
      message: string;
      fieldMessage: string;
    };

export function findMissingPreviousPeriod(
  mingguKe: number,
  existingPeriods: ReadonlySet<number> | ReadonlyArray<number>,
): number | null {
  if (!Number.isInteger(mingguKe) || mingguKe <= 1) {
    return null;
  }

  const periodSet =
    existingPeriods instanceof Set
      ? existingPeriods
      : new Set(existingPeriods);

  for (let period = 1; period < mingguKe; period += 1) {
    if (!periodSet.has(period)) {
      return period;
    }
  }

  return null;
}

export function validateLogbookPeriodSequence(params: {
  jenisCatatan: JenisCatatanLogbook;
  mingguKe: number;
  existingPeriods: ReadonlySet<number> | ReadonlyArray<number>;
}): LogbookSequenceValidationResult {
  const { jenisCatatan, mingguKe, existingPeriods } = params;
  const missingPeriod = findMissingPreviousPeriod(mingguKe, existingPeriods);

  if (missingPeriod === null) {
    return { valid: true };
  }

  const isRekapBulanan = jenisCatatan === "REKAP_BULANAN";
  const missingLabel = isRekapBulanan
    ? `Bulan ke-${missingPeriod}`
    : `Minggu ke-${missingPeriod}`;
  const targetLabel = isRekapBulanan
    ? `Bulan ke-${mingguKe}`
    : `Minggu ke-${mingguKe}`;

  return {
    valid: false,
    missingPeriod,
    message: `Harap isi logbook ${missingLabel} terlebih dahulu sebelum mengisi ${targetLabel}.`,
    fieldMessage: `Harus mengisi ${missingLabel} terlebih dahulu.`,
  };
}

export function validateLogbookPeriodConsistency(params: {
  jenisCatatan: JenisCatatanLogbook;
  tanggal: Date | string;
  mingguKe: number;
  tanggalMulai: Date | string;
  tanggalSelesai: Date | string;
}): LogbookPeriodValidationResult {
  const { jenisCatatan, tanggal, mingguKe, tanggalMulai, tanggalSelesai } =
    params;

  const metrics = getInternshipPeriodMetrics(tanggalMulai, tanggalSelesai);
  const targetStr = toYyyyMmDd(tanggal);
  const isRekapBulanan = jenisCatatan === "REKAP_BULANAN";
  const dateLabel = isRekapBulanan ? "Tanggal rekap bulanan" : "Tanggal kegiatan";
  const periodLabel = isRekapBulanan ? "Bulan ke-" : "Minggu ke-";
  const maxPeriod = isRekapBulanan ? metrics.totalMonths : metrics.totalWeeks;

  if (!isValidYyyyMmDd(targetStr)) {
    return {
      valid: false,
      field: "tanggal",
      message: `${dateLabel} tidak valid.`,
      fieldMessage: "Format tanggal tidak valid (gunakan YYYY-MM-DD).",
    };
  }

  if (targetStr < metrics.startStr || targetStr > metrics.endStr) {
    return {
      valid: false,
      field: "tanggal",
      message: `${dateLabel} (${targetStr}) harus berada dalam rentang periode magang (${metrics.startStr} s.d. ${metrics.endStr}).`,
      fieldMessage: `Tanggal wajib berada di antara ${metrics.startStr} hingga ${metrics.endStr}.`,
    };
  }

  if (!Number.isInteger(mingguKe) || mingguKe < 1 || mingguKe > maxPeriod) {
    return {
      valid: false,
      field: "mingguKe",
      message: `${periodLabel}${mingguKe} di luar rentang periode magang (maksimal ${maxPeriod} ${isRekapBulanan ? "bulan" : "minggu"} untuk periode ${metrics.startStr} s.d. ${metrics.endStr}).`,
      fieldMessage: `${periodLabel} wajib di antara 1 hingga ${maxPeriod}.`,
    };
  }

  const expectedPeriod = getPeriodNumberForDate(
    jenisCatatan,
    metrics.startStr,
    metrics.endStr,
    targetStr,
  );
  const expectedRange =
    expectedPeriod !== null
      ? getPeriodDateRange(
          jenisCatatan,
          metrics.startStr,
          metrics.endStr,
          expectedPeriod,
        )
      : null;

  if (expectedPeriod === null || !expectedRange) {
    return {
      valid: false,
      field: "tanggal",
      message: `${dateLabel} tidak dapat dipetakan ke periode magang aktif.`,
      fieldMessage: "Tanggal tidak berada dalam periode magang aktif.",
    };
  }

  if (mingguKe !== expectedPeriod) {
    return {
      valid: false,
      field: "mingguKe",
      message: `${dateLabel} (${targetStr}) termasuk dalam ${periodLabel}${expectedPeriod} (${expectedRange.start} s.d. ${expectedRange.end}), bukan ${periodLabel}${mingguKe}.`,
      fieldMessage: `Tanggal ${targetStr} sesuai dengan ${periodLabel}${expectedPeriod}.`,
    };
  }

  return {
    valid: true,
    expectedPeriod,
    periodRange: expectedRange,
  };
}
