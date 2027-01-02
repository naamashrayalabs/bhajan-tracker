import {
  getLocalDateString,
  loadEntries,
  loadTarget,
  progressToday,
} from './sadhana';
import { loadMantraEntries } from './mantraPractice';
import { PracticeKind, SadhanaTarget } from './types';

export const SETTINGS_STORAGE_KEY = 'bhakti_settings';
export const BHAKTI_SETTINGS_UPDATED_EVENT = 'bhakti-settings-updated';

export type ThemePreference = 'light' | 'dark' | 'system';
export type AppLanguage = 'en' | 'hi';
export type WeekStartDay = 'monday' | 'sunday';
export type MaalaPauseMode = 'off' | 'short' | 'long';
export type KeepChantingInterval = '30m' | '1h' | '2h' | 'custom';

export type NaamJapReminderFrequency =
  | '30m'
  | '1h'
  | '2h'
  | '3h'
  | '4h'
  | 'custom';
export type NaamJapReminderSound =
  | 'tune1'
  | 'tune2'
  | 'tune3'
  | 'tune4'
  | 'tune5'
  | 'silent';
export type ReminderWeekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export const ALL_REMINDER_WEEKDAYS: readonly ReminderWeekday[] = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
];

export const DEFAULT_CHECKIN_TITLE = 'Time for your daily sadhana 🙏';
export const DEFAULT_CHECKIN_MESSAGE =
  'Pause for a quiet moment with your daily practice whenever you feel ready.';

export interface PracticeReminderSchedule {
  enabled: boolean;
  time: string;
  days: ReminderWeekday[];
  title: string;
  message: string;
}

export interface ReminderSettings {
  masterEnabled: boolean;
  quietHoursEnabled: boolean;
  quietStart: string;
  quietEnd: string;
  sound: NaamJapReminderSound;
  vibrationEnabled: boolean;
  naamJapTarget: PracticeReminderSchedule;
  naamJapNudges: {
    enabled: boolean;
    interval: KeepChantingInterval;
    windowStart: string;
    windowEnd: string;
    dailyCap: number;
    pausedDate: string | null;
  };
  mantraDaily: PracticeReminderSchedule;
  brahmacharyaDaily: PracticeReminderSchedule;
  wakeUpDaily: PracticeReminderSchedule;
}

export interface AppSettings {
  language: AppLanguage;
  displayName: string;
  themePreference: ThemePreference;
  alwaysReduceMotion: boolean;
  tactileFeedback: boolean;
  weekStart: WeekStartDay;
  keepScreenOn: boolean;
  soundCues: boolean;
  vibrationFeedback: boolean;
  maalaCompletionHold: boolean;
  maalaPauseMode: MaalaPauseMode;
  timerCompletionAutoModal: boolean;
  dailyReminderEnabled: boolean;
  dailyReminderTime: string;
  // Practice & module visibility + active Home practice
  naamJapEnabled: boolean;
  naamLogEnabled: boolean;
  naamJapMerged: boolean;
  mantraEnabled: boolean;
  brahmacharyaEnabled: boolean;
  sleepWakeEnabled: boolean;
  activeHomePractice: PracticeKind;
  // First-log target confirmation flags (false until user confirms or edits)
  naamTargetConfirmed: boolean;
  mantraTargetConfirmed: boolean;
  // Weighted Naam preferences (per-preset 1x vs prescribed/16 mode & Custom Naam weight)
  mantraWeightModes: Record<string, '1' | 'prescribed' | '16'>;
  customMantraWeight: number;
  // Structured Reminders (nested under bhakti_settings.reminders)
  reminders: ReminderSettings;
  // Legacy flat reminder fields kept synchronized for existing callers
  naamJapReminderEnabled: boolean;
  naamJapFrequency: NaamJapReminderFrequency;
  naamJapCustomStart: string;
  naamJapCustomEnd: string;
  naamJapSound: NaamJapReminderSound;
  dailyCheckInEnabled: boolean;
  dailyCheckInDays: ReminderWeekday[];
  dailyCheckInTime: string;
  dailyCheckInTitle: string;
  dailyCheckInMessage: string;
}

