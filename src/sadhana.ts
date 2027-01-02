import {
  BhaktiEntry,
  ChantSource,
  HeatmapLevel,
  InsightsCategory,
  LogMethod,
  MultiDailyTargets,
  MultiTargetHistoryItem,
  SadhanaTarget,
  TargetHistoryItem,
  TargetUnit,
} from './types';
import {
  CUSTOM_MANTRA_STORAGE_KEY,
  DEFAULT_MANTRA_ID,
  SELECTED_MANTRA_STORAGE_KEY,
} from './mantras';

export const NAAM_PER_MAALA = 108;
export const TARGET_STORAGE_KEY = 'bhakti_target';
export const TARGET_HISTORY_STORAGE_KEY = 'bhakti_target_history';
export const MULTI_TARGETS_STORAGE_KEY = 'bhakti_targets';
export const MULTI_TARGET_HISTORY_STORAGE_KEY = 'bhakti_targets_history';
export const ENTRIES_STORAGE_KEY = 'bhakti_entries';

/** Round a number to at most 2 decimal places for clean display. */
function roundToTwoDecimals(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Return the local calendar date as YYYY-MM-DD so days roll over at local midnight. */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Convert a number of maalas into naam (1 maala = 108 naam). */
export function maalaToNaam(maalas: number): number {
  return maalas * NAAM_PER_MAALA;
}

/** Convert a number of naam into maalas, rounded to 2 decimal places when needed. */
export function naamToMaala(naam: number): number {
  return roundToTwoDecimals(naam / NAAM_PER_MAALA);
}

/**
 * Return how many naam an entry counts for:
 * - maala: stored weighted total in entry.chants when > value * 108, else value * 108
 * - counter / inapp / typing: value (already stores weighted total when Count per Chant > 1)
 * - time: 0
 */
export function naamEquivalent(
  entry: Pick<BhaktiEntry, 'method' | 'category' | 'value' | 'chants'>
): number {
  const category = (entry.category ?? entry.method) as InsightsCategory;
  if (category === 'maala') {
    const baseNaam = entry.value * NAAM_PER_MAALA;
    if (
      typeof entry.chants === 'number' &&
      Number.isFinite(entry.chants) &&
      entry.chants > baseNaam
    ) {
      return entry.chants;
    }
    return baseNaam;
  }
  if (category === 'counter' || category === 'inapp' || category === 'typing') {
    return entry.value;
  }
  return 0;
}

/** Resolve the stored Count per Chant multiplier used when an entry was logged. */
export function getEntryWeight(
  entry: Pick<BhaktiEntry, 'method' | 'category' | 'value' | 'chants'>
): number {
  if (entry.method === 'maala') {
    const baseNaam = entry.value * NAAM_PER_MAALA;
    if (
      typeof entry.chants === 'number' &&
      Number.isFinite(entry.chants) &&
      entry.value > 0 &&
      entry.chants > baseNaam
    ) {
      return Math.max(1, Math.round(entry.chants / baseNaam));
    }
    return 1;
  }
  if (entry.method === 'counter') {
    if (
      typeof entry.chants === 'number' &&
      Number.isFinite(entry.chants) &&
      entry.chants > 0 &&
      entry.value > entry.chants
    ) {
      return Math.max(1, Math.round(entry.value / entry.chants));
    }
    return 1;
  }
  return 1;
}

/**
 * Return the original input value for an entry (Maalas, Counter clicks, or minutes),
 * without double-applying the Count per Chant multiplier.
 */
export function getEntryEditableValue(
  entry: Pick<BhaktiEntry, 'method' | 'category' | 'value' | 'chants'>
): number {
  if (entry.method === 'maala' || entry.method === 'time') {
    return entry.value;
  }
  if (
    entry.method === 'counter' &&
    entry.category !== 'inapp' &&
    entry.category !== 'typing' &&
    typeof entry.chants === 'number' &&
    Number.isFinite(entry.chants) &&
    entry.chants > 0
  ) {
    return entry.chants;
  }
  return entry.value;
}

/** Build persisted { value, chants? } fields for a newly logged entry. */
export function buildWeightedEntryValues(
  method: LogMethod,
  rawInput: number,
  countPerChant: number = 1
): { value: number; chants?: number } {
  const safeInput = Math.max(0, Math.round(rawInput));
  const weight =
    Number.isFinite(countPerChant) && countPerChant > 1
      ? Math.min(108, Math.round(countPerChant))
      : 1;

  if (method === 'maala') {
    return {
      value: safeInput,
      ...(weight > 1 ? { chants: safeInput * NAAM_PER_MAALA * weight } : {}),
    };
  }
  if (method === 'counter') {
    return {
      value: weight > 1 ? safeInput * weight : safeInput,
      ...(weight > 1 ? { chants: safeInput } : {}),
    };
  }
  return { value: safeInput };
}

/** Update an entry cleanly from an edited raw input value without double-counting. */
export function updateEntryFromEditableValue(
  entry: BhaktiEntry,
  newEditableValue: number
): BhaktiEntry {
  const safeInput = Math.max(0, Math.round(newEditableValue));
  if (entry.method === 'maala') {
    const weight = getEntryWeight(entry);
    const next: BhaktiEntry = { ...entry, value: safeInput };
    if (weight > 1) {
      next.chants = safeInput * NAAM_PER_MAALA * weight;
    } else {
      delete next.chants;
    }
    return next;
  }
  if (
    entry.method === 'counter' &&
    entry.category !== 'inapp' &&
    entry.category !== 'typing'
  ) {
    const weight = getEntryWeight(entry);
    const next: BhaktiEntry = {
      ...entry,
      value: weight > 1 ? safeInput * weight : safeInput,
    };
    if (weight > 1) {
      next.chants = safeInput;
    } else {
      delete next.chants;
    }
    return next;
  }
  if (typeof entry.chants === 'number' && entry.value > 0) {
    const scaledChants = Math.max(
      1,
      Math.round((safeInput / entry.value) * entry.chants)
    );
    const next: BhaktiEntry = { ...entry, value: safeInput };
    if (scaledChants !== safeInput) {
      next.chants = scaledChants;
    } else {
      delete next.chants;
    }
    return next;
  }
  return { ...entry, value: safeInput };
}

/**
 * Return how many completed chants an entry represents (used for chant-based maalas):
 * - maala: value * 108
 * - counter / inapp / typing: entry.chants when present (weighted entries), else value (legacy parity)
 * - time: 0
 */
export function chantsEquivalent(
  entry: Pick<BhaktiEntry, 'method' | 'category' | 'value' | 'chants'>
): number {
  const category = (entry.category ?? entry.method) as InsightsCategory;
  if (category === 'maala') {
    return entry.value * NAAM_PER_MAALA;
  }
  if (category === 'counter' || category === 'inapp' || category === 'typing') {
    if (
      typeof entry.chants === 'number' &&
      Number.isFinite(entry.chants) &&
      entry.chants >= 0
    ) {
      return entry.chants;
    }
    return entry.value;
  }
  return 0;
}

export interface TodayProgress {
  unit: TargetUnit;
  targetValue: number;
  /** Progress measured in the target's chosen unit (naam, maala, or minutes). */
  currentValue: number;
  completedNaam: number;
  completedChants: number;
  completedMaalas: number;
  completedMinutes: number;
  /** Progress percentage capped 0-100 for bars and rings. */
  percent: number;
  /** Uncapped progress ratio (e.g. 1.5 for 150%). */
  rawRatio: number;
  /** Uncapped percentage rounded safely without crossing 100%/150% boundaries early. */
  rawPercent: number;
}

/** Format a raw progress ratio into a display percentage that respects 100% and 150% thresholds. */
function ratioToDisplayPercent(ratio: number): number {
  if (ratio <= 0) return 0;
  const rounded = Math.round(ratio * 100);
  if (ratio < 1 && rounded >= 100) return 99;
  if (ratio < 1.5 && rounded >= 150) return 149;
  return rounded;
}

/**
 * Calculate a day's progress toward a target.
 * - For a naam or maala target, sums naamEquivalent across all of that day's entries.
 * - For a time target, sums only that day's time entries (in minutes).
 */
export function progressToday(
  target: SadhanaTarget | null,
  entries: BhaktiEntry[],
  todayStr: string = getLocalDateString()
): TodayProgress {
  const todayEntries = entries.filter((entry) => entry.date === todayStr);
  const completedNaam = todayEntries.reduce(
    (sum, entry) => sum + naamEquivalent(entry),
    0
  );
  const completedChants = todayEntries.reduce(
    (sum, entry) => sum + chantsEquivalent(entry),
    0
  );
  const completedMinutes = todayEntries
    .filter((entry) => entry.method === 'time')
    .reduce((sum, entry) => sum + entry.value, 0);
  const completedMaalas = naamToMaala(completedChants);

  if (!target) {
    return {
      unit: 'naam',
      targetValue: 0,
      currentValue: completedNaam,
      completedNaam,
      completedChants,
      completedMaalas,
      completedMinutes,
      percent: 0,
      rawRatio: 0,
      rawPercent: 0,
    };
  }

  if (target.unit === 'time') {
    const rawRatio = target.value > 0 ? completedMinutes / target.value : 0;
    const rawPercent = ratioToDisplayPercent(rawRatio);
    return {
      unit: 'time',
      targetValue: target.value,
      currentValue: completedMinutes,
      completedNaam,
      completedChants,
      completedMaalas,
      completedMinutes,
      percent: Math.min(100, rawPercent),
      rawRatio,
      rawPercent,
    };
  }

  if (target.unit === 'maala') {
    const targetChants = maalaToNaam(target.value);
    const rawRatio = targetChants > 0 ? completedChants / targetChants : 0;
    const rawPercent = ratioToDisplayPercent(rawRatio);
    return {
      unit: 'maala',
      targetValue: target.value,
      currentValue: completedMaalas,
      completedNaam,
      completedChants,
      completedMaalas,
      completedMinutes,
      percent: Math.min(100, rawPercent),
      rawRatio,
      rawPercent,
    };
  }

  const rawRatio = target.value > 0 ? completedChants / target.value : 0;
  const rawPercent = ratioToDisplayPercent(rawRatio);
  return {
    unit: 'naam',
    targetValue: target.value,
    currentValue: completedChants,
    completedNaam,
    completedChants,
    completedMaalas,
    completedMinutes,
    percent: Math.min(100, rawPercent),
    rawRatio,
    rawPercent,
  };
}

export interface MethodBreakdownGroup {
  method: LogMethod;
  entries: BhaktiEntry[];
  /** Sum of raw entry values in this group (naam, maalas, or minutes). */
  subtotalValue: number;
  /** Sum of naamEquivalent for this group. */
  subtotalNaam: number;
  /** Sum of chantsEquivalent for this group. */
  subtotalChants: number;
}

export interface TodayBreakdown {
  groups: MethodBreakdownGroup[];
  totalNaam: number;
  totalChants: number;
  totalMaalas: number;
  totalMinutes: number;
}

const METHOD_DISPLAY_ORDER: LogMethod[] = ['counter', 'maala', 'time'];

/**
 * Group today's entries by method (counter, maala, time) with subtotals for each
 * used method and grand totals in chant-based maalas and weighted naam.
 */
export function todayBreakdown(
  entries: BhaktiEntry[],
  todayStr: string = getLocalDateString()
): TodayBreakdown {
  const todayEntries = entries.filter((entry) => entry.date === todayStr);
  const groups: MethodBreakdownGroup[] = [];

  for (const method of METHOD_DISPLAY_ORDER) {
    const groupEntries = todayEntries.filter((entry) => entry.method === method);
    if (groupEntries.length === 0) continue;

    const subtotalValue = groupEntries.reduce((sum, entry) => sum + entry.value, 0);
    const subtotalNaam = groupEntries.reduce(
      (sum, entry) => sum + naamEquivalent(entry),
      0
    );
    const subtotalChants = groupEntries.reduce(
      (sum, entry) => sum + chantsEquivalent(entry),
      0
    );

    groups.push({
      method,
      entries: groupEntries,
      subtotalValue,
      subtotalNaam,
      subtotalChants,
    });
  }

  const totalNaam = todayEntries.reduce(
    (sum, entry) => sum + naamEquivalent(entry),
    0
  );
  const totalChants = todayEntries.reduce(
    (sum, entry) => sum + chantsEquivalent(entry),
    0
  );
  const totalMinutes = todayEntries
    .filter((entry) => entry.method === 'time')
    .reduce((sum, entry) => sum + entry.value, 0);

  return {
    groups,
    totalNaam,
    totalChants,
    totalMaalas: naamToMaala(totalChants),
    totalMinutes,
  };
}

export interface WeekDot {
  date: string;
  label: string;
  shortLabel: string;
  showedUp: boolean;
  isToday: boolean;
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAY_SHORT_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * Build the current Monday-to-Sunday week, marking each day showedUp: true
 * when at least one entry exists for that local date.
 */
export function weekDots(
  entries: BhaktiEntry[],
  referenceDate: Date = new Date()
): WeekDot[] {
  const entryDates = new Set(entries.map((entry) => entry.date));
  const todayStr = getLocalDateString(referenceDate);

  const dayOfWeek = referenceDate.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + offsetToMonday
  );

  const dots: WeekDot[] = [];
  for (let i = 0; i < 7; i++) {
    const dayDate = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + i
    );
    const dateStr = getLocalDateString(dayDate);
    dots.push({
      date: dateStr,
      label: WEEKDAY_LABELS[i],
      shortLabel: WEEKDAY_SHORT_LABELS[i],
      showedUp: entryDates.has(dateStr),
      isToday: dateStr === todayStr,
    });
  }

  return dots;
}

