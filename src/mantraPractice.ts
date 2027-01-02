import { BhaktiEntry, SadhanaTarget, TargetHistoryItem } from './types';
import { getFirstEntryDate, getLocalDateString } from './sadhana';

export const MANTRA_TARGET_STORAGE_KEY = 'bhakti_mantra_target';
export const MANTRA_TARGET_HISTORY_STORAGE_KEY = 'bhakti_mantra_target_history';
export const MANTRA_ENTRIES_STORAGE_KEY = 'bhakti_mantra_entries';

/** Read Mantra daily target from bhakti_mantra_target (strictly isolated from Naam). */
export function loadMantraTarget(): SadhanaTarget | null {
  try {
    const raw = localStorage.getItem(MANTRA_TARGET_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      (parsed.unit === 'naam' || parsed.unit === 'maala') &&
      typeof parsed.value === 'number' &&
      Number.isFinite(parsed.value) &&
      parsed.value > 0
    ) {
      return { unit: parsed.unit, value: parsed.value };
    }
    return null;
  } catch {
    return null;
  }
}

/** Read Mantra historical targets from bhakti_mantra_target_history. */
export function loadMantraTargetHistory(): TargetHistoryItem[] {
  try {
    const raw = localStorage.getItem(MANTRA_TARGET_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is TargetHistoryItem =>
          Boolean(item) &&
          typeof item.startDate === 'string' &&
          Boolean(item.target) &&
          (item.target.unit === 'naam' || item.target.unit === 'maala') &&
          typeof item.target.value === 'number' &&
          Number.isFinite(item.target.value) &&
          item.target.value > 0
      )
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  } catch {
    return [];
  }
}

export function saveMantraTargetHistory(history: TargetHistoryItem[]): void {
  const sorted = [...history].sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );
  localStorage.setItem(MANTRA_TARGET_HISTORY_STORAGE_KEY, JSON.stringify(sorted));
}

/** Read all logged Mantra entries from bhakti_mantra_entries (never summed into Naam). */
export function loadMantraEntries(): BhaktiEntry[] {
  try {
    const raw = localStorage.getItem(MANTRA_ENTRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BhaktiEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.date === 'string' &&
        (item.method === 'maala' || item.method === 'counter') &&
        typeof item.value === 'number' &&
        Number.isFinite(item.value)
    );
  } catch {
    return [];
  }
}

/** Save the full list of Mantra entries to bhakti_mantra_entries. */
export function saveMantraEntries(entries: BhaktiEntry[]): void {
  localStorage.setItem(MANTRA_ENTRIES_STORAGE_KEY, JSON.stringify(entries));
}

/**
 * Save the daily Mantra target and record it in bhakti_mantra_target_history
 * starting from effectiveDate (today by default) so past days keep their original target.
 */
export function saveMantraTarget(
  target: SadhanaTarget,
  effectiveDate: string = getLocalDateString()
): void {
  const previousTarget = loadMantraTarget();
  const nextHistory = loadMantraTargetHistory();

  if (nextHistory.length === 0 && previousTarget !== null) {
    const firstEntryDate = getFirstEntryDate(loadMantraEntries());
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

  localStorage.setItem(MANTRA_TARGET_STORAGE_KEY, JSON.stringify(target));
  saveMantraTargetHistory(nextHistory);
}
