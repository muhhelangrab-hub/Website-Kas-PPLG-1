import {
  MonthId,
  MonthPeriod,
  QrisSubmission,
  Student,
  WeeklyChecklist,
} from '../types/kas';

export const CURRENT_ACTIVE_MONTH_ID: MonthId = '2026-11';
export const WEEKLY_DUES = 5000;
export const MONTHLY_DUES = 20000;

export const QRIS_OFFICIAL_IMAGE_PATH =
  '/assets/aistudio/WhatsApp_Image_2026-11-29_at_21.22.02_8e1f55df.jpeg';

/**
 * Kelas XII PPLG 1 (TA 2026/2027) Semester Ganjil: Juli 2026 - November 2026
 */
export const CLASS_XII_MONTHS: MonthPeriod[] = [
  {
    id: '2026-07',
    label: 'Juli 2026',
    shortLabel: 'Jul 26',
    year: 2026,
    monthIndex: 7,
    tingkat: 'XII',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
  },
  {
    id: '2026-08',
    label: 'Agustus 2026',
    shortLabel: 'Agu 26',
    year: 2026,
    monthIndex: 8,
    tingkat: 'XII',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
  },
  {
    id: '2026-09',
    label: 'September 2026',
    shortLabel: 'Sep 26',
    year: 2026,
    monthIndex: 9,
    tingkat: 'XII',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
  },
  {
    id: '2026-10',
    label: 'Oktober 2026',
    shortLabel: 'Okt 26',
    year: 2026,
    monthIndex: 10,
    tingkat: 'XII',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
  },
  {
    id: '2026-11',
    label: 'November 2026',
    shortLabel: 'Nov 26',
    year: 2026,
    monthIndex: 11,
    tingkat: 'XII',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
  },
];

export const EMPTY_WEEK_CHECKLIST: WeeklyChecklist = [false, false, false, false];

export function getChecklistForMonth(
  student: Student,
  monthId: MonthId
): WeeklyChecklist {
  return student.pembayaranBulanan[monthId] || [false, false, false, false];
}

export function getHolidayChecklist(
  holidayWeeks: Record<MonthId, WeeklyChecklist>,
  monthId: MonthId
): WeeklyChecklist {
  return holidayWeeks[monthId] || [false, false, false, false];
}

export function getActiveWeeksCount(
  holidayWeeks: Record<MonthId, WeeklyChecklist>,
  monthId: MonthId
): number {
  const holidays = getHolidayChecklist(holidayWeeks, monthId);
  return holidays.filter((h) => !h).length;
}

export function getMonthTargetAmount(
  holidayWeeks: Record<MonthId, WeeklyChecklist>,
  monthId: MonthId,
  nominalPerMinggu = WEEKLY_DUES
): number {
  return getActiveWeeksCount(holidayWeeks, monthId) * nominalPerMinggu;
}

export function getMonthPaidWeeksCount(
  student: Student,
  monthId: MonthId,
  holidayWeeks?: Record<MonthId, WeeklyChecklist>
): number {
  const list = getChecklistForMonth(student, monthId);
  const holidays = holidayWeeks ? getHolidayChecklist(holidayWeeks, monthId) : [false, false, false, false];
  return list.filter((paid, idx) => paid && !holidays[idx]).length;
}

export function getMonthPaidAmount(
  student: Student,
  monthId: MonthId,
  nominalPerMinggu = WEEKLY_DUES,
  holidayWeeks?: Record<MonthId, WeeklyChecklist>
): number {
  return getMonthPaidWeeksCount(student, monthId, holidayWeeks) * nominalPerMinggu;
}

export function getMonthArrearsAmount(
  student: Student,
  monthId: MonthId,
  holidayWeeks: Record<MonthId, WeeklyChecklist>,
  nominalPerMinggu = WEEKLY_DUES
): number {
  const checks = getChecklistForMonth(student, monthId);
  const holidays = getHolidayChecklist(holidayWeeks, monthId);
  let unpaidActive = 0;
  for (let i = 0; i < 4; i++) {
    if (!holidays[i] && !checks[i]) {
      unpaidActive += 1;
    }
  }
  return unpaidActive * nominalPerMinggu;
}

export type MonthlyPaymentStatus =
  | 'Lunas'
  | 'Menunggu Verifikasi'
  | 'Kurang'
  | 'Belum Bayar';

export function getMonthlyPaymentStatus(
  student: Student,
  monthId: MonthId,
  holidayWeeks: Record<MonthId, WeeklyChecklist> = {},
  qrisSubmissions: QrisSubmission[] = []
): MonthlyPaymentStatus {
  const checks = getChecklistForMonth(student, monthId);
  const holidays = getHolidayChecklist(holidayWeeks, monthId);

  let activeCount = 0;
  let paidActiveCount = 0;
  for (let i = 0; i < 4; i++) {
    if (!holidays[i]) {
      activeCount += 1;
      if (checks[i]) paidActiveCount += 1;
    }
  }

  if (activeCount === 0 || paidActiveCount === activeCount) {
    return 'Lunas';
  }

  const hasPendingQris = qrisSubmissions.some(
    (q) =>
      q.studentId === student.id &&
      q.monthId === monthId &&
      q.status === 'Menunggu Verifikasi'
  );
  if (hasPendingQris) {
    return 'Menunggu Verifikasi';
  }

  if (paidActiveCount > 0) return 'Kurang';
  return 'Belum Bayar';
}