export interface LifetimeTotals {
  maalas: number;
  naam: number;
  chants: number;
  timeMinutes: number;
}

/**
 * Sum all entries across all time into chant-based maalas, weighted naam, chants, and time minutes.
 */
export function lifetimeTotals(entries: BhaktiEntry[]): LifetimeTotals {
  const naam = entries.reduce((sum, entry) => sum + naamEquivalent(entry), 0);
  const chants = entries.reduce((sum, entry) => sum + chantsEquivalent(entry), 0);
  const timeMinutes = entries
    .filter((entry) => entry.method === 'time')
    .reduce((sum, entry) => sum + entry.value, 0);

  return {
    maalas: naamToMaala(chants),
    naam,
    chants,
    timeMinutes,
  };
}

const indianNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
});

/** Format numbers using Indian digit grouping (for example, 1,00,000). */
export function formatNumber(n: number): string {
  return indianNumberFormatter.format(n);
}

/** Format a duration in minutes into a concise string like "1h 20m". */
export function formatDuration(minutes: number): string {
  const wholeMinutes = Math.max(0, Math.round(minutes));
  const hours = Math.floor(wholeMinutes / 60);
  const remainingMinutes = wholeMinutes % 60;

  if (hours === 0) return `${remainingMinutes}m`;
  if (remainingMinutes === 0) return `${hours}h`;
  return `${hours}h ${remainingMinutes}m`;
}

