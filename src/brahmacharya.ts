import { getLocalDateString, getRelativeLocalDateString } from './sadhana';
import { WeekStartDay } from './settings';

export const BRAHMACHARYA_DATES_STORAGE_KEY = 'bhakti_brahmacharya_dates';
export const BHAKTI_BRAHMACHARYA_UPDATED_EVENT = 'bhakti-brahmacharya-updated';

export type BrahmacharyaStageName =
  | 'Fresh start'
  | 'Newbie'
  | 'Novice'
  | 'Rookie'
  | 'Pro'
  | 'Fighter'
  | 'Sadhak'
  | 'Mahatma';

export interface BrahmacharyaStageInfo {
  name: BrahmacharyaStageName;
  rangeLabel: string;
}

/**
 * Resolve non-overlapping inclusive stage bands for consecutive days strong:
 * - 0: Fresh start
 * - 1–7: Newbie
 * - 8–20: Novice
 * - 21–45: Rookie
 * - 46–79: Pro
 * - 80–149: Fighter
 * - 150–300: Sadhak
 * - 301–365+: Mahatma
 */
export function getBrahmacharyaStage(days: number): BrahmacharyaStageInfo {
  if (days <= 0) return { name: 'Fresh start', rangeLabel: '0' };
  if (days <= 7) return { name: 'Newbie', rangeLabel: '1–7' };
  if (days <= 20) return { name: 'Novice', rangeLabel: '8–20' };
  if (days <= 45) return { name: 'Rookie', rangeLabel: '21–45' };
  if (days <= 79) return { name: 'Pro', rangeLabel: '46–79' };
  if (days <= 149) return { name: 'Fighter', rangeLabel: '80–149' };
  if (days <= 300) return { name: 'Sadhak', rangeLabel: '150–300' };
  return { name: 'Mahatma', rangeLabel: '301–365+' };
}

/**
 * Compute percentage progress (0–100) within the current stage band toward
 * the next tier threshold, without altering streak calculation.
 */
export function getBrahmacharyaStageProgress(days: number): {
  percent: number;
  nextThreshold: number | null;
} {
  if (days <= 0) return { percent: 0, nextThreshold: 1 };
  const bands: ReadonlyArray<{ min: number; max: number; next: number | null }> = [
    { min: 1, max: 7, next: 8 },
    { min: 8, max: 20, next: 21 },
    { min: 21, max: 45, next: 46 },
    { min: 46, max: 79, next: 80 },
    { min: 80, max: 149, next: 150 },
    { min: 150, max: 300, next: 301 },
    { min: 301, max: 365, next: null },
  ];
  const band = bands.find((b) => days <= b.max) ?? bands[bands.length - 1];
  const span = band.max - band.min + 1;
  const within = Math.min(span, Math.max(0, days - band.min + 1));
  return {
    percent: Math.round((within / span) * 100),
    nextThreshold: band.next,
  };
}

