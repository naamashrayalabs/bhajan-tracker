import {
  buildBackupPayload,
  BACKUP_PRE_IMPORT_SNAPSHOT_KEY,
  hasPreImportSnapshot,
} from './backup';
import {
  BHAKTI_BRAHMACHARYA_UPDATED_EVENT,
  loadBrahmacharyaDates,
  saveBrahmacharyaDates,
} from './brahmacharya';
import {
  loadMantraEntries,
  loadMantraTarget,
  loadMantraTargetHistory,
  saveMantraEntries,
  saveMantraTarget,
  saveMantraTargetHistory,
} from './mantraPractice';
import {
  loadCustomMantra,
  loadEntries,
  loadSelectedMantraId,
  loadTarget,
  loadTargetHistory,
  saveCustomMantra,
  saveEntries,
  saveSelectedMantraId,
  saveTarget,
  saveTargetHistory,
} from './sadhana';
import {
  BHAKTI_SETTINGS_UPDATED_EVENT,
  loadAppSettings,
  updateAppSettings,
} from './settings';
import {
  deleteAccountDataAndSignOut,
  isSupabaseConfigured,
  supabase,
} from './supabase';
import { BhaktiEntry, SadhanaTarget, TargetHistoryItem } from './types';
import {
  BHAKTI_WAKEUP_UPDATED_EVENT,
  loadWakeUpEntries,
  loadWakeUpWindow,
  saveWakeUpEntries,
  saveWakeUpWindow,
  WakeUpEntry,
  WakeUpWindow,
} from './wakeUp';

export const SYNC_ENABLED_KEY = 'bhakti_cloud_sync_enabled';
export const SYNC_LAST_SYNCED_KEY = 'bhakti_cloud_last_synced_at';
export const SYNC_DIRTY_TABLES_KEY = 'bhakti_cloud_sync_dirty_tables';
export const SYNC_ERROR_KEY = 'bhakti_cloud_sync_error';
export const BHAKTI_SYNC_UPDATED_EVENT = 'bhakti-sync-updated';

export type SyncTableName =
  | 'entries'
  | 'mantra_entries'
  | 'target_history'
  | 'brahmacharya_days'
  | 'wakeup_entries'
  | 'settings'
  | 'profiles';

const ALL_SYNC_TABLES: readonly SyncTableName[] = [
  'entries',
  'mantra_entries',
  'target_history',
  'brahmacharya_days',
  'wakeup_entries',
  'settings',
  'profiles',
];

const DEBOUNCE_SYNC_MS = 8_000;
const PERIODIC_SYNC_MS = 5 * 60_000;

let syncInFlight = false;
let syncPaused = false;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let suppressDirtyEvents = false;

export interface SyncMergeSummary {
  entriesMerged: number;
  mantraEntriesMerged: number;
  targetsMerged: number;
  brahmacharyaMerged: number;
  wakeUpMerged: number;
  syncedAt: string;
}

export interface CloudSyncStatus {
  enabled: boolean;
  syncing: boolean;
  paused: boolean;
  lastSyncedAt: string | null;
  error: string | null;
  dirtyTables: SyncTableName[];
}

function emitSyncUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(BHAKTI_SYNC_UPDATED_EVENT));
  }
}

export function isCloudSyncEnabled(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(SYNC_ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setCloudSyncEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SYNC_ENABLED_KEY, enabled ? 'true' : 'false');
    if (enabled) {
      syncPaused = false;
      localStorage.removeItem(SYNC_ERROR_KEY);
    } else if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    emitSyncUpdated();
  } catch {
    // Ignore storage errors
  }
}

export function getLastSyncedAt(): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(SYNC_LAST_SYNCED_KEY);
  } catch {
    return null;
  }
}

function setLastSyncedAt(iso: string): void {
  try {
    localStorage.setItem(SYNC_LAST_SYNCED_KEY, iso);
    emitSyncUpdated();
  } catch {
    // Ignore storage errors
  }
}

export function getSyncError(): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(SYNC_ERROR_KEY);
  } catch {
    return null;
  }
}

function setSyncError(message: string | null): void {
  try {
    if (message) {
      localStorage.setItem(SYNC_ERROR_KEY, message);
    } else {
      localStorage.removeItem(SYNC_ERROR_KEY);
    }
    emitSyncUpdated();
  } catch {
    // Ignore storage errors
  }
}