function isValidTarget(item: unknown): item is SadhanaTarget {
  if (!item || typeof item !== 'object') return false;
  const t = item as Partial<SadhanaTarget>;
  return (
    (t.unit === 'naam' || t.unit === 'maala' || t.unit === 'time') &&
    typeof t.value === 'number' &&
    Number.isFinite(t.value) &&
    t.value > 0
  );
}

/** Read the saved daily target from localStorage, or return null if none is valid. */
export function loadTarget(): SadhanaTarget | null {
  try {
    const raw = localStorage.getItem(TARGET_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidTarget(parsed) ? { unit: parsed.unit, value: parsed.value } : null;
  } catch {
    return null;
  }
}

/** Read target change history from localStorage, sorted ascending by startDate. */
export function loadTargetHistory(): TargetHistoryItem[] {
  try {
    const raw = localStorage.getItem(TARGET_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is TargetHistoryItem =>
          Boolean(item) &&
          typeof item.startDate === 'string' &&
          isValidTarget(item.target)
      )
      .map((item) => ({
        startDate: item.startDate,
        target: { unit: item.target.unit, value: item.target.value },
      }))
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  } catch {
    return [];
  }
}

/** Save target history to localStorage, sorted ascending by startDate. */
export function saveTargetHistory(history: TargetHistoryItem[]): void {
  const sorted = [...history].sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );
  localStorage.setItem(TARGET_HISTORY_STORAGE_KEY, JSON.stringify(sorted));
}

/** Return the earliest entry date (YYYY-MM-DD), or null when there are no entries. */
export function getFirstEntryDate(entries: BhaktiEntry[]): string | null {
  if (entries.length === 0) return null;
  let earliest = entries[0].date;
  for (const entry of entries) {
    if (entry.date < earliest) {
      earliest = entry.date;
    }
  }
  return earliest;
}

/**
 * Save the daily target to localStorage and record it in bhakti_target_history
 * starting from effectiveDate (today by default) so past days keep their original target.
 */
export function saveTarget(
  target: SadhanaTarget,
  effectiveDate: string = getLocalDateString()
): void {
  const previousTarget = loadTarget();
  const nextHistory = loadTargetHistory();

  if (nextHistory.length === 0 && previousTarget !== null) {
    const firstEntryDate = getFirstEntryDate(loadEntries());
    if (firstEntryDate && firstEntryDate < effectiveDate) {
      nextHistory.push({
        startDate: firstEntryDate,
        target: previousTarget,
      });
    }
  }

  const existingIndex = nextHistory.findIndex(
    (item) => item.startDate === effectiveDate
  );
  if (existingIndex >= 0) {
    nextHistory[existingIndex] = { startDate: effectiveDate, target };
  } else {
    nextHistory.push({ startDate: effectiveDate, target });
  }

  localStorage.setItem(TARGET_STORAGE_KEY, JSON.stringify(target));
  saveTargetHistory(nextHistory);
}

function normalizeMultiTargets(raw: unknown): MultiDailyTargets {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Partial<MultiDailyTargets>;
  const out: MultiDailyTargets = {};
  if (typeof obj.maala === 'number' && Number.isFinite(obj.maala) && obj.maala > 0) {
    out.maala = Math.round(obj.maala);
  }
  if (typeof obj.counter === 'number' && Number.isFinite(obj.counter) && obj.counter > 0) {
    out.counter = Math.round(obj.counter);
  }
  if (typeof obj.time === 'number' && Number.isFinite(obj.time) && obj.time > 0) {
    out.time = Math.round(obj.time);
  }
  return out;
}

/** Count how many daily targets (maala, counter, time) are currently enabled. */
export function countActiveTargets(targets: MultiDailyTargets | null): number {
  if (!targets) return 0;
  let count = 0;
  if (typeof targets.maala === 'number' && targets.maala > 0) count += 1;
  if (typeof targets.counter === 'number' && targets.counter > 0) count += 1;
  if (typeof targets.time === 'number' && targets.time > 0) count += 1;
  return count;
}

/** Combined daily naam target = (maalaTarget × 108) + counterTarget. */
export function getCombinedNaamTarget(targets: MultiDailyTargets | null): number {
  if (!targets) return 0;
  const maalaNaam =
    typeof targets.maala === 'number' && targets.maala > 0
      ? Math.round(targets.maala) * NAAM_PER_MAALA
      : 0;
  const counterNaam =
    typeof targets.counter === 'number' && targets.counter > 0
      ? Math.round(targets.counter)
      : 0;
  return maalaNaam + counterNaam;
}

