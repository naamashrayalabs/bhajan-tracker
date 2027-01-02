import { getLocalDateString } from './sadhana';
import { TimerMode, TimerSession } from './types';

export const TIMER_SESSION_STORAGE_KEY = 'bhakti_timer_session';

/** Sessions under 30 seconds return nothing to save. */
export const MIN_TIMER_SAVE_MS = 30_000;

export interface FinishTimerResult {
  minutes: number;
  startDate: string;
}

function getStorage(): Storage | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
  } catch {
    // Ignore environments without localStorage access
  }
  return null;
}

/**
 * Load the single active or paused timer session from bhakti_timer_session.
 * Returns null if none exists or stored data is invalid.
 */
export function loadTimerSession(): TimerSession | null {
  const storage = getStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(TIMER_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    if (parsed.mode !== 'stopwatch' && parsed.mode !== 'countdown') return null;
    if (typeof parsed.startedAt !== 'number' || !Number.isFinite(parsed.startedAt)) {
      return null;
    }
    if (
      typeof parsed.accumulatedMs !== 'number' ||
      !Number.isFinite(parsed.accumulatedMs) ||
      parsed.accumulatedMs < 0
    ) {
      return null;
    }
    if (
      parsed.pausedAt !== null &&
      (typeof parsed.pausedAt !== 'number' || !Number.isFinite(parsed.pausedAt))
    ) {
      return null;
    }
    if (typeof parsed.startDate !== 'string' || !parsed.startDate) return null;

    if (parsed.mode === 'countdown') {
      if (
        typeof parsed.targetMs !== 'number' ||
        !Number.isFinite(parsed.targetMs) ||
        parsed.targetMs <= 0
      ) {
        return null;
      }
    }

    return {
      mode: parsed.mode,
      startedAt: parsed.startedAt,
      accumulatedMs: parsed.accumulatedMs,
      pausedAt: parsed.pausedAt,
      ...(typeof parsed.targetMs === 'number' ? { targetMs: parsed.targetMs } : {}),
      startDate: parsed.startDate,
    };
  } catch {
    return null;
  }
}

/** Save the active or paused timer session to bhakti_timer_session. */
export function saveTimerSession(session: TimerSession): void {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(TIMER_SESSION_STORAGE_KEY, JSON.stringify(session));
}

/** Remove bhakti_timer_session once saved or explicitly cleared. */
export function clearTimerSession(): void {
  const storage = getStorage();
  if (!storage) return;
  storage.removeItem(TIMER_SESSION_STORAGE_KEY);
}

/**
 * Start and persist a new timer session anchored to the local start calendar date.
 * - For countdown mode, targetMs specifies the goal length in milliseconds.
 */
export function startTimer(
  mode: TimerMode,
  targetMs?: number,
  now: Date = new Date()
): TimerSession {
  const nowMs = now.getTime();
  const normalizedTargetMs =
    mode === 'countdown'
      ? Math.max(60_000, Math.round(targetMs ?? 10 * 60_000))
      : undefined;

  const session: TimerSession = {
    mode,
    startedAt: nowMs,
    accumulatedMs: 0,
    pausedAt: null,
    ...(normalizedTargetMs !== undefined ? { targetMs: normalizedTargetMs } : {}),
    startDate: getLocalDateString(now),
  };

  saveTimerSession(session);
  return session;
}

/**
 * Pause the currently running timer, folding elapsed running time into accumulatedMs.
 * Uses Math.max(0, ...) so backwards system-clock changes cannot subtract accumulated time.
 */
export function pauseTimer(nowMs: number = Date.now()): TimerSession | null {
  const current = loadTimerSession();
  if (!current) return null;
  if (current.pausedAt !== null) return current;

  const deltaMs = Math.max(0, nowMs - current.startedAt);
  const updated: TimerSession = {
    ...current,
    accumulatedMs: current.accumulatedMs + deltaMs,
    pausedAt: nowMs,
  };

  saveTimerSession(updated);
  return updated;
}

/**
 * Resume a paused timer from its new startedAt timestamp without altering startDate.
 */
export function resumeTimer(nowMs: number = Date.now()): TimerSession | null {
  const current = loadTimerSession();
  if (!current) return null;
  if (current.pausedAt === null) return current;

  const updated: TimerSession = {
    ...current,
    startedAt: nowMs,
    pausedAt: null,
  };

  saveTimerSession(updated);
  return updated;
}

/**
 * Calculate total elapsed milliseconds purely from saved timestamps.
 * - When paused, returns accumulatedMs.
 * - When running, returns accumulatedMs + max(0, nowMs - startedAt).
 */
export function elapsedMs(
  session: TimerSession | null = loadTimerSession(),
  nowMs: number = Date.now()
): number {
  if (!session) return 0;
  if (session.pausedAt !== null) {
    return session.accumulatedMs;
  }
  const runningDelta = Math.max(0, nowMs - session.startedAt);
  return session.accumulatedMs + runningDelta;
}

/**
 * Calculate remaining milliseconds for a countdown timer.
 * - Positive before reaching targetMs.
 * - 0 exactly at targetMs.
 * - Negative when running past zero (overrun).
 * Returns 0 for stopwatch or missing session.
 */
export function remainingMs(
  session: TimerSession | null = loadTimerSession(),
  nowMs: number = Date.now()
): number {
  if (!session || session.mode !== 'countdown' || typeof session.targetMs !== 'number') {
    return 0;
  }
  return session.targetMs - elapsedMs(session, nowMs);
}

/**
 * Compute the saveable summary { minutes, startDate } from the timer session.
 * - Rounds elapsed time to the nearest whole minute (1m29s -> 1, 1m30s -> 2).
 * - Returns null when under 30 seconds (nothing to save).
 * - Keeps bhakti_timer_session stored until the caller explicitly saves or clears it.
 */
export function finishTimer(
  session: TimerSession | null = loadTimerSession(),
  nowMs: number = Date.now()
): FinishTimerResult | null {
  if (!session) return null;
  const totalElapsedMs = elapsedMs(session, nowMs);
  if (totalElapsedMs < MIN_TIMER_SAVE_MS) {
    return null;
  }

  return {
    minutes: Math.round(totalElapsedMs / 60_000),
    startDate: session.startDate,
  };
}

/**
 * Format elapsed milliseconds cleanly as HH:MM:SS (hours included) for stopwatch
 * or MM:SS (switching to HH:MM:SS once >= 1 hour).
 */
export function formatClockMs(ms: number, alwaysShowHours: boolean = true): string {
  const totalSeconds = Math.max(0, Math.floor(Math.abs(ms) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  if (alwaysShowHours || hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Format countdown remaining milliseconds:
 * - While > 0: counts up cleanly using ceiling seconds so 10:00 hits 00:00 right at target.
 * - Once <= 0 (overrun): returns "+M:SS" or "+H:MM:SS".
 */
export function formatCountdownMs(remMs: number): string {
  if (remMs > 0) {
    const totalSeconds = Math.ceil(remMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    if (hours > 0) {
      return `${hours}:${pad(minutes)}:${pad(seconds)}`;
    }
    return `${pad(minutes)}:${pad(seconds)}`;
  }

  const overrunSeconds = Math.floor(Math.abs(remMs) / 1000);
  if (overrunSeconds === 0) {
    return '00:00';
  }
  const hours = Math.floor(overrunSeconds / 3600);
  const minutes = Math.floor((overrunSeconds % 3600) / 60);
  const seconds = overrunSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `+${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `+${minutes}:${pad(seconds)}`;
}
