import {
  BHAKTI_BRAHMACHARYA_UPDATED_EVENT,
  BRAHMACHARYA_DATES_STORAGE_KEY,
} from './brahmacharya';
import {
  MANTRA_ENTRIES_STORAGE_KEY,
  MANTRA_TARGET_HISTORY_STORAGE_KEY,
  MANTRA_TARGET_STORAGE_KEY,
} from './mantraPractice';
import {
  CUSTOM_MANTRA_STORAGE_KEY,
  SELECTED_MANTRA_STORAGE_KEY,
} from './mantras';
import {
  ENTRIES_STORAGE_KEY,
  MULTI_TARGET_HISTORY_STORAGE_KEY,
  MULTI_TARGETS_STORAGE_KEY,
  TARGET_HISTORY_STORAGE_KEY,
  TARGET_STORAGE_KEY,
} from './sadhana';
import {
  BHAKTI_SETTINGS_UPDATED_EVENT,
  SETTINGS_STORAGE_KEY,
} from './settings';
import { TIMER_SESSION_STORAGE_KEY } from './timer';
import {
  BHAKTI_WAKEUP_UPDATED_EVENT,
  WAKE_UP_ENTRIES_STORAGE_KEY,
  WAKE_UP_SESSION_STORAGE_KEY,
  WAKE_UP_WINDOW_STORAGE_KEY,
} from './wakeUp';

export const BACKUP_APP_ID = 'com.naamashrayalabs.bhajantracker';
export const BACKUP_SCHEMA_VERSION = 2;
export const BACKUP_PRE_IMPORT_SNAPSHOT_KEY =
  'bhakti_backup_pre_import_snapshot';

/** All localStorage keys included in a full local JSON backup. */
export const ALL_BACKUP_KEYS = [
  ENTRIES_STORAGE_KEY,
  TARGET_STORAGE_KEY,
  TARGET_HISTORY_STORAGE_KEY,
  MULTI_TARGETS_STORAGE_KEY,
  MULTI_TARGET_HISTORY_STORAGE_KEY,
  SELECTED_MANTRA_STORAGE_KEY,
  CUSTOM_MANTRA_STORAGE_KEY,
  MANTRA_ENTRIES_STORAGE_KEY,
  MANTRA_TARGET_STORAGE_KEY,
  MANTRA_TARGET_HISTORY_STORAGE_KEY,
  TIMER_SESSION_STORAGE_KEY,
  BRAHMACHARYA_DATES_STORAGE_KEY,
  WAKE_UP_ENTRIES_STORAGE_KEY,
  WAKE_UP_SESSION_STORAGE_KEY,
  WAKE_UP_WINDOW_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  'bhakti_language',
  'bhakti_theme',
  'bhakti_onboarding_complete',
  'bhakti_naam_jap_level',
  'bhakti_onboarding_practice',
  'bhakti_selected_guru',
  'bhakti_custom_guru_name',
  'bhakti_custom_sampradaya',
] as const;

export type BackupKey = (typeof ALL_BACKUP_KEYS)[number];

export interface BhajanBackupPayload {
  appId: typeof BACKUP_APP_ID;
  schemaVersion: number;
  exportedAt: string;
  data: Partial<Record<BackupKey, string>>;
}

export interface BackupSummary {
  naamEntries: number;
  mantraEntries: number;
  targetHistory: number;
  brahmacharyaDates: number;
  wakeUpEntries: number;
  keysCount: number;
}

export interface BackupValidationResult {
  ok: true;
  payload: BhajanBackupPayload;
  summary: BackupSummary;
}

export interface BackupValidationError {
  ok: false;
  error: string;
}