/** Convert a legacy single SadhanaTarget into MultiDailyTargets. */
export function singleTargetToMulti(
  single: SadhanaTarget | null
): MultiDailyTargets {
  if (!single || single.value <= 0) return {};
  if (single.unit === 'maala') return { maala: Math.round(single.value) };
  if (single.unit === 'naam') return { counter: Math.round(single.value) };
  return { time: Math.round(single.value) };
}

/**
 * Derive a single SadhanaTarget for Heatmap, Insights, and reminders:
 * - Single enabled target: preserves its exact { unit, value }.
 * - Multiple targets with maala/counter: combined { unit: 'naam', value }.
 * - Time-only: { unit: 'time', value }.
 */
export function multiTargetToPrimarySingle(
  targets: MultiDailyTargets
): SadhanaTarget | null {
  const count = countActiveTargets(targets);
  if (count === 0) return null;
  if (count === 1) {
    if (targets.maala && targets.maala > 0) {
      return { unit: 'maala', value: Math.round(targets.maala) };
    }
    if (targets.counter && targets.counter > 0) {
      return { unit: 'naam', value: Math.round(targets.counter) };
    }
    if (targets.time && targets.time > 0) {
      return { unit: 'time', value: Math.round(targets.time) };
    }
  }
  const combinedNaam = getCombinedNaamTarget(targets);
  if (combinedNaam > 0) {
    return { unit: 'naam', value: combinedNaam };
  }
  if (targets.time && targets.time > 0) {
    return { unit: 'time', value: Math.round(targets.time) };
  }
  return null;
}

/** Read multi-mode daily targets, migrating seamlessly from legacy single bhakti_target. */
export function loadMultiTargets(): MultiDailyTargets {
  try {
    const raw = localStorage.getItem(MULTI_TARGETS_STORAGE_KEY);
    if (raw) {
      const normalized = normalizeMultiTargets(JSON.parse(raw));
      if (countActiveTargets(normalized) > 0) {
        return normalized;
      }
    }
  } catch {
    // Fall back to legacy single target
  }
  return singleTargetToMulti(loadTarget());
}

/** Read multi-target effective-date history, migrating from legacy bhakti_target_history. */
export function loadMultiTargetHistory(): MultiTargetHistoryItem[] {
  try {
    const raw = localStorage.getItem(MULTI_TARGET_HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter(
            (item): item is MultiTargetHistoryItem =>
              Boolean(item) &&
              typeof item.startDate === 'string' &&
              Boolean(item.targets) &&
              typeof item.targets === 'object'
          )
          .map((item) => ({
            startDate: item.startDate,
            targets: normalizeMultiTargets(item.targets),
          }))
          .sort((a, b) => a.startDate.localeCompare(b.startDate));
      }
    }
  } catch {
    // Fall back to legacy history
  }
  return loadTargetHistory().map((item) => ({
    startDate: item.startDate,
    targets: singleTargetToMulti(item.target),
  }));
}

/**
 * Save multi-mode daily targets with effectiveDate history so past days
 * in the Heatmap keep their original target.
 * Also syncs bhakti_target and bhakti_target_history with the derived primary target.
 */
export function saveMultiTargets(
  targets: MultiDailyTargets,
  effectiveDate: string = getLocalDateString()
): void {
  const normalized = normalizeMultiTargets(targets);
  const previousTargets = loadMultiTargets();
  const nextHistory = loadMultiTargetHistory();

  if (nextHistory.length === 0 && countActiveTargets(previousTargets) > 0) {
    const firstEntryDate = getFirstEntryDate(loadEntries());
    if (firstEntryDate && firstEntryDate < effectiveDate) {
      nextHistory.push({
        startDate: firstEntryDate,
        targets: previousTargets,
      });
    }
  }

  const existingIdx = nextHistory.findIndex(
    (item) => item.startDate === effectiveDate
  );
  if (existingIdx >= 0) {
    nextHistory[existingIdx] = { startDate: effectiveDate, targets: normalized };
  } else {
    nextHistory.push({ startDate: effectiveDate, targets: normalized });
  }
  nextHistory.sort((a, b) => a.startDate.localeCompare(b.startDate));

  localStorage.setItem(MULTI_TARGETS_STORAGE_KEY, JSON.stringify(normalized));
  localStorage.setItem(
    MULTI_TARGET_HISTORY_STORAGE_KEY,
    JSON.stringify(nextHistory)
  );

  const primarySingle = multiTargetToPrimarySingle(normalized);
  if (primarySingle) {
    saveTarget(primarySingle, effectiveDate);
  }
}

export interface PerMethodProgress {
  maalaDone: number;
  maalaTarget: number;
  maalaMet: boolean;
  counterDone: number;
  counterTarget: number;
  counterMet: boolean;
  timeDone: number;
  timeTarget: number;
  timeMet: boolean;
  combinedNaam: number;
  combinedNames: number;
  combinedNaamTarget: number;
}

/**
 * Calculate per-method and combined naam progress for a day:
 * - maala row counts maala entries (value)
 * - counter row counts counter + in-app Tap/Type entries (chantsEquivalent)
 * - time row counts logged minutes (value; zero double-counting into naam)
 */
export function perMethodProgressToday(
  targets: MultiDailyTargets,
  entries: BhaktiEntry[],
  todayStr: string = getLocalDateString()
): PerMethodProgress {
  const todayEntries = entries.filter((e) => e.date === todayStr);

  const maalaDone = todayEntries
    .filter((e) => e.method === 'maala')
    .reduce((sum, e) => sum + e.value, 0);
  const counterDone = todayEntries
    .filter((e) => {
      const cat = (e.category ?? e.method) as InsightsCategory;
      return cat === 'counter' || cat === 'inapp' || cat === 'typing';
    })
    .reduce((sum, e) => sum + chantsEquivalent(e), 0);
  const timeDone = todayEntries
    .filter((e) => e.method === 'time')
    .reduce((sum, e) => sum + e.value, 0);

  const combinedNaam = todayEntries.reduce(
    (sum, e) => sum + chantsEquivalent(e),
    0
  );
  const combinedNames = todayEntries.reduce(
    (sum, e) => sum + naamEquivalent(e),
    0
  );

  const maalaTarget = targets.maala ?? 0;
  const counterTarget = targets.counter ?? 0;
  const timeTarget = targets.time ?? 0;

  return {
    maalaDone,
    maalaTarget,
    maalaMet: maalaTarget > 0 && maalaDone >= maalaTarget,
    counterDone,
    counterTarget,
    counterMet: counterTarget > 0 && counterDone >= counterTarget,
    timeDone,
    timeTarget,
    timeMet: timeTarget > 0 && timeDone >= timeTarget,
    combinedNaam,
    combinedNames,
    combinedNaamTarget: getCombinedNaamTarget(targets),
  };
}