export function getDirtyTables(): SyncTableName[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(SYNC_DIRTY_TABLES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = new Set<string>(ALL_SYNC_TABLES);
    return parsed.filter((t): t is SyncTableName => typeof t === 'string' && valid.has(t));
  } catch {
    return [];
  }
}

function setDirtyTables(tables: SyncTableName[]): void {
  try {
    const unique = Array.from(new Set(tables));
    if (unique.length === 0) {
      localStorage.removeItem(SYNC_DIRTY_TABLES_KEY);
    } else {
      localStorage.setItem(SYNC_DIRTY_TABLES_KEY, JSON.stringify(unique));
    }
    emitSyncUpdated();
  } catch {
    // Ignore storage errors
  }
}

export function markSyncDirty(tables: SyncTableName[]): void {
  if (suppressDirtyEvents) return;
  const current = new Set<SyncTableName>(getDirtyTables());
  for (const t of tables) current.add(t);
  setDirtyTables(Array.from(current));
}

export function getCloudSyncStatus(): CloudSyncStatus {
  return {
    enabled: isCloudSyncEnabled(),
    syncing: syncInFlight,
    paused: syncPaused,
    lastSyncedAt: getLastSyncedAt(),
    error: getSyncError(),
    dirtyTables: getDirtyTables(),
  };
}

export function resumeCloudSync(): void {
  syncPaused = false;
  setSyncError(null);
  emitSyncUpdated();
}

function toUuidOrStableId(rawId: string | undefined): string {
  const uuidRe =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (rawId && uuidRe.test(rawId)) return rawId;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return '00000000-0000-4000-8000-000000000000';
}

function pickNewerIso(a?: string, b?: string): number {
  const ta = a ? Date.parse(a) : 0;
  const tb = b ? Date.parse(b) : 0;
  if (Number.isNaN(ta) && Number.isNaN(tb)) return 0;
  if (Number.isNaN(ta)) return -1;
  if (Number.isNaN(tb)) return 1;
  return ta - tb;
}

function isAuthOrQuotaError(err: unknown): { pause: boolean; message: string } {
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message)
        : 'Could not complete cloud sync.';
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;
  const lower = msg.toLowerCase();
  if (
    status === 401 ||
    status === 403 ||
    lower.includes('jwt') ||
    lower.includes('not authenticated') ||
    lower.includes('unauthorized')
  ) {
    return {
      pause: true,
      message: 'Cloud sync paused: session expired. Please sign in again.',
    };
  }
  if (status === 429 || lower.includes('quota') || lower.includes('rate limit')) {
    return {
      pause: true,
      message: 'Cloud sync paused due to quota/rate limit. Try again later.',
    };
  }
  return { pause: false, message: msg };
}

function hasAnyLocalData(): boolean {
  return (
    loadEntries().length > 0 ||
    loadMantraEntries().length > 0 ||
    loadBrahmacharyaDates().length > 0 ||
    loadWakeUpEntries().length > 0 ||
    loadTargetHistory().length > 0 ||
    loadMantraTargetHistory().length > 0
  );
}

/**
 * Union-merge BhaktiEntry arrays by id.
 * Tombstone rule: a record with deletedAt beats an older edit.
 */
function mergeEntriesById(
  local: BhaktiEntry[],
  remote: Array<{
    id: string;
    local_date: string;
    method: BhaktiEntry['method'];
    category?: BhaktiEntry['category'] | null;
    source?: BhaktiEntry['source'] | null;
    value: number;
    chants?: number | null;
    created_at: string;
    updated_at: string;
    deleted_at?: string | null;
  }>
): BhaktiEntry[] {
  const map = new Map<string, BhaktiEntry>();

  for (const item of local) {
    map.set(item.id, { ...item });
  }

  for (const r of remote) {
    const mapped: BhaktiEntry = {
      id: r.id,
      date: r.local_date,
      method: r.method,
      ...(r.category ? { category: r.category } : {}),
      ...(r.source ? { source: r.source } : {}),
      value: Number(r.value),
      ...(typeof r.chants === 'number' ? { chants: Number(r.chants) } : {}),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      ...(r.deleted_at ? { deletedAt: r.deleted_at } : {}),
    };

    const existing = map.get(r.id);
    if (!existing) {
      map.set(r.id, mapped);
      continue;
    }

    const existingTime = existing.deletedAt || existing.updatedAt || existing.createdAt;
    const remoteTime = mapped.deletedAt || mapped.updatedAt || mapped.createdAt;

    if (pickNewerIso(remoteTime, existingTime) >= 0) {
      map.set(r.id, mapped);
    }
  }

  return Array.from(map.values()).filter((e) => !e.deletedAt);
}

