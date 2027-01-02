import { formatDuration, getLocalDateString } from './sadhana';
import { WeekStartDay } from './settings';

export const WAKE_UP_ENTRIES_STORAGE_KEY = 'bhakti_wakeup_entries';
export const WAKE_UP_SESSION_STORAGE_KEY = 'bhakti_wakeup_session';
export const WAKE_UP_WINDOW_STORAGE_KEY = 'bhakti_wakeup_window';
export const BHAKTI_WAKEUP_UPDATED_EVENT = 'bhakti-wakeup-updated';

export const STALE_REST_SESSION_MS = 18 * 60 * 60 * 1000; // 18 hours
export const EXTREME_MIN_REST_MINUTES = 60; // < 1h
export const EXTREME_MAX_REST_MINUTES = 16 * 60; // > 16h
export const NIGHT_VIGIL_CUTOFF_MINUTES = 4 * 60; // 04:00 AM

export interface WakeUpEntry {
  /** Optional sync-readiness identifier (non-breaking). */
  id?: string;
  /** Local calendar date the user woke up (YYYY-MM-DD), or vigil night for post-midnight Night Vigil. */
  date: string;
  /** Wake-up time in 24h HH:MM format. */
  wakeTime: string;
  /** Optional bedtime in 24h HH:MM format (assumed previous evening if >= wakeTime). */
  bedTime?: string;
  /** True for intentional night vigil (e.g. Ekadashi/jagran); rendered separately and never counted as missed rest. */
  isNightVigil?: boolean;
  /** Local timezone offset in minutes (from Date.getTimezoneOffset()) when logged, used only for neutral trip hints. */
  tzOffsetMinutes?: number;
  updatedAt: string;
  /** Optional sync-readiness soft-delete marker (non-breaking). */
  deletedAt?: string;
}

export interface WakeUpRestSession {
  startedAtMs: number;
  startDate: string;
  startTimeHHMM: string;
}

export interface WakeUpWindow {
  startHHMM: string;
  endHHMM: string;
}

export const DEFAULT_WAKE_UP_WINDOW: WakeUpWindow = {
  startHHMM: '04:30',
  endHHMM: '05:30',
};