function isValidTimeHHMM(val: unknown): val is string {
  if (typeof val !== 'string' || !/^\d{2}:\d{2}$/.test(val)) return false;
  const [h, m] = val.split(':').map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

function isValidYMD(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatMinutes(total: number): string {
  const wrapped = ((Math.round(total) % 1440) + 1440) % 1440;
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(
    wrapped % 60
  ).padStart(2, '0')}`;
}

/**
 * Default Wake Up reminder time gently placed 15 minutes after the user's
 * stored preferred wake window (fallback 05:30 + 15m = 05:45). Read-only.
 */
export function getDefaultWakeUpReminderTime(): string {
  try {
    if (typeof localStorage === 'undefined') return '05:45';
    const raw = localStorage.getItem('bhakti_wakeup_window');
    if (!raw) return '05:45';
    const parsed = JSON.parse(raw) as { endHHMM?: unknown };
    if (isValidTimeHHMM(parsed?.endHHMM)) {
      return formatMinutes(parseMinutes(parsed.endHHMM) + 15);
    }
  } catch {
    // Ignore storage read errors
  }
  return '05:45';
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  masterEnabled: false,
  quietHoursEnabled: true,
  quietStart: '22:00',
  quietEnd: '06:00',
  sound: 'tune1',
  vibrationEnabled: true,
  naamJapTarget: {
    enabled: false,
    time: '19:30',
    days: [...ALL_REMINDER_WEEKDAYS],
    title: '',
    message: '',
  },
  naamJapNudges: {
    enabled: false,
    interval: '1h',
    windowStart: '07:00',
    windowEnd: '21:00',
    dailyCap: 6,
    pausedDate: null,
  },
  mantraDaily: {
    enabled: false,
    time: '07:00',
    days: [...ALL_REMINDER_WEEKDAYS],
    title: '',
    message: '',
  },
  brahmacharyaDaily: {
    enabled: false,
    time: '20:30',
    days: [...ALL_REMINDER_WEEKDAYS],
    title: '',
    message: '',
  },
  wakeUpDaily: {
    enabled: false,
    time: '05:45',
    days: [...ALL_REMINDER_WEEKDAYS],
    title: '',
    message: '',
  },
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  language: 'en',
  displayName: '',
  themePreference: 'light',
  alwaysReduceMotion: false,
  tactileFeedback: true,
  weekStart: 'monday',
  keepScreenOn: false,
  soundCues: false,
  vibrationFeedback: true,
  maalaCompletionHold: true,
  maalaPauseMode: 'long',
  timerCompletionAutoModal: true,
  dailyReminderEnabled: false,
  dailyReminderTime: '19:30',
  naamJapEnabled: true,
  naamLogEnabled: true,
  naamJapMerged: true,
  mantraEnabled: false,
  brahmacharyaEnabled: false,
  sleepWakeEnabled: false,
  activeHomePractice: 'naam',
  naamTargetConfirmed: false,
  mantraTargetConfirmed: false,
  mantraWeightModes: {},
  customMantraWeight: 1,
  reminders: DEFAULT_REMINDER_SETTINGS,
  naamJapReminderEnabled: false,
  naamJapFrequency: '1h',
  naamJapCustomStart: '07:00',
  naamJapCustomEnd: '21:00',
  naamJapSound: 'tune1',
  dailyCheckInEnabled: false,
  dailyCheckInDays: [...ALL_REMINDER_WEEKDAYS],
  dailyCheckInTime: '19:30',
  dailyCheckInTitle: DEFAULT_CHECKIN_TITLE,
  dailyCheckInMessage: DEFAULT_CHECKIN_MESSAGE,
};

function sanitizeSound(val: unknown, fallback: NaamJapReminderSound): NaamJapReminderSound {
  if (
    val === 'tune1' ||
    val === 'tune2' ||
    val === 'tune3' ||
    val === 'tune4' ||
    val === 'tune5' ||
    val === 'silent'
  ) {
    return val;
  }
  return fallback;
}

function sanitizeKeepChantingInterval(val: unknown): KeepChantingInterval {
  if (val === '30m' || val === '1h' || val === '2h' || val === 'custom') {
    return val;
  }
  if (val === '3h' || val === '4h') return '2h';
  return '1h';
}

function sanitizeReminderDays(
  raw: unknown,
  fallback: readonly ReminderWeekday[]
): ReminderWeekday[] {
  if (!Array.isArray(raw)) return [...fallback];
  return ALL_REMINDER_WEEKDAYS.filter((d) =>
    raw.includes(d)
  );
}

function sanitizePracticeSchedule(
  raw: Partial<PracticeReminderSchedule> | undefined,
  defaults: PracticeReminderSchedule,
  fallbackEnabled?: boolean,
  fallbackTime?: string,
  fallbackDays?: readonly ReminderWeekday[]
): PracticeReminderSchedule {
  return {
    enabled:
      typeof raw?.enabled === 'boolean'
        ? raw.enabled
        : fallbackEnabled ?? defaults.enabled,
    time: isValidTimeHHMM(raw?.time)
      ? raw.time
      : fallbackTime ?? defaults.time,
    days: sanitizeReminderDays(raw?.days, fallbackDays ?? defaults.days),
    title: typeof raw?.title === 'string' ? raw.title.slice(0, 80) : defaults.title,
    message:
      typeof raw?.message === 'string' ? raw.message.slice(0, 200) : defaults.message,
  };
}

export function hasPersistedLanguagePreference(): boolean {
  try {
    const savedLanguage = localStorage.getItem('bhakti_language');
    if (savedLanguage === 'en' || savedLanguage === 'hi') {
      return true;
    }
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return parsed?.language === 'en' || parsed?.language === 'hi';
  } catch {
    return false;
  }
}

export function loadAppSettings(): AppSettings {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_APP_SETTINGS;
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    const savedTheme = localStorage.getItem('bhakti_theme');
    const savedLanguage = localStorage.getItem('bhakti_language');
    const parsed = raw ? (JSON.parse(raw) as Partial<AppSettings>) : {};

    const language: AppLanguage =
      parsed.language === 'hi' || parsed.language === 'en'
        ? parsed.language
        : savedLanguage === 'hi' || savedLanguage === 'en'
          ? savedLanguage
          : DEFAULT_APP_SETTINGS.language;

    const themePreference: ThemePreference =
      parsed.themePreference === 'light' ||
      parsed.themePreference === 'dark' ||
      parsed.themePreference === 'system'
        ? parsed.themePreference
        : savedTheme === 'dark' || savedTheme === 'light'
          ? savedTheme
          : DEFAULT_APP_SETTINGS.themePreference;

    const validDays = Array.isArray(parsed.dailyCheckInDays)
      ? parsed.dailyCheckInDays.filter((d): d is ReminderWeekday =>
          ALL_REMINDER_WEEKDAYS.includes(d as ReminderWeekday)
        )
      : [...ALL_REMINDER_WEEKDAYS];

    const maalaPauseMode: MaalaPauseMode =
      parsed.maalaPauseMode === 'off' ||
      parsed.maalaPauseMode === 'short' ||
      parsed.maalaPauseMode === 'long'
        ? parsed.maalaPauseMode
        : parsed.maalaCompletionHold === false
          ? 'off'
          : 'long';

    const legacyCheckInEnabled =
      typeof parsed.dailyCheckInEnabled === 'boolean'
        ? parsed.dailyCheckInEnabled
        : Boolean(parsed.dailyReminderEnabled);

    const legacyCheckInTime = isValidTimeHHMM(parsed.dailyCheckInTime)
      ? parsed.dailyCheckInTime
      : isValidTimeHHMM(parsed.dailyReminderTime)
        ? parsed.dailyReminderTime
        : DEFAULT_REMINDER_SETTINGS.naamJapTarget.time;

    const rawReminders =
      parsed.reminders && typeof parsed.reminders === 'object'
        ? (parsed.reminders as Partial<ReminderSettings>)
        : {};

    const sound = sanitizeSound(
      rawReminders.sound ?? parsed.naamJapSound,
      DEFAULT_REMINDER_SETTINGS.sound
    );

    const nudgesRaw = rawReminders.naamJapNudges;
    const rawDailyCap =
      typeof nudgesRaw?.dailyCap === 'number' && Number.isFinite(nudgesRaw.dailyCap)
        ? Math.max(1, Math.min(24, Math.round(nudgesRaw.dailyCap)))
        : DEFAULT_REMINDER_SETTINGS.naamJapNudges.dailyCap;

    const reminders: ReminderSettings = {
      masterEnabled:
        typeof rawReminders.masterEnabled === 'boolean'
          ? rawReminders.masterEnabled
          : Boolean(parsed.naamJapReminderEnabled || legacyCheckInEnabled),
      quietHoursEnabled:
        typeof rawReminders.quietHoursEnabled === 'boolean'
          ? rawReminders.quietHoursEnabled
          : DEFAULT_REMINDER_SETTINGS.quietHoursEnabled,
      quietStart: isValidTimeHHMM(rawReminders.quietStart)
        ? rawReminders.quietStart
        : DEFAULT_REMINDER_SETTINGS.quietStart,
      quietEnd: isValidTimeHHMM(rawReminders.quietEnd)
        ? rawReminders.quietEnd
        : DEFAULT_REMINDER_SETTINGS.quietEnd,
      sound,
      vibrationEnabled:
        typeof rawReminders.vibrationEnabled === 'boolean'
          ? rawReminders.vibrationEnabled
          : typeof parsed.vibrationFeedback === 'boolean'
            ? parsed.vibrationFeedback
            : DEFAULT_REMINDER_SETTINGS.vibrationEnabled,
      naamJapTarget: sanitizePracticeSchedule(
        rawReminders.naamJapTarget,
        DEFAULT_REMINDER_SETTINGS.naamJapTarget,
        legacyCheckInEnabled,
        legacyCheckInTime,
        validDays
      ),
      naamJapNudges: {
        enabled:
          typeof nudgesRaw?.enabled === 'boolean'
            ? nudgesRaw.enabled
            : Boolean(parsed.naamJapReminderEnabled),
        interval: sanitizeKeepChantingInterval(
          nudgesRaw?.interval ?? parsed.naamJapFrequency
        ),
        windowStart: isValidTimeHHMM(nudgesRaw?.windowStart)
          ? nudgesRaw.windowStart
          : isValidTimeHHMM(parsed.naamJapCustomStart)
            ? parsed.naamJapCustomStart
            : DEFAULT_REMINDER_SETTINGS.naamJapNudges.windowStart,
        windowEnd: isValidTimeHHMM(nudgesRaw?.windowEnd)
          ? nudgesRaw.windowEnd
          : isValidTimeHHMM(parsed.naamJapCustomEnd)
            ? parsed.naamJapCustomEnd
            : DEFAULT_REMINDER_SETTINGS.naamJapNudges.windowEnd,
        dailyCap: rawDailyCap,
        pausedDate: isValidYMD(nudgesRaw?.pausedDate) ? nudgesRaw.pausedDate : null,
      },
      mantraDaily: sanitizePracticeSchedule(
        rawReminders.mantraDaily,
        DEFAULT_REMINDER_SETTINGS.mantraDaily
      ),
      brahmacharyaDaily: sanitizePracticeSchedule(
        rawReminders.brahmacharyaDaily,
        DEFAULT_REMINDER_SETTINGS.brahmacharyaDaily
      ),
      wakeUpDaily: sanitizePracticeSchedule(
        rawReminders.wakeUpDaily,
        {
          ...DEFAULT_REMINDER_SETTINGS.wakeUpDaily,
          time: getDefaultWakeUpReminderTime(),
        }
      ),
    };

    const todayStr = getLocalDateString();
    const nudgesNotPaused = reminders.naamJapNudges.pausedDate !== todayStr;

    const hasLegacyNaamFlags =
      typeof parsed.naamJapEnabled === 'boolean' ||
      typeof parsed.naamLogEnabled === 'boolean';
    const mergedNaamEnabled =
      parsed.naamJapMerged === true
        ? typeof parsed.naamJapEnabled === 'boolean'
          ? parsed.naamJapEnabled
          : DEFAULT_APP_SETTINGS.naamJapEnabled
        : hasLegacyNaamFlags
          ? Boolean(parsed.naamJapEnabled || parsed.naamLogEnabled)
          : DEFAULT_APP_SETTINGS.naamJapEnabled;

    const mantraEnabled = Boolean(parsed.mantraEnabled);
    const naamTargetConfirmed =
      typeof parsed.naamTargetConfirmed === 'boolean'
        ? parsed.naamTargetConfirmed
        : loadEntries().length > 0;
    const mantraTargetConfirmed =
      typeof parsed.mantraTargetConfirmed === 'boolean'
        ? parsed.mantraTargetConfirmed
        : loadMantraEntries().length > 0;

    return {
      language,
      displayName:
        typeof parsed.displayName === 'string'
          ? parsed.displayName.trim().slice(0, 40)
          : '',
      themePreference,
      alwaysReduceMotion: Boolean(parsed.alwaysReduceMotion),
      tactileFeedback:
        typeof parsed.tactileFeedback === 'boolean'
          ? parsed.tactileFeedback
          : DEFAULT_APP_SETTINGS.tactileFeedback,
      weekStart:
        parsed.weekStart === 'sunday' || parsed.weekStart === 'monday'
          ? parsed.weekStart
          : DEFAULT_APP_SETTINGS.weekStart,
      keepScreenOn: Boolean(parsed.keepScreenOn),
      soundCues: Boolean(parsed.soundCues),
      vibrationFeedback:
        typeof parsed.vibrationFeedback === 'boolean'
          ? parsed.vibrationFeedback
          : DEFAULT_APP_SETTINGS.vibrationFeedback,
      maalaCompletionHold: maalaPauseMode !== 'off',
      maalaPauseMode,
      timerCompletionAutoModal:
        typeof parsed.timerCompletionAutoModal === 'boolean'
          ? parsed.timerCompletionAutoModal
          : DEFAULT_APP_SETTINGS.timerCompletionAutoModal,
      dailyReminderEnabled:
        reminders.masterEnabled && reminders.naamJapTarget.enabled,
      dailyReminderTime: reminders.naamJapTarget.time,
      naamJapEnabled: mergedNaamEnabled,
      naamLogEnabled: mergedNaamEnabled,
      naamJapMerged: true,
      mantraEnabled,
      brahmacharyaEnabled: Boolean(parsed.brahmacharyaEnabled),
      sleepWakeEnabled: Boolean(parsed.sleepWakeEnabled),
      activeHomePractice:
        mantraEnabled &&
        (parsed.activeHomePractice === 'mantra' || !mergedNaamEnabled)
          ? 'mantra'
          : 'naam',
      naamTargetConfirmed,
      mantraTargetConfirmed,
      mantraWeightModes: (() => {
        const cleaned: Record<string, '1' | 'prescribed' | '16'> = {};
        if (
          parsed.mantraWeightModes &&
          typeof parsed.mantraWeightModes === 'object' &&
          !Array.isArray(parsed.mantraWeightModes)
        ) {
          for (const [k, v] of Object.entries(parsed.mantraWeightModes)) {
            if (v === '1' || v === 'prescribed' || v === '16') {
              cleaned[k] = v;
            }
          }
        }
        return cleaned;
      })(),
      customMantraWeight:
        typeof parsed.customMantraWeight === 'number' &&
        Number.isFinite(parsed.customMantraWeight)
          ? Math.min(108, Math.max(1, Math.round(parsed.customMantraWeight)))
          : DEFAULT_APP_SETTINGS.customMantraWeight,
      reminders,
      naamJapReminderEnabled:
        reminders.masterEnabled &&
        reminders.naamJapNudges.enabled &&
        nudgesNotPaused,
      naamJapFrequency: reminders.naamJapNudges.interval,
      naamJapCustomStart: reminders.naamJapNudges.windowStart,
      naamJapCustomEnd: reminders.naamJapNudges.windowEnd,
      naamJapSound: reminders.sound,
      dailyCheckInEnabled:
        reminders.masterEnabled &&
        (reminders.naamJapTarget.enabled ||
          reminders.mantraDaily.enabled ||
          reminders.brahmacharyaDaily.enabled ||
          reminders.wakeUpDaily.enabled),
      dailyCheckInDays: validDays,
      dailyCheckInTime: reminders.naamJapTarget.time,
      dailyCheckInTitle:
        typeof parsed.dailyCheckInTitle === 'string'
          ? parsed.dailyCheckInTitle
          : DEFAULT_CHECKIN_TITLE,
      dailyCheckInMessage:
        typeof parsed.dailyCheckInMessage === 'string'
          ? parsed.dailyCheckInMessage
          : DEFAULT_CHECKIN_MESSAGE,
    };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export function saveAppSettings(next: AppSettings): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const todayStr = getLocalDateString();
    const nudgesNotPaused = next.reminders.naamJapNudges.pausedDate !== todayStr;
    const anyDailyEnabled =
      next.reminders.naamJapTarget.enabled ||
      (next.mantraEnabled && next.reminders.mantraDaily.enabled) ||
      (next.brahmacharyaEnabled && next.reminders.brahmacharyaDaily.enabled) ||
      (next.sleepWakeEnabled && next.reminders.wakeUpDaily.enabled);

    const normalized: AppSettings = {
      ...next,
      naamJapMerged: true,
      naamLogEnabled: next.naamJapEnabled,
      maalaCompletionHold: next.maalaPauseMode !== 'off',
      activeHomePractice: next.mantraEnabled
        ? !next.naamJapEnabled
          ? 'mantra'
          : next.activeHomePractice
        : 'naam',
      naamJapReminderEnabled:
        next.reminders.masterEnabled &&
        next.naamJapEnabled &&
        next.reminders.naamJapNudges.enabled &&
        nudgesNotPaused,
      naamJapFrequency: next.reminders.naamJapNudges.interval,
      naamJapCustomStart: next.reminders.naamJapNudges.windowStart,
      naamJapCustomEnd: next.reminders.naamJapNudges.windowEnd,
      naamJapSound: next.reminders.sound,
      dailyCheckInEnabled: next.reminders.masterEnabled && anyDailyEnabled,
      dailyCheckInTime: next.reminders.naamJapTarget.time,
      dailyReminderEnabled:
        next.reminders.masterEnabled && next.reminders.naamJapTarget.enabled,
      dailyReminderTime: next.reminders.naamJapTarget.time,
    };
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    localStorage.setItem('bhakti_language', normalized.language);
    if (normalized.themePreference === 'light' || normalized.themePreference === 'dark') {
      localStorage.setItem('bhakti_theme', normalized.themePreference);
    } else if (typeof window !== 'undefined' && window.matchMedia) {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      localStorage.setItem('bhakti_theme', prefersDark ? 'dark' : 'light');
    }
    window.dispatchEvent(new Event(BHAKTI_SETTINGS_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function updateAppSettings(patch: Partial<AppSettings>): AppSettings {
  const current = loadAppSettings();
  const next = { ...current, ...patch };
  saveAppSettings(next);
  return next;
}

/** True when today's Naam Jap daily target has been reached (>= 100%). */
export function isNaamDailyTargetMetToday(now: Date = new Date()): boolean {
  try {
    const target = loadTarget();
    if (!target || target.value <= 0) return false;
    const entries = loadEntries();
    return progressToday(target, entries, getLocalDateString(now)).percent >= 100;
  } catch {
    return false;
  }
}

/**
 * Target Reminder rule: fires once daily at user-set time and suppresses for
 * the rest of the day once the daily Naam Jap target is met.
 */
export function isNaamTargetReminderSuppressedToday(
  settings: AppSettings,
  now: Date = new Date()
): boolean {
  if (
    !settings.reminders.masterEnabled ||
    (!settings.naamJapEnabled && !settings.naamLogEnabled) ||
    !settings.reminders.naamJapTarget.enabled
  ) {
    return false;
  }
  return isNaamDailyTargetMetToday(now);
}

/** True if Keep-Chanting Nudges were paused for the current local date. */
export function areNudgesPausedToday(
  settings: AppSettings,
  now: Date = new Date()
): boolean {
  return settings.reminders.naamJapNudges.pausedDate === getLocalDateString(now);
}

/**
 * Keep-Chanting Nudges rule: continuous interval-based nudges run
 * irrespective of whether the daily Naam target has been met, as long as
 * enabled and not paused for today.
 */
export function isKeepChantingNudgesActive(
  settings: AppSettings,
  now: Date = new Date()
): boolean {
  return (
    settings.reminders.masterEnabled &&
    (settings.naamJapEnabled || settings.naamLogEnabled) &&
    settings.reminders.naamJapNudges.enabled &&
    !areNudgesPausedToday(settings, now)
  );
}

/** Calm default Naam target derived from OS2 level (`bhakti_naam_jap_level`). */
export function getSilentDefaultNaamTarget(
  level?: string | null
): SadhanaTarget {
  const resolved =
    level !== undefined
      ? level
      : typeof localStorage !== 'undefined'
        ? localStorage.getItem('bhakti_naam_jap_level')
        : null;
  if (resolved === 'new') return { unit: 'naam', value: 100 };
  if (resolved === 'sometimes') return { unit: 'naam', value: 200 };
  return { unit: 'naam', value: 108 };
}

/** Calm default Mantra target (1 maala = 108 mantras). */
export function getSilentDefaultMantraTarget(): SadhanaTarget {
  return { unit: 'maala', value: 1 };
}

/**
 * Determine initial landing tab from enabled practices:
 * - Naam Jap off & Mantra off -> Lifestyle
 * - Otherwise -> Home (with Mantra active automatically when Naam Jap is off)
 */
export function getLandingTab(
  settings: Pick<AppSettings, 'naamJapEnabled' | 'mantraEnabled'>
): 'home' | 'lifestyle' {
  if (!settings.naamJapEnabled && !settings.mantraEnabled) {
    return 'lifestyle';
  }
  return 'home';
}