/** Read all logged entries from localStorage, or return an empty list. */
export function loadEntries(): BhaktiEntry[] {
  try {
    const raw = localStorage.getItem(ENTRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BhaktiEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.date === 'string' &&
        (item.method === 'maala' || item.method === 'counter' || item.method === 'time') &&
        typeof item.value === 'number' &&
        Number.isFinite(item.value) &&
        (item.chants === undefined ||
          (typeof item.chants === 'number' &&
            Number.isFinite(item.chants) &&
            item.chants >= 0)) &&
        (item.source === undefined ||
          item.source === 'tap' ||
          item.source === 'type' ||
          item.source === 'timer')
    );
  } catch {
    return [];
  }
}

/** Save the full list of logged entries to localStorage. */
export function saveEntries(entries: BhaktiEntry[]): void {
  localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(entries));
}

/** Return a local YYYY-MM-DD date shifted by daysOffset (for example, -1 for yesterday). */
export function getRelativeLocalDateString(
  daysOffset: number,
  baseDate: Date = new Date()
): string {
  const shifted = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + daysOffset
  );
  return getLocalDateString(shifted);
}

/** Return the most recently created entry, or null if none exist. */
export function getLastEntry(entries: BhaktiEntry[]): BhaktiEntry | null {
  if (entries.length === 0) return null;
  const sorted = [...entries].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  return sorted[0] ?? null;
}

/**
 * Pick the default logging method:
 * uses the last logged entry's method, or falls back to the user's target unit.
 */
export function getLastUsedMethod(
  entries: BhaktiEntry[],
  target: SadhanaTarget | null
): LogMethod {
  const last = getLastEntry(entries);
  if (last) return last.method;
  if (target?.unit === 'time') return 'time';
  if (target?.unit === 'naam') return 'counter';
  return 'maala';
}

/** Return up to `limit` unique recent values logged for the given method. */
export function getRecentValuesForMethod(
  entries: BhaktiEntry[],
  method: LogMethod,
  limit: number = 3
): number[] {
  const sorted = [...entries]
    .filter((entry) => entry.method === method && entry.value > 0)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const seen = new Set<number>();
  const recent: number[] = [];
  for (const entry of sorted) {
    const rawVal = getEntryEditableValue(entry);
    if (rawVal > 0 && !seen.has(rawVal)) {
      seen.add(rawVal);
      recent.push(rawVal);
      if (recent.length >= limit) break;
    }
  }
  return recent;
}

/**
 * Determine which target was in effect on a specific local YYYY-MM-DD date.
 * - Uses the latest entry in bhakti_target_history with startDate <= dateStr.
 * - For existing data with no history, treats currentTarget as in effect from firstEntryDate.
 */
export function getTargetForDate(
  dateStr: string,
  currentTarget: SadhanaTarget | null,
  history: TargetHistoryItem[],
  firstEntryDate: string | null,
  todayStr: string = getLocalDateString()
): SadhanaTarget | null {
  if (history.length > 0) {
    const sorted = [...history].sort((a, b) =>
      a.startDate.localeCompare(b.startDate)
    );
    let matched: SadhanaTarget | null = null;
    for (const item of sorted) {
      if (item.startDate <= dateStr) {
        matched = item.target;
      } else {
        break;
      }
    }
    if (matched) return matched;
    if (firstEntryDate !== null && dateStr >= firstEntryDate) {
      return sorted[0].target;
    }
    return null;
  }

  if (!currentTarget) return null;
  if (firstEntryDate !== null && dateStr >= firstEntryDate) {
    return currentTarget;
  }
  if (firstEntryDate === null && dateStr === todayStr) {
    return currentTarget;
  }
  return null;
}

/**
 * Map a day's progress ratio against its target into the 4 heatmap levels:
 * - 0: no activity
 * - 1: some activity, under 100%
 * - 2: 100% up to under 150%
 * - 3: 150% or more
 */
export function getHeatmapLevel(
  progress: TodayProgress,
  target: SadhanaTarget | null
): HeatmapLevel {
  if (!target) {
    return progress.completedNaam > 0 || progress.completedMinutes > 0 ? 1 : 0;
  }
  if (progress.rawRatio <= 0) return 0;
  if (progress.rawRatio < 1) return 1;
  if (progress.rawRatio < 1.5) return 2;
  return 3;
}

export interface HeatmapDayCell {
  date: string;
  inYear: boolean;
  isToday: boolean;
  isFuture: boolean;
  isPreEntry: boolean;
  status: 'spacer' | 'faint' | 'active';
  level: HeatmapLevel | null;
  target: SadhanaTarget | null;
  progress: TodayProgress | null;
}

export interface HeatmapMonthHeader {
  monthIndex: number;
  label: string;
  weekIndex: number;
}

export interface YearHeatmapData {
  year: number;
  weeks: HeatmapDayCell[][];
  monthHeaders: HeatmapMonthHeader[];
  currentWeekIndex: number;
}

const MONTH_SHORT_NAMES = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

/**
 * Build a Monday-to-Sunday GitHub-style calendar grid for a full year.
 * Handles Dec/Jan week boundaries cleanly with spacer cells outside the selected year,
 * supports leap years automatically, and reuses progressToday for every active day.
 */