function dispatchLocalRefreshEvents(): void {
  if (typeof window === 'undefined') return;
  suppressDirtyEvents = true;
  try {
    window.dispatchEvent(new Event('bhakti-data-updated'));
    window.dispatchEvent(new Event(BHAKTI_SETTINGS_UPDATED_EVENT));
    window.dispatchEvent(new Event(BHAKTI_BRAHMACHARYA_UPDATED_EVENT));
    window.dispatchEvent(new Event(BHAKTI_WAKEUP_UPDATED_EVENT));
  } finally {
    suppressDirtyEvents = false;
  }
}

/**
 * Opt-in batch union-merge & sync across all tables.
 * Skips silently if unconfigured, signed out, sync disabled, offline, paused, or already running.
 */
export async function syncWithCloud(options?: {
  savePreMergeSnapshot?: boolean;
  force?: boolean;
}): Promise<{ ok: true; summary: SyncMergeSummary } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Cloud sync is not configured.' };
  }

  if (!isCloudSyncEnabled()) {
    return { ok: false, error: 'Cloud sync is turned off.' };
  }

  if (syncPaused && !options?.force) {
    return { ok: false, error: getSyncError() ?? 'Cloud sync is paused.' };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, error: 'Offline — changes queued for next reconnect.' };
  }

  if (syncInFlight) {
    return { ok: false, error: 'Sync already in progress.' };
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) {
    return { ok: false, error: 'Please sign in to sync your data.' };
  }

  syncInFlight = true;
  if (options?.force) {
    syncPaused = false;
  }
  setSyncError(null);
  emitSyncUpdated();

  const uid = userData.user.id;
  const nowIso = new Date().toISOString();
  const lastSyncedIso = getLastSyncedAt();
  const dirtySet = new Set<SyncTableName>(getDirtyTables());

  // Save pre-merge safety snapshot on first sign-in / merge if local data exists
  if (options?.savePreMergeSnapshot && hasAnyLocalData() && !hasPreImportSnapshot()) {
    try {
      const snapshot = buildBackupPayload();
      localStorage.setItem(
        BACKUP_PRE_IMPORT_SNAPSHOT_KEY,
        JSON.stringify(snapshot)
      );
    } catch {
      // Non-blocking snapshot fallback
    }
  }

  try {
    // 1. Fetch remote tables in parallel (batch pull)
    const [
      remoteEntriesRes,
      remoteMantraRes,
      remoteTargetsRes,
      remoteBrahmaRes,
      remoteWakeRes,
      remoteSettingsRes,
    ] = await Promise.all([
      supabase.from('entries').select('*').eq('user_id', uid),
      supabase.from('mantra_entries').select('*').eq('user_id', uid),
      supabase.from('target_history').select('*').eq('user_id', uid),
      supabase.from('brahmacharya_days').select('*').eq('user_id', uid),
      supabase.from('wakeup_entries').select('*').eq('user_id', uid),
      supabase.from('settings').select('*').eq('user_id', uid).maybeSingle(),
    ]);

    if (remoteEntriesRes.error) throw remoteEntriesRes.error;
    if (remoteMantraRes.error) throw remoteMantraRes.error;
    if (remoteTargetsRes.error) throw remoteTargetsRes.error;
    if (remoteBrahmaRes.error) throw remoteBrahmaRes.error;
    if (remoteWakeRes.error) throw remoteWakeRes.error;
    if (remoteSettingsRes.error) throw remoteSettingsRes.error;

    suppressDirtyEvents = true;

    // 2. Merge Naam entries (UUID + deleted_at tombstone + newest updated_at)
    const mergedEntries = mergeEntriesById(
      loadEntries(),
      remoteEntriesRes.data ?? []
    );
    saveEntries(mergedEntries);
    if (mergedEntries.length > 0 && (dirtySet.has('entries') || !lastSyncedIso || options?.force)) {
      const rows = mergedEntries.map((e) => ({
        id: toUuidOrStableId(e.id),
        user_id: uid,
        local_date: e.date,
        method: e.method,
        category: e.category ?? null,
        source: e.source ?? null,
        value: e.value,
        chants: e.chants ?? null,
        created_at: e.createdAt || nowIso,
        updated_at: e.updatedAt || e.createdAt || nowIso,
        deleted_at: e.deletedAt ?? null,
      }));
      const { error } = await supabase.from('entries').upsert(rows, { onConflict: 'id' });
      if (error) throw error;
    }

    // 3. Merge Mantra entries
    const mergedMantra = mergeEntriesById(
      loadMantraEntries(),
      remoteMantraRes.data ?? []
    );
    saveMantraEntries(mergedMantra);
    if (mergedMantra.length > 0 && (dirtySet.has('mantra_entries') || !lastSyncedIso || options?.force)) {
      const rows = mergedMantra.map((e) => ({
        id: toUuidOrStableId(e.id),
        user_id: uid,
        local_date: e.date,
        method: e.method,
        category: e.category ?? null,
        source: e.source ?? null,
        value: e.value,
        chants: e.chants ?? null,
        created_at: e.createdAt || nowIso,
        updated_at: e.updatedAt || e.createdAt || nowIso,
        deleted_at: e.deletedAt ?? null,
      }));
      const { error } = await supabase
        .from('mantra_entries')
        .upsert(rows, { onConflict: 'id' });
      if (error) throw error;
    }

    // 4. Merge Target history by effective date (practice, start_date)
    const mergeTargets = (
      practice: 'naam' | 'mantra',
      localItems: TargetHistoryItem[]
    ): TargetHistoryItem[] => {
      const map = new Map<string, TargetHistoryItem>();
      for (const item of localItems) {
        map.set(item.startDate, item);
      }
      for (const r of remoteTargetsRes.data ?? []) {
        if (r.practice !== practice) continue;
        const remoteItem: TargetHistoryItem = {
          id: r.id,
          startDate: r.start_date,
          target: { unit: r.unit, value: Number(r.value) },
          updatedAt: r.updated_at,
          ...(r.deleted_at ? { deletedAt: r.deleted_at } : {}),
        };
        const existing = map.get(r.start_date);
        const existingTime = existing?.deletedAt || existing?.updatedAt || '';
        const remoteTime = remoteItem.deletedAt || remoteItem.updatedAt || '';
        if (!existing || pickNewerIso(remoteTime, existingTime) >= 0) {
          map.set(r.start_date, remoteItem);
        }
      }
      return Array.from(map.values())
        .filter((t) => !t.deletedAt)
        .sort((a, b) => a.startDate.localeCompare(b.startDate));
    };

    const mergedNaamTargets = mergeTargets('naam', loadTargetHistory());
    const mergedMantraTargets = mergeTargets('mantra', loadMantraTargetHistory());
    saveTargetHistory(mergedNaamTargets);
    saveMantraTargetHistory(mergedMantraTargets);

    if (dirtySet.has('target_history') || !lastSyncedIso || options?.force) {
      const targetRows = [
        ...mergedNaamTargets.map((t) => ({
          user_id: uid,
          practice: 'naam',
          start_date: t.startDate,
          unit: t.target.unit,
          value: t.target.value,
          updated_at: t.updatedAt || nowIso,
          deleted_at: t.deletedAt ?? null,
        })),
        ...mergedMantraTargets.map((t) => ({
          user_id: uid,
          practice: 'mantra',
          start_date: t.startDate,
          unit: t.target.unit,
          value: t.target.value,
          updated_at: t.updatedAt || nowIso,
          deleted_at: t.deletedAt ?? null,
        })),
      ];
      if (targetRows.length > 0) {
        const { error } = await supabase
          .from('target_history')
          .upsert(targetRows, { onConflict: 'user_id,practice,start_date' });
        if (error) throw error;
      }
    }

    // 5. Merge Brahmacharya days (same union-merge model as other habit tables)
    const brahmaSet = new Set<string>(loadBrahmacharyaDates());
    for (const r of remoteBrahmaRes.data ?? []) {
      if (r.deleted_at) {
        brahmaSet.delete(r.local_date);
      } else {
        brahmaSet.add(r.local_date);
      }
    }
    const mergedBrahma = Array.from(brahmaSet).sort();
    saveBrahmacharyaDates(mergedBrahma);
    if (mergedBrahma.length > 0 && (dirtySet.has('brahmacharya_days') || !lastSyncedIso || options?.force)) {
      const { error } = await supabase.from('brahmacharya_days').upsert(
        mergedBrahma.map((dateStr) => ({
          user_id: uid,
          local_date: dateStr,
          updated_at: nowIso,
          deleted_at: null,
        })),
        { onConflict: 'user_id,local_date' }
      );
      if (error) throw error;
    }

    // 6. Merge Wake Up entries by local_date (newest updated_at / deleted_at wins)
    const wakeMap = new Map<string, WakeUpEntry>();
    for (const e of loadWakeUpEntries()) {
      wakeMap.set(e.date, e);
    }
    for (const r of remoteWakeRes.data ?? []) {
      const mapped: WakeUpEntry = {
        id: r.id,
        date: r.local_date,
        wakeTime: r.wake_time,
        ...(r.bed_time ? { bedTime: r.bed_time } : {}),
        ...(r.is_night_vigil ? { isNightVigil: true } : {}),
        ...(typeof r.tz_offset_minutes === 'number'
          ? { tzOffsetMinutes: r.tz_offset_minutes }
          : {}),
        updatedAt: r.updated_at,
        ...(r.deleted_at ? { deletedAt: r.deleted_at } : {}),
      };
      const existing = wakeMap.get(r.local_date);
      const existingTime = existing?.deletedAt || existing?.updatedAt || '';
      const remoteTime = mapped.deletedAt || mapped.updatedAt || '';
      if (!existing || pickNewerIso(remoteTime, existingTime) >= 0) {
        wakeMap.set(r.local_date, mapped);
      }
    }
    const mergedWake = Array.from(wakeMap.values()).filter((w) => !w.deletedAt);
    saveWakeUpEntries(mergedWake);
    if (mergedWake.length > 0 && (dirtySet.has('wakeup_entries') || !lastSyncedIso || options?.force)) {
      const { error } = await supabase.from('wakeup_entries').upsert(
        mergedWake.map((w) => ({
          user_id: uid,
          local_date: w.date,
          wake_time: w.wakeTime,
          bed_time: w.bedTime ?? null,
          is_night_vigil: Boolean(w.isNightVigil),
          tz_offset_minutes: w.tzOffsetMinutes ?? null,
          updated_at: w.updatedAt || nowIso,
          deleted_at: w.deletedAt ?? null,
        })),
        { onConflict: 'user_id,local_date' }
      );
      if (error) throw error;
    }

    // 7. Per-field settings merge (remote wins when newer & local settings not dirty)
    const remoteSettings = remoteSettingsRes.data;
    const remoteSettingsNewer =
      remoteSettings?.updated_at &&
      pickNewerIso(remoteSettings.updated_at, lastSyncedIso ?? undefined) > 0;
    if (remoteSettings && remoteSettingsNewer && !dirtySet.has('settings')) {
      const remotePayload = (remoteSettings.payload ?? {}) as Record<string, unknown>;
      const { naamTarget, mantraTarget, ...restSettings } = remotePayload;
      if (Object.keys(restSettings).length > 0) {
        updateAppSettings(restSettings as Partial<ReturnType<typeof loadAppSettings>>);
      }
      if (naamTarget && typeof naamTarget === 'object') {
        saveTarget(naamTarget as SadhanaTarget);
      }
      if (mantraTarget && typeof mantraTarget === 'object') {
        saveMantraTarget(mantraTarget as SadhanaTarget);
      }
      if (typeof remoteSettings.selected_mantra_id === 'string') {
        saveSelectedMantraId(remoteSettings.selected_mantra_id);
      }
      if (typeof remoteSettings.custom_mantra === 'string') {
        saveCustomMantra(remoteSettings.custom_mantra);
      }
      if (remoteSettings.wakeup_window && typeof remoteSettings.wakeup_window === 'object') {
        saveWakeUpWindow(remoteSettings.wakeup_window as WakeUpWindow);
      }
    } else if (dirtySet.has('settings') || !lastSyncedIso || options?.force) {
      const { error } = await supabase.from('settings').upsert(
        {
          user_id: uid,
          payload: {
            ...loadAppSettings(),
            naamTarget: loadTarget(),
            mantraTarget: loadMantraTarget(),
          },
          selected_mantra_id: loadSelectedMantraId(),
          custom_mantra: loadCustomMantra(),
          wakeup_window: loadWakeUpWindow(),
          updated_at: nowIso,
          deleted_at: null,
        },
        { onConflict: 'user_id' }
      );
      if (error) throw error;
    }

    // 8. Push profile metadata when dirty or on initial merge
    if (dirtySet.has('profiles') || !lastSyncedIso || options?.force) {
      const { error } = await supabase.from('profiles').upsert(
        {
          user_id: uid,
          selected_guru: localStorage.getItem('bhakti_selected_guru'),
          custom_guru_name: localStorage.getItem('bhakti_custom_guru_name'),
          custom_sampradaya: localStorage.getItem('bhakti_custom_sampradaya'),
          onboarding_complete:
            localStorage.getItem('bhakti_onboarding_complete') === 'true',
          naam_jap_level: localStorage.getItem('bhakti_naam_jap_level'),
          updated_at: nowIso,
          deleted_at: null,
        },
        { onConflict: 'user_id' }
      );
      if (error) throw error;
    }

    setDirtyTables([]);
    setLastSyncedAt(nowIso);
    dispatchLocalRefreshEvents();

    return {
      ok: true,
      summary: {
        entriesMerged: mergedEntries.length,
        mantraEntriesMerged: mergedMantra.length,
        targetsMerged: mergedNaamTargets.length + mergedMantraTargets.length,
        brahmacharyaMerged: mergedBrahma.length,
        wakeUpMerged: mergedWake.length,
        syncedAt: nowIso,
      },
    };
  } catch (err) {
    const classified = isAuthOrQuotaError(err);
    if (classified.pause) {
      syncPaused = true;
    }
    setSyncError(classified.message);
    return { ok: false, error: classified.message };
  } finally {
    suppressDirtyEvents = false;
    syncInFlight = false;
    emitSyncUpdated();
  }
}