function isValidYMD(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

export function isValidHHMM(val: unknown): val is string {
  if (typeof val !== 'string' || !/^\d{2}:\d{2}$/.test(val)) return false;
  const [h, m] = val.split(':').map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

/** Convert "HH:MM" to minutes since midnight [0..1439]. */
export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return Math.max(0, Math.min(1439, (h || 0) * 60 + (m || 0)));
}

/** Convert minutes since midnight (wraps cleanly modulo 1440) into "HH:MM". */
export function minutesToHHMM(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Get current local time as "HH:MM". */
export function getLocalHHMM(now: Date = new Date()): string {
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

/** Format "HH:MM" in calm 12-hour form like "4:45 AM" or "10:40 PM". */
export function formatTime12h(hhmm: string): string {
  if (!isValidHHMM(hhmm)) return hhmm;
  const [h24, m] = hhmm.split(':').map(Number);
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Shift a YYYY-MM-DD local date string by `deltaDays` (negative for past days).
 */
export function shiftDateByDays(dateStr: string, deltaDays: number): string {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (mo || 1) - 1, (d || 1) + deltaDays);
  return getLocalDateString(dt);
}

/**
 * Explicit Night Vigil date rule: a post-midnight vigil completion (00:00–03:59)
 * belongs to the calendar night the vigil began (`clockDateStr - 1 day`),
 * so it never lands on the wrong calendar slot.
 */
export function resolveNightVigilDate(
  clockDateStr: string,
  wakeTimeHHMM: string
): string {
  if (!isValidHHMM(wakeTimeHHMM)) return clockDateStr;
  return hhmmToMinutes(wakeTimeHHMM) < NIGHT_VIGIL_CUTOFF_MINUTES
    ? shiftDateByDays(clockDateStr, -1)
    : clockDateStr;
}

/**
 * Shift a (YYYY-MM-DD, HH:MM) timestamp earlier by `minusMinutes`, crossing
 * backward across midnight cleanly if needed.
 */
export function shiftDateAndTimeEarlier(
  dateStr: string,
  hhmm: string,
  minusMinutes: number
): { date: string; timeHHMM: string } {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [h, mi] = hhmm.split(':').map(Number);
  const dt = new Date(y, (mo || 1) - 1, d || 1, h || 0, (mi || 0) - minusMinutes);
  return {
    date: getLocalDateString(dt),
    timeHHMM: getLocalHHMM(dt),
  };
}

/** Suggest a gentle default bedtime (~7 hours prior to wakeTime). */
export function getSuggestedBedTimeHHMM(wakeTimeHHMM: string): string {
  return minutesToHHMM(hhmmToMinutes(wakeTimeHHMM) - 7 * 60);
}

/**
 * Compute rest duration in minutes between optional bedTime and wakeTime.
 * If bedTime >= wakeTime (e.g. 22:40 -> 04:45), wraps across midnight cleanly.
 */
export function computeRestMinutes(
  wakeTimeHHMM: string,
  bedTimeHHMM?: string
): number | null {
  if (!bedTimeHHMM || !isValidHHMM(bedTimeHHMM) || !isValidHHMM(wakeTimeHHMM)) {
    return null;
  }
  const wakeMin = hhmmToMinutes(wakeTimeHHMM);
  const bedMin = hhmmToMinutes(bedTimeHHMM);
  return wakeMin > bedMin ? wakeMin - bedMin : wakeMin + (1440 - bedMin);
}

/** Check if rest duration is outside calm typical bounds (< 1h or > 16h). */
export function isExtremeRestDuration(minutes: number | null): boolean {
  if (minutes === null) return false;
  return minutes < EXTREME_MIN_REST_MINUTES || minutes > EXTREME_MAX_REST_MINUTES;
}

/** Load wake-up entries sorted descending by wake-up date (most recent first). */
export function loadWakeUpEntries(): WakeUpEntry[] {
  try {
    const raw = localStorage.getItem(WAKE_UP_ENTRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const byDate = new Map<string, WakeUpEntry>();
    for (const item of parsed) {
      if (
        !item ||
        typeof item !== 'object' ||
        !isValidYMD(item.date) ||
        !isValidHHMM(item.wakeTime)
      ) {
        continue;
      }
      const normalized: WakeUpEntry = {
        date: item.date,
        wakeTime: item.wakeTime,
        ...(isValidHHMM(item.bedTime) ? { bedTime: item.bedTime } : {}),
        ...(item.isNightVigil ? { isNightVigil: true } : {}),
        ...(typeof item.tzOffsetMinutes === 'number' &&
        Number.isFinite(item.tzOffsetMinutes)
          ? { tzOffsetMinutes: item.tzOffsetMinutes }
          : {}),
        updatedAt:
          typeof item.updatedAt === 'string'
            ? item.updatedAt
            : new Date().toISOString(),
      };
      byDate.set(item.date, normalized);
    }
    return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
  } catch {
    return [];
  }
}

export function saveWakeUpEntries(entries: WakeUpEntry[]): WakeUpEntry[] {
  const byDate = new Map<string, WakeUpEntry>();
  for (const item of entries) {
    if (!isValidYMD(item.date) || !isValidHHMM(item.wakeTime)) continue;
    byDate.set(item.date, {
      date: item.date,
      wakeTime: item.wakeTime,
      ...(isValidHHMM(item.bedTime) ? { bedTime: item.bedTime } : {}),
      ...(item.isNightVigil ? { isNightVigil: true } : {}),
      ...(typeof item.tzOffsetMinutes === 'number' &&
      Number.isFinite(item.tzOffsetMinutes)
        ? { tzOffsetMinutes: item.tzOffsetMinutes }
        : {}),
      updatedAt: item.updatedAt || new Date().toISOString(),
    });
  }
  const sorted = Array.from(byDate.values()).sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  try {
    localStorage.setItem(WAKE_UP_ENTRIES_STORAGE_KEY, JSON.stringify(sorted));
    window.dispatchEvent(new Event(BHAKTI_WAKEUP_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
  return sorted;
}

export function upsertWakeUpEntry(
  entry: Omit<WakeUpEntry, 'updatedAt'>,
  referenceDate: Date = new Date()
): WakeUpEntry[] {
  const todayStr = getLocalDateString(referenceDate);
  if (entry.date > todayStr) return loadWakeUpEntries();
  const current = loadWakeUpEntries();
  return saveWakeUpEntries([
    ...current.filter((e) => e.date !== entry.date),
    {
      ...entry,
      tzOffsetMinutes:
        entry.tzOffsetMinutes ?? referenceDate.getTimezoneOffset(),
      updatedAt: new Date().toISOString(),
    },
  ]);
}

export function deleteWakeUpEntry(dateStr: string): WakeUpEntry[] {
  const current = loadWakeUpEntries();
  return saveWakeUpEntries(current.filter((e) => e.date !== dateStr));
}

export function loadWakeUpSession(): WakeUpRestSession | null {
  try {
    const raw = localStorage.getItem(WAKE_UP_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WakeUpRestSession>;
    if (
      typeof parsed.startedAtMs !== 'number' ||
      !Number.isFinite(parsed.startedAtMs) ||
      !isValidYMD(parsed.startDate) ||
      !isValidHHMM(parsed.startTimeHHMM)
    ) {
      return null;
    }
    return {
      startedAtMs: parsed.startedAtMs,
      startDate: parsed.startDate,
      startTimeHHMM: parsed.startTimeHHMM,
    };
  } catch {
    return null;
  }
}

export function saveWakeUpSession(session: WakeUpRestSession): WakeUpRestSession {
  try {
    localStorage.setItem(WAKE_UP_SESSION_STORAGE_KEY, JSON.stringify(session));
    window.dispatchEvent(new Event(BHAKTI_WAKEUP_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
  return session;
}

export function startRestSession(now: Date = new Date()): WakeUpRestSession {
  return saveWakeUpSession({
    startedAtMs: now.getTime(),
    startDate: getLocalDateString(now),
    startTimeHHMM: getLocalHHMM(now),
  });
}

export function clearWakeUpSession(): void {
  try {
    localStorage.removeItem(WAKE_UP_SESSION_STORAGE_KEY);
    window.dispatchEvent(new Event(BHAKTI_WAKEUP_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function isWakeUpSessionStale(
  session: WakeUpRestSession | null,
  nowMs: number = Date.now()
): boolean {
  if (!session) return false;
  return nowMs - session.startedAtMs > STALE_REST_SESSION_MS;
}

export function loadWakeUpWindow(): WakeUpWindow {
  try {
    const raw = localStorage.getItem(WAKE_UP_WINDOW_STORAGE_KEY);
    if (!raw) return DEFAULT_WAKE_UP_WINDOW;
    const parsed = JSON.parse(raw) as Partial<WakeUpWindow>;
    if (!isValidHHMM(parsed.startHHMM) || !isValidHHMM(parsed.endHHMM)) {
      return DEFAULT_WAKE_UP_WINDOW;
    }
    if (hhmmToMinutes(parsed.endHHMM) <= hhmmToMinutes(parsed.startHHMM)) {
      return DEFAULT_WAKE_UP_WINDOW;
    }
    return { startHHMM: parsed.startHHMM, endHHMM: parsed.endHHMM };
  } catch {
    return DEFAULT_WAKE_UP_WINDOW;
  }
}

export function saveWakeUpWindow(next: WakeUpWindow): WakeUpWindow {
  const startMin = hhmmToMinutes(next.startHHMM);
  const endMin = hhmmToMinutes(next.endHHMM);
  const valid =
    isValidHHMM(next.startHHMM) && isValidHHMM(next.endHHMM) && endMin > startMin
      ? next
      : DEFAULT_WAKE_UP_WINDOW;
  try {
    localStorage.setItem(WAKE_UP_WINDOW_STORAGE_KEY, JSON.stringify(valid));
    window.dispatchEvent(new Event(BHAKTI_WAKEUP_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
  return valid;
}

export interface WeeklyWakeDayPoint {
  date: string;
  label: string;
  isToday: boolean;
  entry: WakeUpEntry | null;
  wakeMinutes: number | null;
}

const WEEKDAY_LABELS_SUN_FIRST = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function getWeeklyWakeBandData(
  entries: WakeUpEntry[],
  weekStart: WeekStartDay,
  referenceDate: Date = new Date()
): WeeklyWakeDayPoint[] {
  const todayStr = getLocalDateString(referenceDate);
  const entryMap = new Map(entries.map((e) => [e.date, e]));
  const dow = referenceDate.getDay();
  const offsetToStart = weekStart === 'monday' ? (dow === 0 ? -6 : 1 - dow) : -dow;
  const start = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + offsetToStart
  );

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const dateStr = getLocalDateString(d);
    const entry = entryMap.get(dateStr) ?? null;
    return {
      date: dateStr,
      label: WEEKDAY_LABELS_SUN_FIRST[d.getDay()],
      isToday: dateStr === todayStr,
      entry,
      wakeMinutes: entry ? hhmmToMinutes(entry.wakeTime) : null,
    };
  });
}

/**
 * Neutral weekly observation when 2+ non-vigil wake-ups exist in the current week.
 */
export function computeWeeklyWakeReflection(
  entries: WakeUpEntry[],
  weekStart: WeekStartDay,
  referenceDate: Date = new Date()
): { spreadMinutes: number; count: number } | null {
  const weekDays = getWeeklyWakeBandData(entries, weekStart, referenceDate);
  const wakeMins = weekDays
    .filter((d) => d.entry && !d.entry.isNightVigil)
    .map((d) => d.wakeMinutes)
    .filter((m): m is number => m !== null);

  if (wakeMins.length < 2) return null;
  const min = Math.min(...wakeMins);
  const max = Math.max(...wakeMins);
  return {
    spreadMinutes: max - min,
    count: wakeMins.length,
  };
}

/** Format last night summary neutrally using shared formatDuration. */
export function formatLastNightSummary(entry: WakeUpEntry): string {
  const wakeLabel = formatTime12h(entry.wakeTime);
  const restMins = computeRestMinutes(entry.wakeTime, entry.bedTime);
  if (entry.isNightVigil) {
    return restMins !== null
      ? `Night vigil · woke at ${wakeLabel} · about ${formatDuration(restMins)} of rest`
      : `Night vigil · morning anchor at ${wakeLabel}`;
  }
  return restMins !== null
    ? `Woke at ${wakeLabel} · about ${formatDuration(restMins)} of rest`
    : `Woke at ${wakeLabel}`;
}

/**
 * Detect if an entry's local UTC offset shifted compared to the immediately prior
 * logged entry (within 3 days), e.g., due to travel across time zones or DST change.
 */
export function detectEntryClockShift(
  entry: WakeUpEntry | null,
  entriesDesc: WakeUpEntry[]
): boolean {
  if (!entry || typeof entry.tzOffsetMinutes !== 'number') return false;
  const prev = entriesDesc.find((e) => e.date < entry.date);
  if (!prev || typeof prev.tzOffsetMinutes !== 'number') return false;
  const [y1, m1, d1] = prev.date.split('-').map(Number);
  const [y2, m2, d2] = entry.date.split('-').map(Number);
  const dayDiff = Math.round(
    (new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime()) /
      86_400_000
  );
  return dayDiff >= 1 && dayDiff <= 3 && prev.tzOffsetMinutes !== entry.tzOffsetMinutes;
}

/**
 * Return the user's typical (median of up to 7 recent non-vigil) wake time as "HH:MM",
 * preferring past mornings when `excludeDate` is given. Returns null when no non-vigil entries exist.
 */
export function getTypicalWakeTimeHHMM(
  entries: WakeUpEntry[],
  excludeDate?: string
): string | null {
  const nonVigil = entries.filter((e) => !e.isNightVigil);
  if (nonVigil.length === 0) return null;
  const others = excludeDate
    ? nonVigil.filter((e) => e.date !== excludeDate)
    : nonVigil;
  const pool = (others.length > 0 ? others : nonVigil).slice(0, 7);
  const mins = pool.map((e) => hhmmToMinutes(e.wakeTime)).sort((a, b) => a - b);
  const mid = Math.floor(mins.length / 2);
  const median =
    mins.length % 2 === 1
      ? mins[mid]
      : Math.round((mins[mid - 1] + mins[mid]) / 2);
  return minutesToHHMM(median);
}

export type WakeUpChartRange = 'week' | 'month' | '3months';

export interface WakeUpChartPoint {
  date: string;
  shortLabel: string;
  axisLabel: string;
  showAxisLabel: boolean;
  isMonthStart: boolean;
  isToday: boolean;
  entry: WakeUpEntry | null;
  /** Non-vigil wake-up minute-of-day plotted on Y axis; null for missing or Night Vigil days. */
  wakeMinutes: number | null;
  isNightVigil: boolean;
  /** True only when both this day and the immediately preceding calendar day are non-vigil logged days. */
  isConsecutivePrev: boolean;
  tzShifted: boolean;
}

export interface WakeUpChartModel {
  points: WakeUpChartPoint[];
  title: string;
  canGoNext: boolean;
  axisMin: number;
  axisMax: number;
  yTicks: Array<{ minute: number; label: string }>;
  loggedCountInRange: number;
}

export function formatHourAxisLabel(minute: number): string {
  const wrapped = ((Math.round(minute) % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return m === 0 ? `${h12} ${period}` : `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function getAnchorWeekStart(date: Date, weekStart: WeekStartDay): Date {
  const dow = date.getDay();
  const offset = weekStart === 'monday' ? (dow === 0 ? -6 : 1 - dow) : -dow;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
}

export function canGoNextWakeUpChart(
  range: WakeUpChartRange,
  anchorDate: Date,
  weekStart: WeekStartDay,
  referenceDate: Date = new Date()
): boolean {
  if (range === 'week') {
    return (
      getLocalDateString(getAnchorWeekStart(anchorDate, weekStart)) <
      getLocalDateString(getAnchorWeekStart(referenceDate, weekStart))
    );
  }
  return (
    anchorDate.getFullYear() < referenceDate.getFullYear() ||
    (anchorDate.getFullYear() === referenceDate.getFullYear() &&
      anchorDate.getMonth() < referenceDate.getMonth())
  );
}

export function stepWakeUpChartAnchor(
  range: WakeUpChartRange,
  anchorDate: Date,
  direction: -1 | 1,
  weekStart: WeekStartDay,
  referenceDate: Date = new Date()
): Date {
  if (direction === 1 && !canGoNextWakeUpChart(range, anchorDate, weekStart, referenceDate)) {
    return anchorDate;
  }
  if (range === 'week') {
    const next = new Date(
      anchorDate.getFullYear(),
      anchorDate.getMonth(),
      anchorDate.getDate() + direction * 7
    );
    return getLocalDateString(getAnchorWeekStart(next, weekStart)) >=
      getLocalDateString(getAnchorWeekStart(referenceDate, weekStart))
      ? referenceDate
      : next;
  }
  const monthDelta = range === '3months' ? direction * 3 : direction;
  const next = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth() + monthDelta,
    1
  );
  if (
    next.getFullYear() > referenceDate.getFullYear() ||
    (next.getFullYear() === referenceDate.getFullYear() &&
      next.getMonth() >= referenceDate.getMonth())
  ) {
    return referenceDate;
  }
  return next;
}

export function formatWakeUpChartTitle(
  range: WakeUpChartRange,
  anchorDate: Date,
  weekStart: WeekStartDay
): string {
  if (range === 'week') {
    const start = getAnchorWeekStart(anchorDate, weekStart);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    const sDay = start.getDate();
    const eDay = end.getDate();
    const sMonth = start.toLocaleDateString('en-US', { month: 'short' });
    const eMonth = end.toLocaleDateString('en-US', { month: 'short' });
    if (start.getFullYear() !== end.getFullYear()) {
      return `${sDay} ${sMonth} ${start.getFullYear()} – ${eDay} ${eMonth} ${end.getFullYear()}`;
    }
    return start.getMonth() === end.getMonth()
      ? `${sDay} – ${eDay} ${sMonth}`
      : `${sDay} ${sMonth} – ${eDay} ${eMonth}`;
  }
  if (range === 'month') {
    return anchorDate.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }
  const startMonth = new Date(anchorDate.getFullYear(), anchorDate.getMonth() - 2, 1);
  const startLabel = startMonth.toLocaleDateString('en-US', { month: 'short' });
  const endLabel = anchorDate.toLocaleDateString('en-US', { month: 'short' });
  return startMonth.getFullYear() === anchorDate.getFullYear()
    ? `${startLabel} – ${endLabel} ${anchorDate.getFullYear()}`
    : `${startLabel} ${startMonth.getFullYear()} – ${endLabel} ${anchorDate.getFullYear()}`;
}

export function getWakeUpChartData(
  entries: WakeUpEntry[],
  range: WakeUpChartRange,
  weekStart: WeekStartDay,
  wakeWindow: WakeUpWindow,
  anchorDate: Date = new Date(),
  referenceDate: Date = new Date()
): WakeUpChartModel {
  const todayStr = getLocalDateString(referenceDate);
  const entryMap = new Map(entries.map((e) => [e.date, e]));

  let rangeStart: Date;
  let rangeEnd: Date;

  if (range === 'week') {
    rangeStart = getAnchorWeekStart(anchorDate, weekStart);
    rangeEnd = new Date(
      rangeStart.getFullYear(),
      rangeStart.getMonth(),
      rangeStart.getDate() + 6
    );
  } else if (range === 'month') {
    rangeStart = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1);
    rangeEnd = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + 1, 0);
  } else {
    rangeStart = new Date(anchorDate.getFullYear(), anchorDate.getMonth() - 2, 1);
    rangeEnd = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + 1, 0);
  }

  const dates: Date[] = [];
  for (
    let d = new Date(rangeStart);
    d <= rangeEnd;
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
  ) {
    dates.push(d);
  }

  const points: WakeUpChartPoint[] = dates.map((d, idx) => {
    const dateStr = getLocalDateString(d);
    const entry = entryMap.get(dateStr) ?? null;
    const isNightVigil = Boolean(entry?.isNightVigil);
    const wakeMinutes =
      entry && !isNightVigil ? hhmmToMinutes(entry.wakeTime) : null;

    const prevDate = idx > 0 ? getLocalDateString(dates[idx - 1]) : null;
    const prevEntry = prevDate ? entryMap.get(prevDate) ?? null : null;
    const isConsecutivePrev = Boolean(
      entry && !isNightVigil && prevEntry && !prevEntry.isNightVigil
    );

    const dom = d.getDate();
    const isMonthStart = dom === 1;
    let axisLabel = '';
    let showAxisLabel = false;

    if (range === 'week') {
      axisLabel = WEEKDAY_LABELS_SUN_FIRST[d.getDay()];
      showAxisLabel = true;
    } else if (range === 'month') {
      axisLabel = String(dom);
      showAxisLabel = true;
    } else {
      if (isMonthStart) {
        axisLabel = d.toLocaleDateString('en-US', { month: 'short' });
        showAxisLabel = true;
      } else if (dom === 10 || dom === 20) {
        axisLabel = String(dom);
        showAxisLabel = true;
      }
    }

    return {
      date: dateStr,
      shortLabel:
        range === 'week'
          ? WEEKDAY_LABELS_SUN_FIRST[d.getDay()]
          : String(dom),
      axisLabel,
      showAxisLabel,
      isMonthStart,
      isToday: dateStr === todayStr,
      entry,
      wakeMinutes,
      isNightVigil,
      isConsecutivePrev,
      tzShifted: detectEntryClockShift(entry, entries),
    };
  });

  const winStartMin = hhmmToMinutes(wakeWindow.startHHMM);
  const winEndMin = hhmmToMinutes(wakeWindow.endHHMM);
  const nonVigilMins = points
    .map((p) => p.wakeMinutes)
    .filter((m): m is number => m !== null);

  const rawMin = Math.max(
    0,
    Math.min(winStartMin - 30, ...(nonVigilMins.length ? nonVigilMins.map((m) => m - 25) : [winStartMin - 30]))
  );
  const rawMax = Math.min(
    1439,
    Math.max(winEndMin + 30, ...(nonVigilMins.length ? nonVigilMins.map((m) => m + 25) : [winEndMin + 30]))
  );

  let axisMin = Math.floor(rawMin / 60) * 60;
  let axisMax = Math.ceil(rawMax / 60) * 60;
  if (axisMax - axisMin < 120) {
    axisMin = Math.max(0, axisMin - 30);
    axisMax = Math.min(1440, axisMax + 30);
  }

  const span = axisMax - axisMin;
  const tickStep = span <= 300 ? 60 : span <= 660 ? 120 : 180;
  const yTicks: Array<{ minute: number; label: string }> = [];
  for (let m = axisMin; m <= axisMax; m += tickStep) {
    if (m < 1440) {
      yTicks.push({ minute: m, label: formatHourAxisLabel(m) });
    }
  }

  return {
    points,
    title: formatWakeUpChartTitle(range, anchorDate, weekStart),
    canGoNext: canGoNextWakeUpChart(range, anchorDate, weekStart, referenceDate),
    axisMin,
    axisMax,
    yTicks,
    loggedCountInRange: points.filter((p) => p.entry !== null).length,
  };
}