export function buildYearHeatmap(
  year: number,
  entries: BhaktiEntry[],
  currentTarget: SadhanaTarget | null,
  targetHistory: TargetHistoryItem[],
  referenceDate: Date = new Date()
): YearHeatmapData {
  const todayStr = getLocalDateString(referenceDate);
  const firstEntryDate = getFirstEntryDate(entries);

  const jan1 = new Date(year, 0, 1);
  const dec31 = new Date(year, 11, 31);

  const startOffset = jan1.getDay() === 0 ? -6 : 1 - jan1.getDay();
  const endOffset = dec31.getDay() === 0 ? 0 : 7 - dec31.getDay();

  const startMonday = new Date(year, 0, 1 + startOffset);
  const endSunday = new Date(year, 11, 31 + endOffset);

  const weeks: HeatmapDayCell[][] = [];
  const monthHeaders: HeatmapMonthHeader[] = [];
  let currentWeekIndex = -1;
  let lastActiveWeekIndex = -1;

  const cursor = new Date(
    startMonday.getFullYear(),
    startMonday.getMonth(),
    startMonday.getDate()
  );

  while (cursor <= endSunday) {
    const weekIndex = weeks.length;
    const weekCells: HeatmapDayCell[] = [];

    for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
      const cellDate = new Date(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate() + dayIdx
      );
      const dateStr = getLocalDateString(cellDate);
      const inYear = cellDate.getFullYear() === year;

      if (!inYear) {
        weekCells.push({
          date: dateStr,
          inYear: false,
          isToday: false,
          isFuture: false,
          isPreEntry: false,
          status: 'spacer',
          level: null,
          target: null,
          progress: null,
        });
        continue;
      }

      if (cellDate.getDate() === 1) {
        const monthIndex = cellDate.getMonth();
        monthHeaders.push({
          monthIndex,
          label: MONTH_SHORT_NAMES[monthIndex],
          weekIndex,
        });
      }

      const isToday = dateStr === todayStr;
      if (isToday) {
        currentWeekIndex = weekIndex;
      }

      const isFuture = dateStr > todayStr;
      const isPreEntry =
        firstEntryDate !== null
          ? dateStr < firstEntryDate
          : dateStr < todayStr;

      if (isFuture || isPreEntry) {
        weekCells.push({
          date: dateStr,
          inYear: true,
          isToday,
          isFuture,
          isPreEntry,
          status: 'faint',
          level: null,
          target: null,
          progress: null,
        });
        continue;
      }

      const dayTarget = getTargetForDate(
        dateStr,
        currentTarget,
        targetHistory,
        firstEntryDate,
        todayStr
      );
      const dayProgress = progressToday(dayTarget, entries, dateStr);
      const level = getHeatmapLevel(dayProgress, dayTarget);
      lastActiveWeekIndex = weekIndex;

      weekCells.push({
        date: dateStr,
        inYear: true,
        isToday,
        isFuture: false,
        isPreEntry: false,
        status: 'active',
        level,
        target: dayTarget,
        progress: dayProgress,
      });
    }

    weeks.push(weekCells);
    cursor.setDate(cursor.getDate() + 7);
  }

  if (currentWeekIndex === -1) {
    currentWeekIndex =
      lastActiveWeekIndex >= 0
        ? lastActiveWeekIndex
        : year < referenceDate.getFullYear()
          ? Math.max(0, weeks.length - 1)
          : 0;
  }

  return {
    year,
    weeks,
    monthHeaders,
    currentWeekIndex,
  };
}

/**
 * Step forward by one local calendar day using (year, month, day + 1)
 * instead of adding 86,400,000 ms, so daylight saving changes never miscount.
 */
function nextLocalDateString(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  return getLocalDateString(new Date(year, month - 1, day + 1));
}

/** Return the Monday (local Date) of the week containing anchorDate. */
function getMondayOfWeek(anchorDate: Date): Date {
  const dayOfWeek = anchorDate.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  return new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate() + offsetToMonday
  );
}

/**
 * Return the sorted list of distinct local calendar dates (YYYY-MM-DD)
 * that have at least one logged entry.
 */
export function daysShowedUp(entries: BhaktiEntry[]): string[] {
  const uniqueDates = new Set<string>();
  for (const entry of entries) {
    if (entry.date) {
      uniqueDates.add(entry.date);
    }
  }
  return Array.from(uniqueDates).sort();
}

/**
 * Find the longest run of consecutive calendar days with at least one entry.
 * Uses local calendar-day arithmetic so daylight saving shifts never miscount.
 */
export function longestRun(entries: BhaktiEntry[]): number {
  const dates = daysShowedUp(entries);
  if (dates.length === 0) return 0;

  let best = 1;
  let current = 1;

  for (let i = 1; i < dates.length; i++) {
    if (dates[i] === nextLocalDateString(dates[i - 1])) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }

  return best;
}

export type InsightsRange = 'week' | 'month' | 'year';

export interface InsightsBarItem {
  key: string;
  label: string;
  value: number;
  /** True when the day/period had a target in effect and reached 100% of it. */
  metTarget: boolean;
  /** Date range start (YYYY-MM-DD) for this bar. */
  startDate: string;
}

export interface InsightsBarChartData {
  range: InsightsRange;
  unit: TargetUnit;
  bars: InsightsBarItem[];
  maxValue: number;
}

const INSIGHTS_MONTH_NAMES = [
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
];

export const NON_TIME_CATEGORIES: InsightsCategory[] = [
  'maala',
  'counter',
  'inapp',
  'typing',
];

/** Return true when all non-Time categories are selected (and Time is not). */
export function isAllCategoriesSelected(selected: InsightsCategory[]): boolean {
  return (
    NON_TIME_CATEGORIES.every((cat) => selected.includes(cat)) &&
    !selected.includes('time')
  );
}

/**
 * Toggle an Insights category filter while enforcing Time exclusivity:
 * - 'all' selects Maala, Counter, In-App, and Typing (never Time), or clears them if already all selected.
 * - 'time' toggles Time exclusively (clears all other categories when selected).
 * - Any non-Time category deselects Time if it was previously selected.
 */
export function toggleInsightsCategory(
  current: InsightsCategory[],
  selection: InsightsCategory | 'all'
): InsightsCategory[] {
  if (selection === 'all') {
    return isAllCategoriesSelected(current) ? [] : [...NON_TIME_CATEGORIES];
  }

  if (selection === 'time') {
    return current.includes('time') ? [] : ['time'];
  }

  const withoutTime = current.filter((cat) => cat !== 'time');
  if (withoutTime.includes(selection)) {
    return withoutTime.filter((cat) => cat !== selection);
  }
  return [...withoutTime, selection];
}

/** Filter entries to only those matching the selected Insights categories. */
export function filterEntriesByCategories(
  entries: BhaktiEntry[],
  categories?: InsightsCategory[]
): BhaktiEntry[] {
  if (categories === undefined) return entries;
  if (categories.length === 0) return [];
  return entries.filter((entry) =>
    categories.includes((entry.category ?? entry.method) as InsightsCategory)
  );
}