function safeJsonArrayLength(raw: string | undefined): number {
  if (!raw) return 0;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export function summarizeBackupPayload(
  payload: BhajanBackupPayload
): BackupSummary {
  return {
    naamEntries: safeJsonArrayLength(payload.data[ENTRIES_STORAGE_KEY]),
    mantraEntries: safeJsonArrayLength(payload.data[MANTRA_ENTRIES_STORAGE_KEY]),
    targetHistory:
      safeJsonArrayLength(payload.data[TARGET_HISTORY_STORAGE_KEY]) +
      safeJsonArrayLength(payload.data[MANTRA_TARGET_HISTORY_STORAGE_KEY]),
    brahmacharyaDates: safeJsonArrayLength(
      payload.data[BRAHMACHARYA_DATES_STORAGE_KEY]
    ),
    wakeUpEntries: safeJsonArrayLength(
      payload.data[WAKE_UP_ENTRIES_STORAGE_KEY]
    ),
    keysCount: Object.keys(payload.data).length,
  };
}

/** Build a versioned JSON backup snapshot of all existing bhakti_* keys. */
export function buildBackupPayload(): BhajanBackupPayload {
  const data: Partial<Record<BackupKey, string>> = {};
  if (typeof localStorage !== 'undefined') {
    for (const key of ALL_BACKUP_KEYS) {
      const val = localStorage.getItem(key);
      if (val !== null) {
        data[key] = val;
      }
    }
  }
  return {
    appId: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
}

/** Trigger a client-side JSON file download of the current local backup. */
export function downloadBackupJson(filenamePrefix = 'bhajan-tracker-backup'): BhajanBackupPayload {
  const payload = buildBackupPayload();
  const datePart = payload.exportedAt.slice(0, 10);
  const filename = `${filenamePrefix}-${datePart}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return payload;
}

/** Validate a raw JSON string before importing it into localStorage. */
export function parseAndValidateBackup(
  rawJson: string
): BackupValidationResult | BackupValidationError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup file format is invalid.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.appId !== BACKUP_APP_ID && obj.appId !== 'com.bhajantracker') {
    return { ok: false, error: 'This backup is not from Bhajan Tracker.' };
  }

  if (
    typeof obj.schemaVersion !== 'number' ||
    obj.schemaVersion < 1 ||
    obj.schemaVersion > BACKUP_SCHEMA_VERSION
  ) {
    return { ok: false, error: 'Unsupported backup schema version.' };
  }

  if (!obj.data || typeof obj.data !== 'object' || Array.isArray(obj.data)) {
    return { ok: false, error: 'Backup data section is missing or invalid.' };
  }

  const allowedSet = new Set<string>(ALL_BACKUP_KEYS);
  const rawData = obj.data as Record<string, unknown>;
  const cleanedData: Partial<Record<BackupKey, string>> = {};

  for (const [key, value] of Object.entries(rawData)) {
    if (!allowedSet.has(key)) continue;
    if (typeof value !== 'string') {
      return {
        ok: false,
        error: `Invalid value format for key "${key}".`,
      };
    }
    cleanedData[key as BackupKey] = value;
  }

  const payload: BhajanBackupPayload = {
    appId: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt:
      typeof obj.exportedAt === 'string'
        ? obj.exportedAt
        : new Date().toISOString(),
    data: cleanedData,
  };

  return {
    ok: true,
    payload,
    summary: summarizeBackupPayload(payload),
  };
}

function dispatchAllDataEvents(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event('bhakti-data-updated'));
  window.dispatchEvent(new Event(BHAKTI_SETTINGS_UPDATED_EVENT));
  window.dispatchEvent(new Event(BHAKTI_BRAHMACHARYA_UPDATED_EVENT));
  window.dispatchEvent(new Event(BHAKTI_WAKEUP_UPDATED_EVENT));
}

export function hasPreImportSnapshot(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(BACKUP_PRE_IMPORT_SNAPSHOT_KEY) !== null;
  } catch {
    return false;
  }
}

/**
 * Save a pre-import safety snapshot, write validated backup keys,
 * and notify all app listeners.
 */
export function applyBackupImport(payload: BhajanBackupPayload): BackupSummary {
  const snapshot = buildBackupPayload();
  localStorage.setItem(
    BACKUP_PRE_IMPORT_SNAPSHOT_KEY,
    JSON.stringify(snapshot)
  );

  for (const key of ALL_BACKUP_KEYS) {
    const incoming = payload.data[key];
    if (typeof incoming === 'string') {
      localStorage.setItem(key, incoming);
    } else {
      localStorage.removeItem(key);
    }
  }

  dispatchAllDataEvents();
  return summarizeBackupPayload(payload);
}

/** Revert to the pre-import safety snapshot if one exists. */
export function revertLastBackupImport(): boolean {
  try {
    const raw = localStorage.getItem(BACKUP_PRE_IMPORT_SNAPSHOT_KEY);
    if (!raw) return false;
    const result = parseAndValidateBackup(raw);
    if (!result.ok) return false;

    for (const key of ALL_BACKUP_KEYS) {
      const prev = result.payload.data[key];
      if (typeof prev === 'string') {
        localStorage.setItem(key, prev);
      } else {
        localStorage.removeItem(key);
      }
    }

    localStorage.removeItem(BACKUP_PRE_IMPORT_SNAPSHOT_KEY);
    dispatchAllDataEvents();
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Centralized Guru & Onboarding Persistence Helpers (future sync-safe layer)
// ---------------------------------------------------------------------------

export function saveGuruSelection(
  guruId: string,
  customName?: string,
  customSampradaya?: string
): void {
  try {
    localStorage.setItem('bhakti_selected_guru', guruId);
    if (guruId === 'other') {
      localStorage.setItem('bhakti_custom_guru_name', (customName ?? '').trim());
      localStorage.setItem(
        'bhakti_custom_sampradaya',
        (customSampradaya ?? '').trim()
      );
    }
  } catch {
    // Ignore storage errors
  }
}

export function markOnboardingComplete(): void {
  try {
    localStorage.setItem('bhakti_onboarding_complete', 'true');
  } catch {
    // Ignore storage errors
  }
}

export function saveNaamJapLevel(level: string): void {
  try {
    localStorage.setItem('bhakti_naam_jap_level', level);
  } catch {
    // Ignore storage errors
  }
}

export function saveOnboardingPractice(rawJson: string): void {
  try {
    localStorage.setItem('bhakti_onboarding_practice', rawJson);
  } catch {
    // Ignore storage errors
  }
}