export function scheduleDebouncedSync(delayMs = DEBOUNCE_SYNC_MS): void {
  if (!isSupabaseConfigured || !isCloudSyncEnabled() || syncPaused) return;
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void syncWithCloud();
  }, delayMs);
}

/**
 * Start lifecycle triggers for batch sync:
 * - debounced after local saves (never per tap)
 * - app resume / foreground (visibilitychange)
 * - network reconnect (online)
 * - periodic interval (every 5 minutes)
 */
export function startCloudSyncLifecycle(): () => void {
  if (typeof window === 'undefined' || !isSupabaseConfigured) {
    return () => {};
  }

  const onDataUpdated = () => {
    markSyncDirty(['entries', 'mantra_entries', 'target_history', 'profiles']);
    scheduleDebouncedSync();
  };
  const onSettingsUpdated = () => {
    markSyncDirty(['settings', 'profiles']);
    scheduleDebouncedSync();
  };
  const onBrahmacharyaUpdated = () => {
    markSyncDirty(['brahmacharya_days']);
    scheduleDebouncedSync();
  };
  const onWakeUpUpdated = () => {
    markSyncDirty(['wakeup_entries', 'settings']);
    scheduleDebouncedSync();
  };
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible' && isCloudSyncEnabled() && !syncPaused) {
      void syncWithCloud();
    }
  };
  const onOnline = () => {
    if (isCloudSyncEnabled() && !syncPaused) {
      void syncWithCloud();
    }
  };

  window.addEventListener('bhakti-data-updated', onDataUpdated);
  window.addEventListener(BHAKTI_SETTINGS_UPDATED_EVENT, onSettingsUpdated);
  window.addEventListener(BHAKTI_BRAHMACHARYA_UPDATED_EVENT, onBrahmacharyaUpdated);
  window.addEventListener(BHAKTI_WAKEUP_UPDATED_EVENT, onWakeUpUpdated);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('online', onOnline);

  const intervalId = window.setInterval(() => {
    if (isCloudSyncEnabled() && !syncPaused && getDirtyTables().length > 0) {
      void syncWithCloud();
    }
  }, PERIODIC_SYNC_MS);

  return () => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    window.clearInterval(intervalId);
    window.removeEventListener('bhakti-data-updated', onDataUpdated);
    window.removeEventListener(BHAKTI_SETTINGS_UPDATED_EVENT, onSettingsUpdated);
    window.removeEventListener(BHAKTI_BRAHMACHARYA_UPDATED_EVENT, onBrahmacharyaUpdated);
    window.removeEventListener(BHAKTI_WAKEUP_UPDATED_EVENT, onWakeUpUpdated);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('online', onOnline);
  };
}

/**
 * Single-transaction cloud data deletion + sign out, clearing cloud-sync session state
 * while keeping local-only guest readiness intact.
 */
export async function deleteCloudAccountData(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Cloud sync is not configured.' };
  }
  const res = await deleteAccountDataAndSignOut();
  if (!('ok' in res) || !res.ok) {
    return res;
  }
  syncPaused = false;
  setCloudSyncEnabled(false);
  setDirtyTables([]);
  setSyncError(null);
  try {
    localStorage.removeItem(SYNC_LAST_SYNCED_KEY);
  } catch {
    // Ignore storage errors
  }
  emitSyncUpdated();
  return { ok: true };
}
