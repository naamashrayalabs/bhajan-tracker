import {
  AppSettings,
  DEFAULT_CHECKIN_MESSAGE,
  DEFAULT_CHECKIN_TITLE,
  NaamJapReminderSound,
  ReminderWeekday,
} from './settings';
import { getLocalDateString } from './sadhana';

const NAAM_JAP_SLOT_KEY = 'bhakti_last_naam_jap_slot';
const CHECKIN_SLOT_KEY = 'bhakti_last_checkin_slot';

const JS_DAY_TO_WEEKDAY: readonly ReminderWeekday[] = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
];

function parseHHMMToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return Math.max(0, Math.min(23 * 60 + 59, h * 60 + m));
}

export function formatTime12Hour(timeStr: string): string {
  const [hStr, mStr] = timeStr.split(':');
  const rawH = Number(hStr);
  const rawM = Number(mStr);
  if (!Number.isFinite(rawH) || !Number.isFinite(rawM)) return timeStr;
  const period = rawH >= 12 ? 'PM' : 'AM';
  const hour12 = rawH % 12 === 0 ? 12 : rawH % 12;
  const minPadded = String(rawM).padStart(2, '0');
  return `${hour12}:${minPadded} ${period}`;
}

/** Play a gentle Web Audio chime for Tune 1-5 (no-op for 'silent'). */
export function playReminderSound(sound: NaamJapReminderSound): boolean {
  if (sound === 'silent' || typeof window === 'undefined') return false;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playNote = (
      freq: number,
      offsetSec: number,
      durationSec: number,
      peakGain = 0.08
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offsetSec);
      gain.gain.setValueAtTime(0.0001, now + offsetSec);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + offsetSec + 0.03);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + offsetSec + durationSec
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offsetSec);
      osc.stop(now + offsetSec + durationSec + 0.04);
    };

    switch (sound) {
      case 'tune1':
        playNote(528, 0, 0.75, 0.08);
        break;
      case 'tune2':
        playNote(528, 0, 0.4, 0.07);
        playNote(660, 0.18, 0.55, 0.08);
        break;
      case 'tune3':
        playNote(440, 0, 0.35, 0.06);
        playNote(554.37, 0.16, 0.35, 0.07);
        playNote(659.25, 0.32, 0.6, 0.08);
        break;
      case 'tune4':
        playNote(660, 0, 0.42, 0.07);
        playNote(495, 0.2, 0.65, 0.08);
        break;
      case 'tune5':
        playNote(396, 0, 0.9, 0.05);
        playNote(528, 0.08, 0.85, 0.06);
        playNote(792, 0.18, 0.75, 0.04);
        break;
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1500);
    return true;
  } catch {
    return false;
  }
}

export function isNaamJapDueAt(
  settings: AppSettings,
  now: Date
): boolean {
  if (!settings.naamJapReminderEnabled) return false;

  const hours = now.getHours();
  const minutes = now.getMinutes();
  const nowTotalMins = hours * 60 + minutes;

  if (settings.naamJapFrequency === 'custom') {
    const startMins = parseHHMMToMinutes(settings.naamJapCustomStart);
    const endMins = parseHHMMToMinutes(settings.naamJapCustomEnd);

    const inWindow =
      startMins <= endMins
        ? nowTotalMins >= startMins && nowTotalMins <= endMins
        : nowTotalMins >= startMins || nowTotalMins <= endMins;

    if (!inWindow) return false;

    const deltaFromStart = (nowTotalMins - startMins + 1440) % 1440;
    return deltaFromStart % 60 === 0;
  }

  const intervalHours =
    settings.naamJapFrequency === '1h'
      ? 1
      : settings.naamJapFrequency === '2h'
        ? 2
        : settings.naamJapFrequency === '3h'
          ? 3
          : 4;

  return minutes === 0 && hours % intervalHours === 0;
}

export function isDailyCheckInDueAt(
  settings: AppSettings,
  now: Date
): boolean {
  if (!settings.dailyCheckInEnabled) return false;
  if (settings.dailyCheckInDays.length === 0) return false;

  const todayWeekday = JS_DAY_TO_WEEKDAY[now.getDay()];
  if (!settings.dailyCheckInDays.includes(todayWeekday)) return false;

  const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  return currentHHMM === settings.dailyCheckInTime;
}

function claimSlot(storageKey: string, slot: string): boolean {
  try {
    if (typeof sessionStorage === 'undefined') return true;
    if (sessionStorage.getItem(storageKey) === slot) return false;
    sessionStorage.setItem(storageKey, slot);
    return true;
  } catch {
    return true;
  }
}

export function dispatchBrowserNotification(
  title: string,
  body: string
): boolean {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return false;
  }
  try {
    new Notification(title, { body });
    return true;
  } catch {
    return false;
  }
}

/**
 * Evaluate and trigger any foreground reminders due for the current local minute.
 * Uses sessionStorage slot keys so reloads, setting updates, or side-by-side
 * preview frames never send duplicate reminders.
 */
export function evaluateForegroundReminders(
  settings: AppSettings,
  now: Date = new Date()
): void {
  const dateStr = getLocalDateString(now);
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const slotKey = `${dateStr} ${hhmm}`;
  const todayWeekday = JS_DAY_TO_WEEKDAY[now.getDay()];

  if (settings.reminders.masterEnabled) {
    const practiceJobs = [
      {
        key: 'naam',
        active: settings.naamJapEnabled || settings.naamLogEnabled,
        schedule: settings.reminders.naamJapTarget,
        fallbackTitle: 'Time for Naam Jap',
        fallbackMessage:
          'Pause for a quiet moment of remembrance whenever ready.',
      },
      {
        key: 'mantra',
        active: settings.mantraEnabled,
        schedule: settings.reminders.mantraDaily,
        fallbackTitle: 'Time for Mantra Practice',
        fallbackMessage: 'Spend a calm moment with your mantra practice.',
      },
      {
        key: 'brahmacharya',
        active: settings.brahmacharyaEnabled,
        schedule: settings.reminders.brahmacharyaDaily,
        fallbackTitle: 'Brahmacharya check-in',
        fallbackMessage: 'Stay calm, steady, and mindful today.',
      },
      {
        key: 'wakeup',
        active: settings.sleepWakeEnabled,
        schedule: settings.reminders.wakeUpDaily,
        fallbackTitle: 'Morning Wake Up check-in',
        fallbackMessage: 'Log your morning wake-up whenever you are ready.',
      },
    ];

    for (const job of practiceJobs) {
      if (
        job.active &&
        job.schedule.enabled &&
        job.schedule.days.includes(todayWeekday) &&
        job.schedule.time === hhmm &&
        claimSlot(`${CHECKIN_SLOT_KEY}_${job.key}`, slotKey)
      ) {
        dispatchBrowserNotification(
          job.schedule.title.trim() || job.fallbackTitle,
          job.schedule.message.trim() || job.fallbackMessage
        );
      }
    }
  }

  if (isNaamJapDueAt(settings, now)) {
    if (claimSlot(NAAM_JAP_SLOT_KEY, slotKey)) {
      dispatchBrowserNotification(
        'Naam Jap Reminder',
        'Pause for a moment of serene remembrance and chant Naam.'
      );
    }
  }
}