/** Determine the display unit and effective target for a category filter selection. */
function resolveFilteredUnitAndTarget(
  target: SadhanaTarget | null,
  categories?: InsightsCategory[]
): { unit: TargetUnit; effectiveTarget: SadhanaTarget | null } {
  if (categories === undefined) {
    return { unit: target?.unit ?? 'naam', effectiveTarget: target };
  }
  if (categories.includes('time')) {
    return {
      unit: 'time',
      effectiveTarget:
        target?.unit === 'time' ? target : { unit: 'time', value: 1 },
    };
  }
  if (categories.length === 1 && categories[0] === 'maala') {
    return {
      unit: 'maala',
      effectiveTarget:
        target?.unit === 'time' ? { unit: 'maala', value: 1 } : target,
    };
  }
  const unit: TargetUnit = target?.unit === 'maala' ? 'maala' : 'naam';
  const effectiveTarget =
    target?.unit === 'time' ? { unit: 'naam' as TargetUnit, value: 1 } : target;
  return { unit, effectiveTarget };
}

/**
 * Build bar chart data for 'week', 'month', or 'year' anchored at anchorDate.
 * Reuses progressToday and getTargetForDate (bhakti_target_history) so every
 * value uses the same rule as the dashboard and past days keep their historical target.
 */
export function barData(
  entries: BhaktiEntry[],
  target: SadhanaTarget | null,
  range: InsightsRange,
  anchorDate: Date = new Date(),
  targetHistory: TargetHistoryItem[] = loadTargetHistory(),
  referenceToday: Date = new Date(),
  categories?: InsightsCategory[]
): InsightsBarChartData {
  const filteredEntries = filterEntriesByCategories(entries, categories);
  const { unit, effectiveTarget } = resolveFilteredUnitAndTarget(
    target,
    categories
  );
  const todayStr = getLocalDateString(referenceToday);
  const firstEntryDate = getFirstEntryDate(filteredEntries);
  const bars: InsightsBarItem[] = [];

  if (range === 'week') {
    const monday = getMondayOfWeek(anchorDate);
    for (let i = 0; i < 7; i++) {
      const d = new Date(
        monday.getFullYear(),
        monday.getMonth(),
        monday.getDate() + i
      );
      const dateStr = getLocalDateString(d);
      const dayTarget = getTargetForDate(
        dateStr,
        effectiveTarget,
        targetHistory,
        firstEntryDate,
        todayStr
      );
      const dayProgress = progressToday(
        dayTarget ?? effectiveTarget,
        filteredEntries,
        dateStr
      );
      const value =
        unit === 'time'
          ? dayProgress.completedMinutes
          : unit === 'maala'
            ? dayProgress.completedMaalas
            : dayProgress.completedChants;
      const metTarget = Boolean(dayTarget && dayProgress.rawRatio >= 1);

      bars.push({
        key: dateStr,
        label: WEEKDAY_SHORT_LABELS[i],
        value,
        metTarget,
        startDate: dateStr,
      });
    }
  } else if (range === 'month') {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = getLocalDateString(new Date(year, month, day));
      const dayTarget = getTargetForDate(
        dateStr,
        effectiveTarget,
        targetHistory,
        firstEntryDate,
        todayStr
      );
      const dayProgress = progressToday(
        dayTarget ?? effectiveTarget,
        filteredEntries,
        dateStr
      );
      const value =
        unit === 'time'
          ? dayProgress.completedMinutes
          : unit === 'maala'
            ? dayProgress.completedMaalas
            : dayProgress.completedChants;
      const metTarget = Boolean(dayTarget && dayProgress.rawRatio >= 1);

      bars.push({
        key: dateStr,
        label: String(day),
        value,
        metTarget,
        startDate: dateStr,
      });
    }
  } else {
    const year = anchorDate.getFullYear();
    for (let month = 0; month < 12; month++) {
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      let monthNaam = 0;
      let monthChants = 0;
      let monthMinutes = 0;

      for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = getLocalDateString(new Date(year, month, day));
        const dayTarget = getTargetForDate(
          dateStr,
          effectiveTarget,
          targetHistory,
          firstEntryDate,
          todayStr
        );
        const dayProgress = progressToday(
          dayTarget ?? effectiveTarget,
          filteredEntries,
          dateStr
        );
        monthNaam += dayProgress.completedNaam;
        monthChants += dayProgress.completedChants;
        monthMinutes += dayProgress.completedMinutes;
      }

      const value =
        unit === 'time'
          ? monthMinutes
          : unit === 'maala'
            ? naamToMaala(monthChants)
            : monthChants;
      const startDate = getLocalDateString(new Date(year, month, 1));

      bars.push({
        key: `${year}-${String(month + 1).padStart(2, '0')}`,
        label: INSIGHTS_MONTH_NAMES[month],
        value,
        metTarget: false,
        startDate,
      });
    }
  }

  const maxValue = bars.reduce((max, b) => (b.value > max ? b.value : max), 0);

  return {
    range,
    unit,
    bars,
    maxValue,
  };
}

export interface PeriodTotalValue {
  value: number;
}

export interface PeriodTotals {
  unit: TargetUnit;
  thisWeek: PeriodTotalValue;
  thisMonth: PeriodTotalValue;
  thisYear: PeriodTotalValue;
  allTime: PeriodTotalValue;
}

/** Sum distinct days in [startDate..endDate] (or all dates) via progressToday. */
function sumRangeInTargetUnit(
  entries: BhaktiEntry[],
  target: SadhanaTarget | null,
  unit: TargetUnit,
  startDate: string | null,
  endDate: string | null
): PeriodTotalValue {
  const distinctDates = daysShowedUp(entries).filter((dateStr) => {
    if (startDate && dateStr < startDate) return false;
    if (endDate && dateStr > endDate) return false;
    return true;
  });

  let totalNaam = 0;
  let totalChants = 0;
  let totalMinutes = 0;

  for (const dateStr of distinctDates) {
    const dayProgress = progressToday(target, entries, dateStr);
    totalNaam += dayProgress.completedNaam;
    totalChants += dayProgress.completedChants;
    totalMinutes += dayProgress.completedMinutes;
  }

  const value =
    unit === 'time'
      ? totalMinutes
      : unit === 'maala'
        ? naamToMaala(totalChants)
        : totalChants;

  return {
    value,
  };
}

/**
 * Calculate totals for this week (Mon-Sun), this month, this year, and all time
 * in the user's target unit (or time minutes when Time filter is active),
 * reusing progressToday for consistency with the dashboard.
 */
