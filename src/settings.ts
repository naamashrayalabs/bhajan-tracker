import { PracticeKind } from './types';

export const SETTINGS_STORAGE_KEY = 'bhakti_settings';
export const BHAKTI_SETTINGS_UPDATED_EVENT = 'bhakti-settings-updated';

export type ThemePreference = 'light' | 'dark' | 'system';
export type WeekStartDay = 'monday' | 'sunday';

export type NaamJapReminderFrequency = '1h' | '2h' | '3h' | '4h' | 'custom';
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
  "Complete today's practices and continue your spiritual journey.";

export interface AppSettings {
  themePreference: ThemePreference;
  alwaysReduceMotion: boolean;
  tactileFeedback: boolean;
  weekStart: WeekStartDay;
  keepScreenOn: boolean;
  soundCues: boolean;
  vibrationFeedback: boolean;
  maalaCompletionHold: boolean;
  timerCompletionAutoModal: boolean;
  dailyReminderEnabled: boolean;
  dailyReminderTime: string;
  // Practice & module visibility + active Home practice
  naamJapEnabled: boolean;
  naamLogEnabled: boolean;
  mantraEnabled: boolean;
  brahmacharyaEnabled: boolean;
  sleepWakeEnabled: boolean;
  activeHomePractice: PracticeKind;
  // Naam Jap Reminders
  naamJapReminderEnabled: boolean;
  naamJapFrequency: NaamJapReminderFrequency;
  naamJapCustomStart: string;
  naamJapCustomEnd: string;
  naamJapSound: NaamJapReminderSound;
  // Daily Check-In Reminders
  dailyCheckInEnabled: boolean;
  dailyCheckInDays: ReminderWeekday[];
  dailyCheckInTime: string;
  dailyCheckInTitle: string;
  dailyCheckInMessage: string;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  themePreference: 'light',
  alwaysReduceMotion: false,
  tactileFeedback: true,
  weekStart: 'monday',
  keepScreenOn: false,
  soundCues: false,
  vibrationFeedback: true,
  maalaCompletionHold: true,
  timerCompletionAutoModal: true,
  dailyReminderEnabled: false,
  dailyReminderTime: '20:00',
  naamJapEnabled: true,
  naamLogEnabled: true,
  mantraEnabled: false,
  brahmacharyaEnabled: false,
  sleepWakeEnabled: false,
  activeHomePractice: 'naam',
  naamJapReminderEnabled: false,
  naamJapFrequency: '1h',
  naamJapCustomStart: '06:00',
  naamJapCustomEnd: '22:00',
  naamJapSound: 'tune1',
  dailyCheckInEnabled: false,
  dailyCheckInDays: [...ALL_REMINDER_WEEKDAYS],
  dailyCheckInTime: '20:00',
  dailyCheckInTitle: DEFAULT_CHECKIN_TITLE,
  dailyCheckInMessage: DEFAULT_CHECKIN_MESSAGE,
};

function isValidTimeHHMM(val: unknown): val is string {
  return typeof val === 'string' && /^\d{2}:\d{2}$/.test(val);
}

export function loadAppSettings(): AppSettings {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_APP_SETTINGS;
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    const savedTheme = localStorage.getItem('bhakti_theme');
    const parsed = raw ? (JSON.parse(raw) as Partial<AppSettings>) : {};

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

    const checkInEnabled =
      typeof parsed.dailyCheckInEnabled === 'boolean'
        ? parsed.dailyCheckInEnabled
        : Boolean(parsed.dailyReminderEnabled);

    const checkInTime = isValidTimeHHMM(parsed.dailyCheckInTime)
      ? parsed.dailyCheckInTime
      : isValidTimeHHMM(parsed.dailyReminderTime) &&
          parsed.dailyReminderTime !== '07:00'
        ? parsed.dailyReminderTime
        : DEFAULT_APP_SETTINGS.dailyCheckInTime;

    return {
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
      maalaCompletionHold:
        typeof parsed.maalaCompletionHold === 'boolean'
          ? parsed.maalaCompletionHold
          : DEFAULT_APP_SETTINGS.maalaCompletionHold,
      timerCompletionAutoModal:
        typeof parsed.timerCompletionAutoModal === 'boolean'
          ? parsed.timerCompletionAutoModal
          : DEFAULT_APP_SETTINGS.timerCompletionAutoModal,
      dailyReminderEnabled: checkInEnabled,
      dailyReminderTime: checkInTime,
      naamJapEnabled:
        typeof parsed.naamJapEnabled === 'boolean'
          ? parsed.naamJapEnabled
          : DEFAULT_APP_SETTINGS.naamJapEnabled,
      naamLogEnabled:
        typeof parsed.naamLogEnabled === 'boolean'
          ? parsed.naamLogEnabled
          : DEFAULT_APP_SETTINGS.naamLogEnabled,
      mantraEnabled: Boolean(parsed.mantraEnabled),
      brahmacharyaEnabled: Boolean(parsed.brahmacharyaEnabled),
      sleepWakeEnabled: Boolean(parsed.sleepWakeEnabled),
      activeHomePractice:
        parsed.mantraEnabled &&
        (parsed.activeHomePractice === 'mantra' || parsed.naamLogEnabled === false)
          ? 'mantra'
          : 'naam',
      naamJapReminderEnabled: Boolean(parsed.naamJapReminderEnabled),
      naamJapFrequency:
        parsed.naamJapFrequency === '1h' ||
        parsed.naamJapFrequency === '2h' ||
        parsed.naamJapFrequency === '3h' ||
        parsed.naamJapFrequency === '4h' ||
        parsed.naamJapFrequency === 'custom'
          ? parsed.naamJapFrequency
          : DEFAULT_APP_SETTINGS.naamJapFrequency,
      naamJapCustomStart: isValidTimeHHMM(parsed.naamJapCustomStart)
        ? parsed.naamJapCustomStart
        : DEFAULT_APP_SETTINGS.naamJapCustomStart,
      naamJapCustomEnd: isValidTimeHHMM(parsed.naamJapCustomEnd)
        ? parsed.naamJapCustomEnd
        : DEFAULT_APP_SETTINGS.naamJapCustomEnd,
      naamJapSound:
        parsed.naamJapSound === 'tune1' ||
        parsed.naamJapSound === 'tune2' ||
        parsed.naamJapSound === 'tune3' ||
        parsed.naamJapSound === 'tune4' ||
        parsed.naamJapSound === 'tune5' ||
        parsed.naamJapSound === 'silent'
          ? parsed.naamJapSound
          : DEFAULT_APP_SETTINGS.naamJapSound,
      dailyCheckInEnabled: checkInEnabled,
      dailyCheckInDays: validDays,
      dailyCheckInTime: checkInTime,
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
    const normalized: AppSettings = {
      ...next,
      activeHomePractice: next.mantraEnabled
        ? !next.naamLogEnabled
          ? 'mantra'
          : next.activeHomePractice
        : 'naam',
      dailyReminderEnabled: next.dailyCheckInEnabled,
      dailyReminderTime: next.dailyCheckInTime,
    };
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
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
