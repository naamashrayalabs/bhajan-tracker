import { formatDuration, getLocalDateString } from './sadhana';
import { WeekStartDay } from './settings';

export const WAKE_UP_ENTRIES_STORAGE_KEY = 'bhakti_wakeup_entries';
export const WAKE_UP_SESSION_STORAGE_KEY = 'bhakti_wakeup_session';
export const WAKE_UP_WINDOW_STORAGE_KEY = 'bhakti_wakeup_window';
export const BHAKTI_WAKEUP_UPDATED_EVENT = 'bhakti-wakeup-updated';

export const STALE_REST_SESSION_MS = 18 * 60 * 60 * 1000; // 18 hours
export const EXTREME_MIN_REST_MINUTES = 60; // < 1h
export const EXTREME_MAX_REST_MINUTES = 16 * 60; // > 16h

export interface WakeUpEntry {
  /** Local calendar date the user woke up (YYYY-MM-DD). Cross-midnight sleep is keyed here. */
  date: string;
  /** Wake-up time in 24h HH:MM format. */
  wakeTime: string;
  /** Optional bedtime in 24h HH:MM format (assumed previous evening if >= wakeTime). */
  bedTime?: string;
  /** True for intentional night vigil (e.g. Ekadashi/jagran); never counted as a missed night. */
  isNightVigil?: boolean;
  updatedAt: string;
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
    { ...entry, updatedAt: new Date().toISOString() },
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