/** Load sorted unique YYYY-MM-DD completed Brahmacharya dates from localStorage. */
export function loadBrahmacharyaDates(): string[] {
  try {
    const raw = localStorage.getItem(BRAHMACHARYA_DATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique = new Set(
      parsed.filter(
        (d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
      )
    );
    return Array.from(unique).sort();
  } catch {
    return [];
  }
}

/** Persist sorted unique completed Brahmacharya dates to localStorage. */
export function saveBrahmacharyaDates(dates: string[]): string[] {
  const unique = Array.from(
    new Set(
      dates.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
    )
  ).sort();
  try {
    localStorage.setItem(BRAHMACHARYA_DATES_STORAGE_KEY, JSON.stringify(unique));
    window.dispatchEvent(new Event(BHAKTI_BRAHMACHARYA_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
  return unique;
}

/** Toggle completion of a specific local YYYY-MM-DD date (rejects future dates). */
export function toggleBrahmacharyaDate(
  dateStr: string,
  referenceDate: Date = new Date()
): string[] {
  const todayStr = getLocalDateString(referenceDate);
  if (dateStr > todayStr) return loadBrahmacharyaDates();

  const current = new Set(loadBrahmacharyaDates());
  if (current.has(dateStr)) {
    current.delete(dateStr);
  } else {
    current.add(dateStr);
  }
  return saveBrahmacharyaDates(Array.from(current));
}

/**
 * Compute consecutive "days strong" ending today (or yesterday if today isn't logged yet).
 * When neither today nor yesterday is completed, returns 0 cleanly without guilt.
 */
export function computeBrahmacharyaStreak(
  dates: string[],
  referenceDate: Date = new Date()
): number {
  const todayStr = getLocalDateString(referenceDate);
  const yesterdayStr = getRelativeLocalDateString(-1, referenceDate);
  const completed = new Set(dates.filter((d) => d <= todayStr));

  let cursorOffset: number | null = null;
  if (completed.has(todayStr)) {
    cursorOffset = 0;
  } else if (completed.has(yesterdayStr)) {
    cursorOffset = -1;
  } else {
    return 0;
  }

  let streak = 0;
  while (true) {
    const checkDate = getRelativeLocalDateString(cursorOffset, referenceDate);
    if (!completed.has(checkDate)) break;
    streak += 1;
    cursorOffset -= 1;
  }
  return streak;
}

function nextLocalDateString(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  return getLocalDateString(new Date(year, month - 1, day + 1));
}

/**
 * Compute the all-time longest consecutive run of completed Brahmacharya days
 * up to referenceDate (inclusive).
 */
export function computeBrahmacharyaBestStreak(
  dates: string[],
  referenceDate: Date = new Date()
): number {
  const todayStr = getLocalDateString(referenceDate);
  const validSorted = Array.from(new Set(dates.filter((d) => d <= todayStr))).sort();
  if (validSorted.length === 0) return 0;

  let best = 1;
  let current = 1;
  for (let i = 1; i < validSorted.length; i++) {
    if (validSorted[i] === nextLocalDateString(validSorted[i - 1])) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }
  return best;
}

/**
 * Compute completed Brahmacharya days strictly for This Week (respecting weekStart)
 * and All Time up to referenceDate.
 */
export function computeBrahmacharyaPeriodTotals(
  dates: string[],
  weekStart: WeekStartDay = 'monday',
  referenceDate: Date = new Date()
): { thisWeek: number; allTime: number } {
  const todayStr = getLocalDateString(referenceDate);
  const dow = referenceDate.getDay();
  const offset = weekStart === 'monday' ? (dow === 0 ? -6 : 1 - dow) : -dow;
  const weekStartStr = getLocalDateString(
    new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() + offset
    )
  );

  let thisWeek = 0;
  let allTime = 0;

  for (const d of new Set(dates)) {
    if (d > todayStr) continue;
    allTime += 1;
    if (d >= weekStartStr && d <= todayStr) {
      thisWeek += 1;
    }
  }

  return { thisWeek, allTime };
}

export interface BrahmacharyaMonthCompletion {
  monthIndex: number;
  shortLabel: string;
  fullLabel: string;
  count: number;
  isFutureMonth: boolean;
}

const SHORT_MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/**
 * Compute completed Brahmacharya days for each month (Jan–Dec) of `year`,
 * counting only dates up to referenceDate.
 */
export function computeBrahmacharyaMonthlyCompletions(
  dates: string[],
  year: number,
  referenceDate: Date = new Date()
): BrahmacharyaMonthCompletion[] {
  const todayStr = getLocalDateString(referenceDate);
  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth();
  const counts = new Array<number>(12).fill(0);

  for (const d of new Set(dates)) {
    if (d > todayStr) continue;
    const [yStr, mStr] = d.split('-');
    if (Number(yStr) === year) {
      const mIdx = Number(mStr) - 1;
      if (mIdx >= 0 && mIdx < 12) {
        counts[mIdx] += 1;
      }
    }
  }

  return SHORT_MONTH_LABELS.map((shortLabel, monthIndex) => {
    const fullLabel = new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    const isFutureMonth =
      year > currentYear || (year === currentYear && monthIndex > currentMonth);
    return {
      monthIndex,
      shortLabel,
      fullLabel,
      count: counts[monthIndex],
      isFutureMonth,
    };
  });
}

export type BrahmacharyaProgressRange = 'week' | 'month' | 'year';

export interface BrahmacharyaProgressBarItem {
  key: string;
  label: string;
  value: number;
}

export interface BrahmacharyaProgressData {
  bars: BrahmacharyaProgressBarItem[];
  maxValue: number;
  totalCompleted: number;
}

export function computeBrahmacharyaProgressBars(
  dates: string[],
  range: BrahmacharyaProgressRange,
  anchorDate: Date,
  _weekStart: WeekStartDay,
  referenceDate: Date = new Date()
): BrahmacharyaProgressData {
  const todayStr = getLocalDateString(referenceDate);
  const completed = new Set(dates.filter((d) => d <= todayStr));
  const bars: BrahmacharyaProgressBarItem[] = [];
  let totalCompleted = 0;

  if (range === 'week') {
    // Week 1–Week 4 buckets for the selected month; days 22..end-of-month fold into Week 4
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const buckets = [0, 0, 0, 0];

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = getLocalDateString(new Date(year, month, day));
      if (!completed.has(dateStr)) continue;
      const bucketIdx = day <= 7 ? 0 : day <= 14 ? 1 : day <= 21 ? 2 : 3;
      buckets[bucketIdx] += 1;
      totalCompleted += 1;
    }

    const labels = [
      'Week 1',
      'Week 2',
      'Week 3',
      daysInMonth > 28 ? 'Week 4+' : 'Week 4',
    ];
    let maxValue = 0;
    for (let i = 0; i < 4; i++) {
      if (buckets[i] > maxValue) maxValue = buckets[i];
      bars.push({
        key: `${year}-${String(month + 1).padStart(2, '0')}-w${i + 1}`,
        label: labels[i],
        value: buckets[i],
      });
    }
    return { bars, maxValue, totalCompleted };
  }

  if (range === 'month') {
    // Compare all 12 months of the selected year together
    const year = anchorDate.getFullYear();
    const monthly = computeBrahmacharyaMonthlyCompletions(dates, year, referenceDate);
    let maxValue = 0;
    for (const m of monthly) {
      totalCompleted += m.count;
      if (m.count > maxValue) maxValue = m.count;
      bars.push({
        key: `${year}-${String(m.monthIndex + 1).padStart(2, '0')}`,
        label: m.shortLabel,
        value: m.count,
      });
    }
    return { bars, maxValue, totalCompleted };
  }

  // Year view: compare multiple years together (at least 5 years up to current year)
  const currentYear = referenceDate.getFullYear();
  let minYear = currentYear - 4;
  const yearCounts = new Map<number, number>();
  for (const d of completed) {
    const y = Number(d.slice(0, 4));
    if (Number.isFinite(y)) {
      if (y < minYear) minYear = y;
      yearCounts.set(y, (yearCounts.get(y) ?? 0) + 1);
    }
  }

  let maxValue = 0;
  for (let y = minYear; y <= currentYear; y++) {
    const count = yearCounts.get(y) ?? 0;
    totalCompleted += count;
    if (count > maxValue) maxValue = count;
    bars.push({
      key: String(y),
      label: String(y),
      value: count,
    });
  }
  return { bars, maxValue, totalCompleted };
}

export interface BrahmacharyaMilestoneItem {
  days: number;
  emoji: string;
  title: string;
  supportingLine: string;
  status: 'reached' | 'next' | 'ahead';
  remainingDays: number;
}

export const BRAHMACHARYA_MILESTONES: ReadonlyArray<{
  days: number;
  emoji: string;
  title: string;
  supportingLine: string;
}> = [
  {
    days: 1,
    emoji: '🌱',
    title: 'Prarambh',
    supportingLine: 'The first quiet step is taken.',
  },
  {
    days: 7,
    emoji: '🙏',
    title: 'Sankalpi',
    supportingLine: 'Your resolve is taking root.',
  },
  {
    days: 15,
    emoji: '🌿',
    title: 'Nishthavan',
    supportingLine: 'Steadiness grows with each day.',
  },
  {
    days: 30,
    emoji: '🪷',
    title: 'Sanyami',
    supportingLine: 'Calm self-mastery in daily rhythm.',
  },
  {
    days: 60,
    emoji: '🕉️',
    title: 'Sadhak',
    supportingLine: 'Devotion and discipline move together.',
  },
  {
    days: 100,
    emoji: '✨',
    title: 'Dridh Sankalpi',
    supportingLine: 'A hundred days of firm intention.',
  },
  {
    days: 200,
    emoji: '🪷',
    title: 'Sthir Chitta',
    supportingLine: 'The mind settles into stillness.',
  },
  {
    days: 365,
    emoji: '🌸',
    title: 'Niyam Nishth',
    supportingLine: 'A full year of faithful practice.',
  },
  {
    days: 500,
    emoji: '🙏',
    title: 'Atma Sanyami',
    supportingLine: 'Deep inner poise guides your days.',
  },
  {
    days: 1000,
    emoji: '🌺',
    title: 'Akhand Sadhak',
    supportingLine: 'Unbroken light on the path of sanyam.',
  },
];

export interface MilestoneProgress {
  currentTierName: string;
  currentTierDays: number;
  prevTierDays: number;
  nextTierName: string;
  nextTierDays: number;
  daysRemaining: number;
  fraction: number; // 0.0 to 1.0
  textLeft: string; // e.g. "8 days to Nishthavan"
  textRight: string; // e.g. "7 / 15 days"
}

/**
 * Compute dynamic progress toward the next tier in "The Path of Sanyam":
 * [1, 7, 15, 30, 60, 100, 200, 365, 500, 1000]
 * Uses between-tier fraction: (streak - prevTierDays) / (nextTierDays - prevTierDays),
 * clamped to [0, 1].
 */
export function computeBrahmacharyaMilestoneProgress(
  days: number
): MilestoneProgress {
  const safeDays = Math.max(0, Math.floor(days));
  const tiers = BRAHMACHARYA_MILESTONES;

  if (safeDays <= 0) {
    const first = tiers[0];
    return {
      currentTierName: 'Fresh start',
      currentTierDays: 0,
      prevTierDays: 0,
      nextTierName: first.title,
      nextTierDays: first.days,
      daysRemaining: first.days,
      fraction: 0,
      textLeft: `1 day to ${first.title}`,
      textRight: `0 / ${first.days} days`,
    };
  }

  let currentIdx = 0;
  for (let i = 0; i < tiers.length; i++) {
    if (safeDays >= tiers[i].days) {
      currentIdx = i;
    } else {
      break;
    }
  }

  const currentTier = tiers[currentIdx];
  const nextTier = tiers[currentIdx + 1];

  if (!nextTier) {
    return {
      currentTierName: currentTier.title,
      currentTierDays: currentTier.days,
      prevTierDays: currentTier.days,
      nextTierName: currentTier.title,
      nextTierDays: currentTier.days,
      daysRemaining: 0,
      fraction: 1,
      textLeft: `${currentTier.title} attained`,
      textRight: `${safeDays.toLocaleString('en-IN')} days`,
    };
  }

  const prevTierDays = currentTier.days;
  const nextTierDays = nextTier.days;
  const daysRemaining = Math.max(nextTierDays - safeDays, 0);
  const span = Math.max(1, nextTierDays - prevTierDays);
  const fraction = Math.max(0, Math.min(1, (safeDays - prevTierDays) / span));
  const remWord = daysRemaining === 1 ? 'day' : 'days';

  return {
    currentTierName: currentTier.title,
    currentTierDays: currentTier.days,
    prevTierDays,
    nextTierName: nextTier.title,
    nextTierDays,
    daysRemaining,
    fraction,
    textLeft: `${daysRemaining.toLocaleString('en-IN')} ${remWord} to ${nextTier.title}`,
    textRight: `${safeDays.toLocaleString('en-IN')} / ${nextTierDays.toLocaleString('en-IN')} days`,
  };
}

/**
 * Evaluate The Path of Sanyam milestones against the user's best achieved streak
 * so reached thresholds remain calmly honored.
 */
export function computeBrahmacharyaMilestones(
  bestStreak: number
): BrahmacharyaMilestoneItem[] {
  let foundNext = false;

  return BRAHMACHARYA_MILESTONES.map((item) => {
    if (bestStreak >= item.days) {
      return {
        ...item,
        status: 'reached',
        remainingDays: 0,
      };
    }
    if (!foundNext) {
      foundNext = true;
      return {
        ...item,
        status: 'next',
        remainingDays: item.days - bestStreak,
      };
    }
    return {
      ...item,
      status: 'ahead',
      remainingDays: item.days - bestStreak,
    };
  });
}