export function periodTotals(
  entries: BhaktiEntry[],
  target: SadhanaTarget | null,
  referenceDate: Date = new Date(),
  categories?: InsightsCategory[]
): PeriodTotals {
  const filteredEntries = filterEntriesByCategories(entries, categories);
  const { unit, effectiveTarget } = resolveFilteredUnitAndTarget(
    target,
    categories
  );

  const monday = getMondayOfWeek(referenceDate);
  const sunday = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + 6
  );
  const weekStart = getLocalDateString(monday);
  const weekEnd = getLocalDateString(sunday);

  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const monthStart = getLocalDateString(new Date(year, month, 1));
  const monthEnd = getLocalDateString(new Date(year, month + 1, 0));

  const yearStart = getLocalDateString(new Date(year, 0, 1));
  const yearEnd = getLocalDateString(new Date(year, 11, 31));

  return {
    unit,
    thisWeek: sumRangeInTargetUnit(
      filteredEntries,
      effectiveTarget,
      unit,
      weekStart,
      weekEnd
    ),
    thisMonth: sumRangeInTargetUnit(
      filteredEntries,
      effectiveTarget,
      unit,
      monthStart,
      monthEnd
    ),
    thisYear: sumRangeInTargetUnit(
      filteredEntries,
      effectiveTarget,
      unit,
      yearStart,
      yearEnd
    ),
    allTime: sumRangeInTargetUnit(
      filteredEntries,
      effectiveTarget,
      unit,
      null,
      null
    ),
  };
}

export const MILESTONE_DAYS = [1, 7, 15, 30, 60, 100, 200, 365, 500] as const;

export type MilestoneStatus = 'reached' | 'next' | 'ahead';

export interface MilestoneItem {
  days: number;
  status: MilestoneStatus;
  remainingDays: number;
}

/**
 * Evaluate each milestone [1, 7, 15, 30, 60, 100, 200, 365, 500] against total
 * days showed up: 'reached', 'next' (first unreached, with days remaining), or 'ahead'.
 */
export function milestoneState(daysShowedUpCount: number): MilestoneItem[] {
  let foundNext = false;

  return MILESTONE_DAYS.map((days) => {
    if (daysShowedUpCount >= days) {
      return { days, status: 'reached', remainingDays: 0 };
    }
    if (!foundNext) {
      foundNext = true;
      return {
        days,
        status: 'next',
        remainingDays: days - daysShowedUpCount,
      };
    }
    return {
      days,
      status: 'ahead',
      remainingDays: days - daysShowedUpCount,
    };
  });
}

/** Read selected mantra ID from localStorage (defaults to 'hare-krishna'). */
export function loadSelectedMantraId(): string {
  try {
    const saved = localStorage.getItem(SELECTED_MANTRA_STORAGE_KEY);
    return saved && saved.trim() ? saved : DEFAULT_MANTRA_ID;
  } catch {
    return DEFAULT_MANTRA_ID;
  }
}

/** Save selected mantra ID to localStorage. */
export function saveSelectedMantraId(mantraId: string): void {
  localStorage.setItem(SELECTED_MANTRA_STORAGE_KEY, mantraId);
}

/** Read custom mantra text from localStorage (empty string if unset). */
export function loadCustomMantra(): string {
  try {
    return localStorage.getItem(CUSTOM_MANTRA_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

/** Save custom mantra text to localStorage. */
export function saveCustomMantra(text: string): void {
  localStorage.setItem(CUSTOM_MANTRA_STORAGE_KEY, text);
}

export interface ActiveChantSession {
  entryId: string;
  date: string;
  source: ChantSource;
  count: number;
  chants: number;
  createdAt: string;
}

let activeSession: ActiveChantSession | null = null;

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Persist or update the active session's entry in bhakti_entries when count > 0. */
function persistSessionEntry(session: ActiveChantSession): void {
  if (session.count <= 0) return;

  const entries = loadEntries();
  const nextEntry: BhaktiEntry = {
    id: session.entryId,
    date: session.date,
    method: 'counter',
    source: session.source,
    value: session.count,
    ...(session.chants !== session.count ? { chants: session.chants } : {}),
    createdAt: session.createdAt,
  };

  const existingIndex = entries.findIndex((item) => item.id === session.entryId);
  if (existingIndex >= 0) {
    entries[existingIndex] = nextEntry;
  } else {
    entries.push(nextEntry);
  }
  saveEntries(entries);
}

/** Return a copy of the currently active Naam Jap session, or null. */
export function getActiveSession(): ActiveChantSession | null {
  return activeSession ? { ...activeSession } : null;
}

/**
 * Start a new Naam Jap session in Tap or Type mode.
 * Does not save anything to bhakti_entries while count is 0.
 */
export function startSession(
  source: ChantSource,
  now: Date = new Date()
): ActiveChantSession {
  activeSession = {
    entryId: createSessionId(),
    date: getLocalDateString(now),
    source,
    count: 0,
    chants: 0,
    createdAt: now.toISOString(),
  };
  return { ...activeSession };
}

/**
 * Add `count` naam (and `chantsDelta` completed chants, defaulting 1:1) to the active session
 * and save/update its entry when count > 0.
 * - Starts a session automatically if none is active.
 * - If local midnight passed since the session started, closes the old session on its
 *   original start date and begins a fresh session for the new day.
 */
export function addToSession(
  count: number,
  source: ChantSource = activeSession?.source ?? 'tap',
  now: Date = new Date(),
  chantsDelta: number = count
): ActiveChantSession {
  const currentDate = getLocalDateString(now);

  if (!activeSession) {
    startSession(source, now);
  } else if (activeSession.date !== currentDate) {
    // Midnight passed: preserve previous day's entry and start a fresh session today
    if (activeSession.count > 0) {
      persistSessionEntry(activeSession);
    }
    startSession(activeSession.source, now);
  }

  if ((count > 0 || chantsDelta > 0) && activeSession) {
    activeSession = {
      ...activeSession,
      count: activeSession.count + Math.max(0, count),
      chants: activeSession.chants + Math.max(0, chantsDelta),
    };
    persistSessionEntry(activeSession);
  }

  return { ...activeSession! };
}

/**
 * Finalize and save the active session (if count > 0), then clear active session state.
 * A zero-count session is never saved.
 */
export function endSession(): ActiveChantSession | null {
  if (!activeSession) return null;
  const finished = { ...activeSession };
  if (finished.count > 0) {
    persistSessionEntry(finished);
  }
  activeSession = null;
  return finished.count > 0 ? finished : null;
}

/**
 * Remove only the current active session's entry from bhakti_entries (if saved)
 * and reset the active session.
 */
export function clearSession(): void {
  if (!activeSession) return;
  const targetId = activeSession.entryId;
  const entries = loadEntries();
  const filtered = entries.filter((item) => item.id !== targetId);
  if (filtered.length !== entries.length) {
    saveEntries(filtered);
  }
  activeSession = null;
}
