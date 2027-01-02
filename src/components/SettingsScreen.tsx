import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  BellOff,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  FileText,
  Globe,
  HardDrive,
  Heart,
  Info,
  Mail,
  MessageSquare,
  Minus,
  Moon,
  Palette,
  PauseCircle,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Star,
  SunMoon,
  Target,
  User,
  Volume2,
  X,
} from 'lucide-react';
import { SadhanaTarget } from '../types';
import {
  formatNumber,
  getLocalDateString,
  loadCustomMantra,
  loadSelectedMantraId,
  saveSelectedMantraId,
} from '../sadhana';
import { formatDurationHHMM } from './DurationWheelPicker';
import { getAllMantras, normalizeNaamDisplayText } from '../mantras';
import {
  applyBackupImport,
  BackupSummary,
  BhajanBackupPayload,
  downloadBackupJson,
  hasPreImportSnapshot,
  parseAndValidateBackup,
  revertLastBackupImport,
  saveGuruSelection,
} from '../backup';
import {
  getCurrentUser,
  isCloudSyncFeatureEnabled,
  isSupabaseConfigured,
  signOutCloud,
} from '../supabase';
import {
  BHAKTI_SYNC_UPDATED_EVENT,
  CloudSyncStatus,
  deleteCloudAccountData,
  getCloudSyncStatus,
  resumeCloudSync,
  setCloudSyncEnabled,
  syncWithCloud,
} from '../sync';
import {
  STRINGS,
  StringsDictionary,
  useLocalizedStrings,
} from '../strings';
import {
  ALL_REMINDER_WEEKDAYS,
  AppSettings,
  areNudgesPausedToday,
  isKeepChantingNudgesActive,
  isNaamTargetReminderSuppressedToday,
  KeepChantingInterval,
  MaalaPauseMode,
  PracticeReminderSchedule,
  ReminderWeekday,
  ThemePreference,
  updateAppSettings,
  WeekStartDay,
} from '../settings';
import { formatTime12Hour } from '../reminders';
import { BrandTitle } from './BrandTitle';
import { getLocalizedGuruText, GURUS } from './Onboarding1';

interface SettingsScreenProps {
  target: SadhanaTarget | null;
  settings: AppSettings;
  onSettingsChange: (next: AppSettings) => void;
  onBack: () => void;
  onOpenTargetSheet: () => void;
  onOpenAuth?: () => void;
}

type SettingsSubView =
  | 'root'
  | 'practices'
  | 'reminders'
  | 'appearance'
  | 'timer'
  | 'language'
  | 'account'
  | 'data'
  | 'guru'
  | 'support';

type FeedbackTopic = 'general' | 'bug' | 'feature';

function getProfileInitials(label: string): string | null {
  const cleaned = label.trim();
  if (!cleaned) return null;
  const base = cleaned.includes('@') ? cleaned.split('@')[0] : cleaned;
  const parts = base
    .replace(/[._-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return null;
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function extractOAuthAvatarUrl(
  metadata: Record<string, unknown> | undefined
): string | null {
  if (!metadata) return null;
  const raw = metadata.avatar_url ?? metadata.picture;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.startsWith('https://') ? trimmed : null;
}

function ProfileAvatar({
  src,
  label,
}: {
  src: string | null;
  label: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src && failedSrc !== src);
  const initials = getProfileInitials(label);

  if (showImage && src) {
    return (
      <img
        src={src}
        alt={label ? `${label} avatar` : 'Profile avatar'}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(src)}
        className="w-9 h-9 rounded-full object-cover object-center shrink-0 border border-border-subtle bg-surface-muted"
      />
    );
  }

  return (
    <span className="w-9 h-9 rounded-full bg-surface-muted border border-border-subtle text-foreground flex items-center justify-center shrink-0 text-xs font-semibold">
      {initials ?? <User size={17} />}
    </span>
  );
}

function SettingsToggle({
  checked,
  disabled = false,
  label,
  onToggle,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={`min-w-[44px] min-h-[44px] flex items-center justify-end shrink-0 ${
        disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer tactile-focus'
      }`}
    >
      <span
        aria-hidden="true"
        className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors motion-reduce:transition-none ${
          checked ? 'bg-action-bg justify-end' : 'bg-surface-muted justify-start'
        }`}
      >
        <span className="w-5 h-5 rounded-full bg-surface shadow-xs" />
      </span>
    </button>
  );
}

function ArrivingSoonPill({ label }: { label: string }) {
  return (
    <span className="self-start @[340px]:self-center px-2 py-0.5 rounded-full bg-surface-muted border border-border-subtle text-[10px] font-semibold text-text-muted whitespace-nowrap shrink-0">
      {label}
    </span>
  );
}

function SettingsTimePicker({
  value,
  onChange,
  ariaLabel,
}: {
  value: string;
  onChange: (nextHHMM: string) => void;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const parts = /^\d{2}:\d{2}$/.test(value) ? value.split(':').map(Number) : [7, 0];
  const h24Raw = parts[0] ?? 7;
  const mRaw = parts[1] ?? 0;
  const isPM = h24Raw >= 12;
  const h12 = h24Raw % 12 === 0 ? 12 : h24Raw % 12;

  const commit = (nextH12: number, nextMin: number, nextPM: boolean) => {
    const h24 = nextPM
      ? nextH12 === 12
        ? 12
        : nextH12 + 12
      : nextH12 === 12
        ? 0
        : nextH12;
    onChange(
      `${String(h24).padStart(2, '0')}:${String(nextMin).padStart(2, '0')}`
    );
  };

  return (
    <div className="w-full">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`w-full min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 tactile-row tactile-focus cursor-pointer transition-colors motion-reduce:transition-none ${
          open
            ? 'border-primary bg-surface text-foreground'
            : 'border-border-subtle bg-surface-recessed text-foreground'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <Clock size={13} className="text-accent-text shrink-0" />
          <span>{formatTime12Hour(value)}</span>
        </span>
        <ChevronDown
          size={14}
          className={`text-text-muted shrink-0 transition-transform motion-reduce:transition-none ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="group"
          aria-label={ariaLabel}
          className="mt-1.5 rounded-2xl border border-border-subtle bg-surface shadow-card p-2 grid grid-cols-3 gap-1.5"
        >
          <div className="flex flex-col gap-0.5 max-h-32 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((hr) => (
              <button
                key={hr}
                type="button"
                onClick={() => commit(hr, mRaw, isPM)}
                className={`min-h-[36px] rounded-lg text-xs font-semibold tabular-nums cursor-pointer tactile-focus ${
                  hr === h12
                    ? 'bg-action-bg text-action-fg'
                    : 'text-foreground hover:bg-surface-muted'
                }`}
              >
                {hr}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-0.5 max-h-32 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
            {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => commit(h12, min, isPM)}
                className={`min-h-[36px] rounded-lg text-xs font-semibold tabular-nums cursor-pointer tactile-focus ${
                  min === mRaw - (mRaw % 5)
                    ? 'bg-action-bg text-action-fg'
                    : 'text-foreground hover:bg-surface-muted'
                }`}
              >
                {String(min).padStart(2, '0')}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            {(['AM', 'PM'] as const).map((period) => {
              const active = period === 'PM' ? isPM : !isPM;
              return (
                <button
                  key={period}
                  type="button"
                  onClick={() => commit(h12, mRaw, period === 'PM')}
                  className={`flex-1 min-h-[44px] rounded-lg text-xs font-semibold cursor-pointer tactile-focus ${
                    active
                      ? 'bg-action-bg text-action-fg'
                      : 'bg-surface-recessed text-text-muted hover:text-foreground'
                  }`}
                >
                  {period}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function PracticeReminderCard({
  title,
  description,
  schedule,
  titlePlaceholder,
  messagePlaceholder,
  timeAriaLabel,
  statusNote,
  onChange,
}: {
  title: string;
  description: string;
  schedule: PracticeReminderSchedule;
  titlePlaceholder: string;
  messagePlaceholder: string;
  timeAriaLabel: string;
  statusNote?: React.ReactNode;
  onChange: (next: PracticeReminderSchedule) => void;
}) {
  const { strings } = useLocalizedStrings();
  const copy = strings.settings.remindersSection;

  const toggleDay = (day: ReminderWeekday) => {
    const exists = schedule.days.includes(day);
    const nextDays = exists
      ? schedule.days.filter((d) => d !== day)
      : ALL_REMINDER_WEEKDAYS.filter(
          (d) => d === day || schedule.days.includes(d)
        );
    onChange({ ...schedule, days: nextDays });
  };

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-3.5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="block text-xs font-semibold text-foreground">
            {title}
          </span>
          <span className="block text-[11px] text-text-muted mt-0.5 leading-snug">
            {description}
          </span>
        </div>
        <SettingsToggle
          checked={schedule.enabled}
          label={title}
          onToggle={() => onChange({ ...schedule, enabled: !schedule.enabled })}
        />
      </div>

      {schedule.enabled && (
        <div className="flex flex-col gap-3 pt-2 border-t border-divider">
          {/* Subset Day Chips (Mon–Sun) */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium text-text-muted">
              {copy.repeatOnLabel}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ALL_REMINDER_WEEKDAYS.map((day) => {
                const active = schedule.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDay(day)}
                    className={`min-h-[44px] min-w-[40px] px-2.5 rounded-full text-[11px] font-semibold border cursor-pointer tactile-secondary tactile-focus ${
                      active
                        ? 'bg-action-bg text-action-fg border-border-action'
                        : 'bg-surface-recessed text-foreground border-border-subtle'
                    }`}
                  >
                    {copy.weekdaysShort[day]}
                  </button>
                );
              })}
            </div>
            {schedule.days.length === 0 && (
              <p className="text-[11px] text-accent-text leading-snug">
                {copy.repeatDaysEmptyNote}
              </p>
            )}
          </div>

          {/* Time Selector */}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-text-muted">
              {copy.dailyTimeLabel}
            </span>
            <SettingsTimePicker
              value={schedule.time}
              ariaLabel={timeAriaLabel}
              onChange={(t) => onChange({ ...schedule, time: t })}
            />
          </div>

          {statusNote}

          {/* Optional Custom Notification Title & Message */}
          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-medium text-text-muted">
              {copy.customTitleLabel}
              <input
                type="text"
                maxLength={80}
                value={schedule.title}
                onChange={(e) =>
                  onChange({ ...schedule, title: e.target.value })
                }
                placeholder={titlePlaceholder}
                className="mt-1 w-full min-h-[44px] px-3 py-2 rounded-xl border border-border-subtle bg-surface-recessed text-xs text-foreground placeholder:text-text-muted outline-none focus:border-primary"
              />
            </label>
            <label className="text-[11px] font-medium text-text-muted">
              {copy.customMessageLabel}
              <input
                type="text"
                maxLength={200}
                value={schedule.message}
                onChange={(e) =>
                  onChange({ ...schedule, message: e.target.value })
                }
                placeholder={messagePlaceholder}
                className="mt-1 w-full min-h-[44px] px-3 py-2 rounded-xl border border-border-subtle bg-surface-recessed text-xs text-foreground placeholder:text-text-muted outline-none focus:border-primary"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingsNavRow({
  icon,
  iconBgClass = 'bg-surface-muted',
  title,
  summary,
  onClick,
  trailing,
}: {
  icon: React.ReactNode;
  iconBgClass?: string;
  title: string;
  summary: string;
  onClick: () => void;
  trailing?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full min-h-[58px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
    >
      <span
        className={`w-9 h-9 rounded-full ${iconBgClass} text-foreground flex items-center justify-center shrink-0`}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1 flex flex-col @[340px]:flex-row @[340px]:items-center justify-between gap-1 @[340px]:gap-2">
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-foreground leading-snug">
            {title}
          </span>
          <span className="block text-xs text-text-muted leading-snug">
            {summary}
          </span>
        </span>
        {trailing ?? (
          <ChevronRight
            size={16}
            className="hidden @[340px]:block text-text-muted shrink-0"
          />
        )}
      </span>
      {!trailing && (
        <ChevronRight
          size={16}
          className="@[340px]:hidden text-text-muted shrink-0"
        />
      )}
    </button>
  );
}

function formatHeroTarget(
  target: SadhanaTarget | null,
  strings: StringsDictionary = STRINGS
): string {
  if (!target) return strings.settings.heroNoTarget;
  if (target.unit === 'time') {
    return strings.settings.heroDailyTarget(formatDurationHHMM(target.value));
  }
  if (target.unit === 'maala') {
    const unitWord =
      target.value === 1
        ? strings.home.unitNames.maalaSingular
        : strings.home.unitNames.maalaPlural;
    return strings.settings.heroDailyTarget(
      `${formatNumber(target.value)} ${unitWord}`
    );
  }
  return strings.settings.heroDailyTarget(
    `${formatNumber(target.value)} ${strings.home.unitNames.naam}`
  );
}

export function SettingsScreen({
  target,
  settings,
  onSettingsChange,
  onBack,
  onOpenTargetSheet,
  onOpenAuth,
}: SettingsScreenProps) {
  const { locale, strings } = useLocalizedStrings();
  const copy = strings.settings;
  const scrollRef = useRef<HTMLDivElement>(null);

  const [subView, setSubView] = useState<SettingsSubView>('root');
  const [selectedMantraId, setSelectedMantraId] = useState<string>(() =>
    loadSelectedMantraId()
  );
  const [customMantraText] = useState<string>(() => loadCustomMantra());
  const [selectedGuruId, setSelectedGuruId] = useState<string | null>(() => {
    try {
      return localStorage.getItem('bhakti_selected_guru');
    } catch {
      return null;
    }
  });
  const appLanguage = settings.language ?? locale;

  const [mantraListOpen, setMantraListOpen] = useState(false);
  const [editingDisplayName, setEditingDisplayName] = useState(false);
  const [displayNameDraft, setDisplayNameDraft] = useState(
    () => settings.displayName ?? ''
  );
  const [oauthAvatarUrl, setOauthAvatarUrl] = useState<string | null>(null);
  const [oauthEmail, setOauthEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setOauthAvatarUrl(null);
      setOauthEmail(null);
      return;
    }
    let mounted = true;
    void getCurrentUser()
      .then((user) => {
        if (!mounted) return;
        setOauthAvatarUrl(extractOAuthAvatarUrl(user?.user_metadata));
        setOauthEmail(user?.email ?? null);
      })
      .catch(() => {
        if (!mounted) return;
        setOauthAvatarUrl(null);
        setOauthEmail(null);
      });
    return () => {
      mounted = false;
    };
  }, [subView]);
  const [supportExpanded, setSupportExpanded] = useState<
    null | 'privacy' | 'terms'
  >(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [showFeedbackDialog, setShowFeedbackDialog] = useState(false);
  const [feedbackTopic, setFeedbackTopic] = useState<FeedbackTopic>('general');
  const [isTopicMenuOpen, setIsTopicMenuOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [showRemindersNotice, setShowRemindersNotice] = useState(false);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [subView]);

  useEffect(() => {
    if (!showFeedbackDialog && !showRemindersNotice) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isTopicMenuOpen) {
        setIsTopicMenuOpen(false);
        return;
      }
      setShowFeedbackDialog(false);
      setShowRemindersNotice(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showFeedbackDialog, showRemindersNotice, isTopicMenuOpen]);

  const mantras = useMemo(
    () => getAllMantras(customMantraText, locale),
    [customMantraText, locale]
  );
  const activeMantra = useMemo(
    () => mantras.find((m) => m.id === selectedMantraId) ?? mantras[0],
    [mantras, selectedMantraId]
  );

  const activeGuruLabel = useMemo(() => {
    if (!selectedGuruId) return copy.summaries.guruNotSet;
    if (selectedGuruId === 'other') {
      try {
        const customName = localStorage.getItem('bhakti_custom_guru_name')?.trim();
        return customName || copy.guruOther;
      } catch {
        return copy.guruOther;
      }
    }
    if (selectedGuruId === 'none') return copy.guruNotInitiated;
    const match = GURUS.find((g) => g.id === selectedGuruId);
    return match ? getLocalizedGuruText(match, locale).name : copy.summaries.guruNotSet;
  }, [selectedGuruId, copy, locale]);

  const wakeLockSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const vibrationSupported =
    typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const notificationsSupported =
    typeof window !== 'undefined' && 'Notification' in window;
  const notificationPermission = notificationsSupported
    ? Notification.permission
    : 'unsupported';
  const osReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const patchSettings = (patch: Partial<AppSettings>) => {
    const next = updateAppSettings(patch);
    onSettingsChange(next);
  };

  const patchReminders = (
    patch: Partial<AppSettings['reminders']>
  ) => {
    patchSettings({
      reminders: {
        ...settings.reminders,
        ...patch,
      },
    });
  };

  const showTempMessage = (msg: string) => {
    setFeedbackBanner(msg);
    setTimeout(() => {
      setFeedbackBanner((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSelectMantra = (id: string) => {
    saveSelectedMantraId(id);
    setSelectedMantraId(id);
    window.dispatchEvent(new Event('bhakti-data-updated'));
  };

  const handleSelectGuru = (guruId: string) => {
    saveGuruSelection(guruId);
    setSelectedGuruId(guruId);
    setSubView('root');
  };

  const handleToggleMasterReminders = async () => {
    const nextEnabled = !settings.reminders.masterEnabled;
    if (nextEnabled && notificationsSupported && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // Non-blocking fallback
      }
    }
    patchReminders({ masterEnabled: nextEnabled });
  };

  const feedbackDraft = useMemo(() => {
    const topicLabel = copy.feedbackDialog.topics[feedbackTopic];
    const trimmedMsg = feedbackMessage.trim();
    const lines = [
      `Topic: ${topicLabel}`,
      `App: Bhajan Tracker ${copy.versionLabel} (${settings.themePreference} theme)`,
    ];
    if (trimmedMsg) {
      lines.push('', trimmedMsg);
    }
    return lines.join('\n');
  }, [feedbackTopic, feedbackMessage, copy, settings.themePreference]);

  const handleOpenFeedbackDialog = () => {
    setIsTopicMenuOpen(false);
    setShowFeedbackDialog(true);
  };

  const handleCopyFeedbackDraft = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(feedbackDraft);
        showTempMessage(copy.feedbackCopied);
        return;
      }
    } catch {
      // Fallback below
    }
    showTempMessage(copy.feedbackDialog.mailFallbackNote);
  };

  const handleOpenMailClient = () => {
    const subject = `Bhajan Tracker — ${copy.feedbackDialog.topics[feedbackTopic]}`;
    window.location.href = `mailto:support@bhajantracker.app?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(feedbackDraft)}`;
  };

  const naamPracticeVisible = settings.naamJapEnabled || settings.naamLogEnabled;
  const anyPracticeEnabled =
    naamPracticeVisible ||
    settings.mantraEnabled ||
    settings.brahmacharyaEnabled ||
    settings.sleepWakeEnabled;

  const targetSuppressedToday = isNaamTargetReminderSuppressedToday(settings);
  const nudgesPausedToday = areNudgesPausedToday(settings);
  const nudgesActive = isKeepChantingNudgesActive(settings);
  const todayStr = getLocalDateString();

  // Live current-value summaries for root rows
  const practicesSummary = useMemo(() => {
    const active: string[] = [];
    if (settings.naamJapEnabled) active.push(copy.naamJapToggleTitle);
    if (settings.mantraEnabled) active.push(copy.mantraPracticeToggleTitle);
    if (settings.brahmacharyaEnabled) active.push(copy.brahmacharyaToggleTitle);
    if (settings.sleepWakeEnabled) active.push(copy.sleepWakeToggleTitle);
    return active.length > 0 ? active.join(', ') : copy.summaries.practicesNone;
  }, [settings, copy]);

  const remindersSummary = useMemo(() => {
    if (!settings.reminders.masterEnabled) return copy.summaries.remindersOff;
    const parts: string[] = [];
    if (naamPracticeVisible) {
      if (settings.reminders.naamJapTarget.enabled) {
        parts.push(copy.summaries.remindersTargetShort);
      }
      if (settings.reminders.naamJapNudges.enabled) {
        parts.push(copy.summaries.remindersNudgesShort);
      }
    }
    if (settings.mantraEnabled && settings.reminders.mantraDaily.enabled) {
      parts.push(copy.mantraPracticeToggleTitle);
    }
    if (settings.brahmacharyaEnabled && settings.reminders.brahmacharyaDaily.enabled) {
      parts.push(copy.brahmacharyaToggleTitle);
    }
    if (settings.sleepWakeEnabled && settings.reminders.wakeUpDaily.enabled) {
      parts.push(copy.sleepWakeToggleTitle);
    }
    return parts.length > 0
      ? `${copy.summaries.remindersOnPrefix} · ${parts.join(' + ')}`
      : `${copy.summaries.remindersOnPrefix} · ${copy.summaries.remindersNoPractices}`;
  }, [settings, naamPracticeVisible, copy]);

  const appearanceSummary = useMemo(() => {
    const themeLabel = copy.themeOptions[settings.themePreference];
    const weekLabel = copy.weekStartOptions[settings.weekStart];
    return `${themeLabel} · ${weekLabel}`;
  }, [settings.themePreference, settings.weekStart, copy]);

  const timerSummary = useMemo(() => {
    const screenLabel =
      settings.keepScreenOn && wakeLockSupported
        ? copy.summaries.screenOnShort
        : copy.summaries.screenAutoShort;
    const pauseLabel = copy.summaries.pauseShort(
      copy.pauseAtEachMalaOptions[settings.maalaPauseMode]
    );
    return `${screenLabel} · ${pauseLabel}`;
  }, [settings.keepScreenOn, settings.maalaPauseMode, wakeLockSupported, copy]);

  const languageSummary =
    appLanguage === 'en' ? copy.appLanguageEnglish : copy.appLanguageHindi;

  const subViewTitleMap: Record<SettingsSubView, string> = {
    root: copy.title,
    practices: copy.sections.practices,
    reminders: copy.sections.reminders,
    appearance: copy.sections.appearance,
    timer: copy.sections.timer,
    language: copy.sections.language,
    account: copy.sections.account,
    data: copy.dataBackup.title,
    guru: copy.guruTitle,
    support: copy.sections.support,
  };

  return (
    <div className="@container absolute inset-0 z-50 bg-background flex flex-col overflow-hidden">
      {/* Scrollable container: header scrolls naturally with content */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto pb-8 flex flex-col [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* Header (matches Insights heading typography, spacing & border; scrolls with page) */}
        <div className="px-4 @[340px]:px-6 pt-4 pb-3 flex items-center justify-between border-b border-divider shrink-0">
          <button
            type="button"
            onClick={() => (subView === 'root' ? onBack() : setSubView('root'))}
            aria-label={
              subView === 'root' ? copy.backAria : copy.backToSettingsAria
            }
            className="min-w-[44px] min-h-[44px] -ml-2 rounded-xl text-text-muted hover:text-foreground flex items-center justify-center tactile-utility tactile-focus cursor-pointer shrink-0"
          >
            <ChevronLeft size={22} />
          </button>

          <h1 className="text-xl font-semibold text-foreground tracking-tight truncate">
            {subViewTitleMap[subView]}
          </h1>

          <div className="w-11 h-11 shrink-0" aria-hidden="true" />
        </div>

        {/* Settings Content */}
        <div className="px-4 @[340px]:px-5 pt-4 flex flex-col gap-5">
        {/* Sticky Quiet Inline Feedback Toast */}
        <AnimatePresence>
          {feedbackBanner && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              role="status"
              className="sticky top-1 z-30 shrink-0 rounded-2xl bg-action-bg text-action-fg px-4 py-2.5 text-xs font-semibold text-center shadow-lg"
            >
              {feedbackBanner}
            </motion.div>
          )}
        </AnimatePresence>

        {subView === 'root' && (
          <>
            {/* 1. Personalization */}
            <section className="flex flex-col gap-2 shrink-0">
              <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                {copy.groups.personalization}
              </h2>
              <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
                {/* Local-only greeting / editable display name */}
                <div className="px-4 py-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <ProfileAvatar
                      src={oauthAvatarUrl}
                      label={settings.displayName || oauthEmail || ''}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {copy.profile.greeting(settings.displayName ?? '')}
                      </p>
                      <p className="text-[11px] text-text-muted leading-snug">
                        {copy.profile.localNote}
                      </p>
                    </div>
                    {!editingDisplayName && (
                      <button
                        type="button"
                        onClick={() => {
                          setDisplayNameDraft(settings.displayName ?? '');
                          setEditingDisplayName(true);
                        }}
                        className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-accent-text hover:opacity-80 tactile-utility tactile-focus cursor-pointer shrink-0"
                      >
                        {copy.profile.editAction}
                      </button>
                    )}
                  </div>

                  {editingDisplayName && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const cleaned = displayNameDraft.trim().slice(0, 40);
                        patchSettings({ displayName: cleaned });
                        setEditingDisplayName(false);
                      }}
                      className="flex items-center gap-2 pt-1 flex-wrap"
                    >
                      <input
                        type="text"
                        value={displayNameDraft}
                        onChange={(e) => setDisplayNameDraft(e.target.value)}
                        maxLength={40}
                        autoFocus
                        placeholder={copy.profile.placeholder}
                        aria-label={copy.profile.placeholder}
                        className="flex-1 min-w-[140px] min-h-[44px] px-3.5 rounded-xl bg-surface-recessed border border-border-subtle text-sm text-foreground outline-none focus:border-primary"
                      />
                      <button
                        type="submit"
                        className="min-h-[44px] px-4 rounded-full bg-action-bg text-action-fg text-xs font-semibold tactile-primary tactile-focus cursor-pointer"
                      >
                        {copy.profile.saveAction}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingDisplayName(false)}
                        className="min-h-[44px] px-3 rounded-full border border-border-subtle bg-surface-recessed text-xs font-semibold text-foreground cursor-pointer"
                      >
                        {copy.profile.cancelAction}
                      </button>
                    </form>
                  )}
                </div>

                <div>
                  <SettingsNavRow
                    icon={<BookOpen size={17} />}
                    title={copy.guruTitle}
                    summary={activeGuruLabel}
                    onClick={() => setSubView('guru')}
                  />
                  <p className="px-4 pb-3 -mt-1 text-[11px] text-text-muted leading-snug">
                    {copy.guruPrivacyNote}
                  </p>
                </div>
              </div>
            </section>

            {/* 2. Practice */}
            <section className="flex flex-col gap-2 shrink-0">
              <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                {copy.groups.practice}
              </h2>
              <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
                <button
                  type="button"
                  onClick={onOpenTargetSheet}
                  className="w-full p-4 flex items-center gap-3.5 text-left tactile-row tactile-focus cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-full bg-secondary/20 text-foreground flex items-center justify-center shrink-0">
                    <Target size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-text-muted">
                        {copy.dailyTargetTitle}
                      </span>
                      <span className="text-xs text-accent-text font-semibold shrink-0">
                        {copy.heroEditTargetAction} →
                      </span>
                    </div>
                    <p className="text-[15px] font-semibold text-foreground tracking-tight mt-0.5 leading-snug">
                      {formatHeroTarget(target, strings)}
                    </p>
                    <p className="text-[11px] text-text-muted mt-0.5 leading-snug">
                      {copy.dailyTargetSubtitle}
                    </p>
                  </div>
                </button>

                <div>
                  <button
                    type="button"
                    onClick={() => setMantraListOpen((o) => !o)}
                    aria-expanded={mantraListOpen}
                    className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-full bg-secondary/20 text-foreground flex items-center justify-center shrink-0">
                      <Sparkles size={17} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-foreground">
                        {copy.defaultNaamTitle}
                      </span>
                      <span className="block text-xs text-text-muted truncate">
                        {normalizeNaamDisplayText(activeMantra.name)}
                      </span>
                    </span>
                    <ChevronRight
                      size={16}
                      className={`text-text-muted shrink-0 transition-transform motion-reduce:transition-none ${
                        mantraListOpen ? 'rotate-90' : ''
                      }`}
                    />
                  </button>

                  {mantraListOpen && (
                    <div className="px-4 pb-3 pt-1 flex flex-col gap-1 bg-surface-recessed border-t border-divider max-h-56 overflow-y-auto">
                      {mantras.map((m) => {
                        const isSelected = m.id === selectedMantraId;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleSelectMantra(m.id)}
                            className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-medium cursor-pointer tactile-focus ${
                              isSelected
                                ? 'bg-action-bg text-action-fg font-semibold'
                                : 'text-foreground hover:bg-surface-muted/60'
                            }`}
                          >
                            <span className="truncate">
                              {normalizeNaamDisplayText(m.name)}
                            </span>
                            {isSelected && <Check size={14} className="shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <SettingsNavRow
                  icon={<Compass size={17} />}
                  title={copy.sections.practices}
                  summary={practicesSummary}
                  onClick={() => setSubView('practices')}
                />
                <SettingsNavRow
                  icon={<Sliders size={17} />}
                  title={copy.sections.timer}
                  summary={timerSummary}
                  onClick={() => setSubView('timer')}
                />
              </div>
            </section>

            {/* 3. Preferences */}
            <section className="flex flex-col gap-2 shrink-0">
              <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                {copy.groups.preferences}
              </h2>
              <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
                <SettingsNavRow
                  icon={<Bell size={17} />}
                  iconBgClass="bg-secondary/20"
                  title={copy.sections.reminders}
                  summary={remindersSummary}
                  onClick={() => setSubView('reminders')}
                />
                <SettingsNavRow
                  icon={<Palette size={17} />}
                  title={copy.sections.appearance}
                  summary={appearanceSummary}
                  onClick={() => setSubView('appearance')}
                />
                <SettingsNavRow
                  icon={<Globe size={17} />}
                  title={copy.sections.language}
                  summary={languageSummary}
                  onClick={() => setSubView('language')}
                />
              </div>
            </section>

            {/* 4. Account & Data */}
            <section className="flex flex-col gap-2 shrink-0">
              <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                {copy.groups.accountAndData}
              </h2>
              <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
                <SettingsNavRow
                  icon={<User size={17} />}
                  title={copy.sections.account}
                  summary={
                    isCloudSyncFeatureEnabled
                      ? copy.accountSubtitleCloud
                      : copy.accountSubtitle
                  }
                  onClick={() => setSubView('account')}
                />
                <SettingsNavRow
                  icon={<HardDrive size={17} />}
                  title={copy.dataBackup.title}
                  summary={copy.dataBackup.summary}
                  onClick={() => setSubView('data')}
                />
              </div>
            </section>

            {/* 5. About & Support */}
            <section className="flex flex-col gap-2 shrink-0">
              <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                {copy.groups.aboutAndSupport}
              </h2>
              <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card overflow-hidden">
                <SettingsNavRow
                  icon={<Info size={17} />}
                  title={copy.sections.support}
                  summary={copy.summaries.supportSubtitle(copy.versionLabel)}
                  onClick={() => setSubView('support')}
                />
              </div>
            </section>

            {/* Quiet Footer */}
            <footer className="shrink-0 pt-1 pb-2 flex items-center justify-center gap-1.5 text-xs text-text-muted">
              <BrandTitle />
              <span>· {copy.versionLabel}</span>
            </footer>
          </>
        )}

        {/* Sub-view 1: Practices */}
        {subView === 'practices' && (
          <div className="shrink-0 rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
            <div className="px-4 py-2.5 flex items-center gap-2.5 bg-surface-recessed/60">
              <Compass size={14} className="text-accent-text shrink-0" />
              <span className="text-[11px] text-text-muted">
                {copy.practicesSubtitle}
              </span>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {copy.naamJapToggleTitle}
                </span>
                <span className="block text-xs text-text-muted">
                  {copy.naamJapToggleSubtitle}
                </span>
              </span>
              <SettingsToggle
                checked={settings.naamJapEnabled}
                label={copy.naamJapToggleTitle}
                onToggle={() => {
                  const nextVal = !settings.naamJapEnabled;
                  patchSettings({
                    naamJapEnabled: nextVal,
                    naamLogEnabled: nextVal,
                    naamJapMerged: true,
                    activeHomePractice:
                      !nextVal && settings.mantraEnabled ? 'mantra' : 'naam',
                  });
                }}
              />
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {copy.mantraPracticeToggleTitle}
                </span>
                <span className="block text-xs text-text-muted leading-snug">
                  {selectedGuruId === 'none'
                    ? copy.mantraPracticeUninitiatedNote
                    : copy.mantraPracticeToggleSubtitle}
                </span>
              </span>
              <SettingsToggle
                checked={settings.mantraEnabled}
                label={copy.mantraPracticeToggleTitle}
                onToggle={() =>
                  patchSettings({
                    mantraEnabled: !settings.mantraEnabled,
                    activeHomePractice: !settings.mantraEnabled
                      ? settings.activeHomePractice
                      : 'naam',
                  })
                }
              />
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {copy.brahmacharyaToggleTitle}
                </span>
                <span className="block text-xs text-text-muted">
                  {copy.brahmacharyaToggleSubtitle}
                </span>
              </span>
              <SettingsToggle
                checked={settings.brahmacharyaEnabled}
                label={copy.brahmacharyaToggleTitle}
                onToggle={() =>
                  patchSettings({
                    brahmacharyaEnabled: !settings.brahmacharyaEnabled,
                  })
                }
              />
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {copy.sleepWakeToggleTitle}
                </span>
                <span className="block text-xs text-text-muted">
                  {copy.sleepWakeToggleSubtitle}
                </span>
              </span>
              <SettingsToggle
                checked={settings.sleepWakeEnabled}
                label={copy.sleepWakeToggleTitle}
                onToggle={() =>
                  patchSettings({
                    sleepWakeEnabled: !settings.sleepWakeEnabled,
                  })
                }
              />
            </div>
          </div>
        )}

        {/* Sub-view 2: Reminders */}
        {subView === 'reminders' && (
          <div className="shrink-0 rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
            <div className="px-4 py-3 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-secondary/20 text-foreground flex items-center justify-center shrink-0">
                <Bell size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {copy.remindersSection.masterTitle}
                </span>
                <span className="block text-xs text-text-muted leading-snug">
                  {notificationPermission === 'unsupported'
                    ? copy.notificationsUnsupported
                    : notificationPermission === 'denied'
                      ? copy.notificationsBlocked
                      : copy.remindersSection.masterSubtitle}
                </span>
              </span>
              <SettingsToggle
                checked={settings.reminders.masterEnabled}
                label={copy.remindersSection.masterTitle}
                onToggle={handleToggleMasterReminders}
              />
            </div>

            {!settings.reminders.masterEnabled ? (
              <p className="px-4 py-3 text-xs text-text-muted leading-relaxed bg-surface-recessed/50">
                {copy.remindersSection.masterOffNote}
              </p>
            ) : (
              <>
                <div className="px-4 py-3 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Moon size={16} className="text-accent-text shrink-0" />
                      <div className="min-w-0">
                        <span className="block text-sm font-semibold text-foreground">
                          {copy.remindersSection.quietHoursTitle}
                        </span>
                        <span className="block text-xs text-text-muted">
                          {copy.remindersSection.quietHoursSubtitle}
                        </span>
                      </div>
                    </div>
                    <SettingsToggle
                      checked={settings.reminders.quietHoursEnabled}
                      label={copy.remindersSection.quietHoursTitle}
                      onToggle={() =>
                        patchReminders({
                          quietHoursEnabled: !settings.reminders.quietHoursEnabled,
                        })
                      }
                    />
                  </div>

                  {settings.reminders.quietHoursEnabled && (
                    <div className="grid grid-cols-1 @[340px]:grid-cols-2 gap-2">
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-medium text-text-muted">
                          {copy.remindersSection.quietStartLabel}
                        </span>
                        <SettingsTimePicker
                          value={settings.reminders.quietStart}
                          ariaLabel={copy.remindersSection.quietStartLabel}
                          onChange={(t) => patchReminders({ quietStart: t })}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-medium text-text-muted">
                          {copy.remindersSection.quietEndLabel}
                        </span>
                        <SettingsTimePicker
                          value={settings.reminders.quietEnd}
                          ariaLabel={copy.remindersSection.quietEndLabel}
                          onChange={(t) => patchReminders({ quietEnd: t })}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-foreground">
                      {copy.remindersSection.vibrationLabel}
                    </span>
                    {!vibrationSupported && (
                      <span className="block text-[11px] text-text-muted">
                        {copy.remindersSection.vibrationUnsupported}
                      </span>
                    )}
                  </div>
                  <SettingsToggle
                    checked={
                      settings.reminders.vibrationEnabled && vibrationSupported
                    }
                    disabled={!vibrationSupported}
                    label={copy.remindersSection.vibrationLabel}
                    onToggle={() =>
                      patchReminders({
                        vibrationEnabled: !settings.reminders.vibrationEnabled,
                      })
                    }
                  />
                </div>

                <div className="px-4 py-3 flex flex-col gap-3 bg-surface-recessed/45">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                    {copy.remindersSection.perPracticeHeading}
                  </span>

                  {!anyPracticeEnabled && (
                    <p className="text-xs text-text-muted">
                      {copy.remindersSection.allPracticesOffNote}
                    </p>
                  )}

                  {naamPracticeVisible && (
                    <>
                      <PracticeReminderCard
                        title={copy.remindersSection.naamTargetTitle}
                        description={copy.remindersSection.naamTargetDescription}
                        schedule={settings.reminders.naamJapTarget}
                        titlePlaceholder={
                          copy.remindersSection.customTitlePlaceholders.naamJap
                        }
                        messagePlaceholder={
                          copy.remindersSection.customMessagePlaceholders.naamJap
                        }
                        timeAriaLabel={copy.remindersSection.naamTargetTimeLabel}
                        statusNote={
                          <p
                            className={`text-[11px] font-medium leading-snug ${
                              targetSuppressedToday
                                ? 'text-accent-text'
                                : 'text-text-muted'
                            }`}
                          >
                            {targetSuppressedToday
                              ? copy.remindersSection.naamTargetSuppressedNote
                              : copy.remindersSection.naamTargetArmedNote(
                                  formatTime12Hour(
                                    settings.reminders.naamJapTarget.time
                                  )
                                )}
                          </p>
                        }
                        onChange={(next) =>
                          patchReminders({ naamJapTarget: next })
                        }
                      />

                      <div className="rounded-2xl border border-border-subtle bg-surface p-3.5 flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="block text-xs font-semibold text-foreground">
                              {copy.remindersSection.naamNudgesTitle}
                            </span>
                            <span className="block text-[11px] text-text-muted mt-0.5 leading-snug">
                              {copy.remindersSection.naamNudgesDescription}
                            </span>
                          </div>
                          <SettingsToggle
                            checked={settings.reminders.naamJapNudges.enabled}
                            label={copy.remindersSection.naamNudgesTitle}
                            onToggle={() =>
                              patchReminders({
                                naamJapNudges: {
                                  ...settings.reminders.naamJapNudges,
                                  enabled:
                                    !settings.reminders.naamJapNudges.enabled,
                                },
                              })
                            }
                          />
                        </div>

                        {settings.reminders.naamJapNudges.enabled && (
                          <div className="flex flex-col gap-3 pt-1 border-t border-divider">
                            <div className="flex flex-col gap-1.5">
                              <span className="text-[11px] font-medium text-text-muted">
                                {copy.remindersSection.naamNudgesIntervalLabel}
                              </span>
                              <div className="grid grid-cols-2 @[340px]:grid-cols-4 gap-1.5">
                                {(
                                  [
                                    '30m',
                                    '1h',
                                    '2h',
                                    'custom',
                                  ] as KeepChantingInterval[]
                                ).map((interval) => {
                                  const active =
                                    settings.reminders.naamJapNudges.interval ===
                                    interval;
                                  return (
                                    <button
                                      key={interval}
                                      type="button"
                                      aria-pressed={active}
                                      onClick={() =>
                                        patchReminders({
                                          naamJapNudges: {
                                            ...settings.reminders.naamJapNudges,
                                            interval,
                                          },
                                        })
                                      }
                                      className={`min-h-[44px] px-1 rounded-xl text-[11px] font-semibold border tactile-secondary tactile-focus cursor-pointer whitespace-nowrap ${
                                        active
                                          ? 'bg-action-bg text-action-fg border-border-action'
                                          : 'bg-surface-recessed text-foreground border-border-subtle'
                                      }`}
                                    >
                                      {
                                        copy.remindersSection.naamNudgesIntervals[
                                          interval
                                        ]
                                      }
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 @[340px]:grid-cols-2 gap-2">
                              <div className="flex flex-col gap-1">
                                <span className="text-[11px] font-medium text-text-muted">
                                  {
                                    copy.remindersSection
                                      .naamNudgesWindowStartLabel
                                  }
                                </span>
                                <SettingsTimePicker
                                  value={
                                    settings.reminders.naamJapNudges.windowStart
                                  }
                                  ariaLabel={
                                    copy.remindersSection
                                      .naamNudgesWindowStartLabel
                                  }
                                  onChange={(t) =>
                                    patchReminders({
                                      naamJapNudges: {
                                        ...settings.reminders.naamJapNudges,
                                        windowStart: t,
                                      },
                                    })
                                  }
                                />
                              </div>
                              <div className="flex flex-col gap-1">
                                <span className="text-[11px] font-medium text-text-muted">
                                  {
                                    copy.remindersSection
                                      .naamNudgesWindowEndLabel
                                  }
                                </span>
                                <SettingsTimePicker
                                  value={
                                    settings.reminders.naamJapNudges.windowEnd
                                  }
                                  ariaLabel={
                                    copy.remindersSection
                                      .naamNudgesWindowEndLabel
                                  }
                                  onChange={(t) =>
                                    patchReminders({
                                      naamJapNudges: {
                                        ...settings.reminders.naamJapNudges,
                                        windowEnd: t,
                                      },
                                    })
                                  }
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="block text-[11px] font-medium text-text-muted">
                                  {copy.remindersSection.naamNudgesCapLabel}
                                </span>
                                <span className="block text-xs font-semibold text-foreground tabular-nums">
                                  {copy.remindersSection.naamNudgesCapValue(
                                    formatNumber(
                                      settings.reminders.naamJapNudges.dailyCap
                                    )
                                  )}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  aria-label={
                                    copy.remindersSection
                                      .naamNudgesCapDecreaseAria
                                  }
                                  onClick={() =>
                                    patchReminders({
                                      naamJapNudges: {
                                        ...settings.reminders.naamJapNudges,
                                        dailyCap: Math.max(
                                          1,
                                          settings.reminders.naamJapNudges
                                            .dailyCap - 1
                                        ),
                                      },
                                    })
                                  }
                                  className="w-11 h-11 rounded-xl border border-border-subtle bg-surface-recessed text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer"
                                >
                                  <Minus size={14} />
                                </button>
                                <button
                                  type="button"
                                  aria-label={
                                    copy.remindersSection
                                      .naamNudgesCapIncreaseAria
                                  }
                                  onClick={() =>
                                    patchReminders({
                                      naamJapNudges: {
                                        ...settings.reminders.naamJapNudges,
                                        dailyCap: Math.min(
                                          24,
                                          settings.reminders.naamJapNudges
                                            .dailyCap + 1
                                        ),
                                      },
                                    })
                                  }
                                  className="w-11 h-11 rounded-xl border border-border-subtle bg-surface-recessed text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer"
                                >
                                  <Plus size={14} />
                                </button>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-divider">
                              <span
                                className={`text-[11px] font-medium flex-1 min-w-[140px] ${
                                  nudgesActive
                                    ? 'text-foreground'
                                    : 'text-text-muted'
                                }`}
                              >
                                {nudgesPausedToday
                                  ? copy.remindersSection.naamNudgesPausedNote
                                  : copy.remindersSection.naamNudgesActiveNote}
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  patchReminders({
                                    naamJapNudges: {
                                      ...settings.reminders.naamJapNudges,
                                      pausedDate: nudgesPausedToday
                                        ? null
                                        : todayStr,
                                    },
                                  })
                                }
                                className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 tactile-secondary tactile-focus cursor-pointer shrink-0 ${
                                  nudgesPausedToday
                                    ? 'bg-action-bg text-action-fg border-border-action'
                                    : 'bg-surface-recessed text-foreground border-border-subtle'
                                }`}
                              >
                                <PauseCircle size={14} />
                                <span>
                                  {nudgesPausedToday
                                    ? copy.remindersSection.resumeNudgesButton
                                    : copy.remindersSection.pauseForTodayButton}
                                </span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {settings.mantraEnabled && (
                    <PracticeReminderCard
                      title={copy.remindersSection.mantraDailyTitle}
                      description={copy.remindersSection.mantraDailyDescription}
                      schedule={settings.reminders.mantraDaily}
                      titlePlaceholder={
                        copy.remindersSection.customTitlePlaceholders.mantra
                      }
                      messagePlaceholder={
                        copy.remindersSection.customMessagePlaceholders.mantra
                      }
                      timeAriaLabel={copy.remindersSection.mantraDailyTitle}
                      onChange={(next) => patchReminders({ mantraDaily: next })}
                    />
                  )}

                  {settings.brahmacharyaEnabled && (
                    <PracticeReminderCard
                      title={copy.remindersSection.brahmacharyaDailyTitle}
                      description={
                        copy.remindersSection.brahmacharyaDailyDescription
                      }
                      schedule={settings.reminders.brahmacharyaDaily}
                      titlePlaceholder={
                        copy.remindersSection.customTitlePlaceholders.brahmacharya
                      }
                      messagePlaceholder={
                        copy.remindersSection.customMessagePlaceholders
                          .brahmacharya
                      }
                      timeAriaLabel={
                        copy.remindersSection.brahmacharyaDailyTitle
                      }
                      onChange={(next) =>
                        patchReminders({ brahmacharyaDaily: next })
                      }
                    />
                  )}

                  {settings.sleepWakeEnabled && (
                    <PracticeReminderCard
                      title={copy.remindersSection.wakeUpDailyTitle}
                      description={copy.remindersSection.wakeUpDailyDescription}
                      schedule={settings.reminders.wakeUpDaily}
                      titlePlaceholder={
                        copy.remindersSection.customTitlePlaceholders.wakeUp
                      }
                      messagePlaceholder={
                        copy.remindersSection.customMessagePlaceholders.wakeUp
                      }
                      timeAriaLabel={copy.remindersSection.wakeUpDailyTitle}
                      onChange={(next) => patchReminders({ wakeUpDaily: next })}
                    />
                  )}

                  <p className="text-[11px] text-text-muted leading-relaxed px-0.5">
                    {copy.notificationsHonestNote}
                  </p>
                </div>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowRemindersNotice(true)}
              className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                <BellOff size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground leading-snug">
                  {copy.remindersTroubleRow.title}
                </span>
                <span className="block text-xs text-text-muted leading-snug">
                  {copy.remindersTroubleRow.subtitle}
                </span>
              </span>
              <ChevronRight size={16} className="text-text-muted shrink-0" />
            </button>
          </div>
        )}

        {/* Sub-view 3: Appearance & Feel */}
        {subView === 'appearance' && (
          <div className="shrink-0 rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
            <div className="px-4 py-3 flex flex-col gap-2.5">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-secondary/20 text-foreground flex items-center justify-center shrink-0">
                  <Palette size={17} />
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {copy.themeTitle}
                </span>
              </div>
              <div className="flex p-1 rounded-xl bg-surface-muted border border-border-subtle gap-1">
                {(['light', 'dark', 'system'] as ThemePreference[]).map((opt) => {
                  const active = settings.themePreference === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => patchSettings({ themePreference: opt })}
                      className={`flex-1 min-h-[40px] rounded-lg text-[11px] @[340px]:text-xs font-semibold cursor-pointer tactile-focus transition-colors motion-reduce:transition-none ${
                        active
                          ? 'bg-action-bg text-action-fg'
                          : 'text-text-muted hover:text-foreground'
                      }`}
                    >
                      {copy.themeOptions[opt]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-4 py-3 flex flex-col gap-2.5">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                  <Calendar size={17} />
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {copy.weekStartTitle}
                </span>
              </div>
              <div className="flex p-1 rounded-xl bg-surface-muted border border-border-subtle gap-1">
                {(['monday', 'sunday'] as WeekStartDay[]).map((opt) => {
                  const active = settings.weekStart === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => patchSettings({ weekStart: opt })}
                      className={`flex-1 min-h-[40px] rounded-lg text-[11px] @[340px]:text-xs font-semibold cursor-pointer tactile-focus transition-colors motion-reduce:transition-none ${
                        active
                          ? 'bg-action-bg text-action-fg'
                          : 'text-text-muted hover:text-foreground'
                      }`}
                    >
                      {copy.weekStartOptions[opt]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-4 py-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                    <Sparkles size={17} />
                  </span>
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-foreground">
                      {copy.pressAnimationTitle}
                    </span>
                    <span className="block text-xs text-text-muted leading-snug">
                      {osReducedMotion
                        ? copy.motionOsReducedNote
                        : copy.pressAnimationSubtitle}
                    </span>
                  </div>
                </div>
                <SettingsToggle
                  checked={settings.tactileFeedback}
                  label={copy.pressAnimationTitle}
                  onToggle={() =>
                    patchSettings({
                      tactileFeedback: !settings.tactileFeedback,
                    })
                  }
                />
              </div>

              <div className="pl-12 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-text-muted">
                  {copy.alwaysReduceMotionLabel}
                </span>
                <SettingsToggle
                  checked={settings.alwaysReduceMotion}
                  label={copy.alwaysReduceMotionLabel}
                  onToggle={() =>
                    patchSettings({
                      alwaysReduceMotion: !settings.alwaysReduceMotion,
                    })
                  }
                />
              </div>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                  <Smartphone size={17} />
                </span>
                <div className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {copy.hapticVibrationTitle}
                  </span>
                  <span className="block text-xs text-text-muted leading-snug">
                    {vibrationSupported
                      ? copy.hapticVibrationSubtitle
                      : copy.vibrationUnsupported}
                  </span>
                </div>
              </div>
              <SettingsToggle
                checked={settings.vibrationFeedback && vibrationSupported}
                disabled={!vibrationSupported}
                label={copy.hapticVibrationTitle}
                onToggle={() =>
                  patchSettings({
                    vibrationFeedback: !settings.vibrationFeedback,
                  })
                }
              />
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                  <Volume2 size={17} />
                </span>
                <div className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {copy.soundTitle}
                  </span>
                  <span className="block text-xs text-text-muted leading-snug">
                    {copy.soundSubtitle}
                  </span>
                </div>
              </div>
              <SettingsToggle
                checked={settings.soundCues}
                label={copy.soundTitle}
                onToggle={() =>
                  patchSettings({ soundCues: !settings.soundCues })
                }
              />
            </div>
          </div>
        )}

        {/* Sub-view 4: Timer & Sessions */}
        {subView === 'timer' && (
          <div className="shrink-0 rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
            <div className="px-4 py-3 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-secondary/20 text-foreground flex items-center justify-center shrink-0">
                <SunMoon size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {copy.keepScreenOnTitle}
                </span>
                <span className="block text-xs text-text-muted">
                  {wakeLockSupported
                    ? copy.keepScreenOnSubtitle
                    : copy.keepScreenOnUnsupported}
                </span>
              </span>
              <SettingsToggle
                checked={settings.keepScreenOn && wakeLockSupported}
                disabled={!wakeLockSupported}
                label={copy.keepScreenOnTitle}
                onToggle={() =>
                  patchSettings({ keepScreenOn: !settings.keepScreenOn })
                }
              />
            </div>

            <div className="px-4 py-3 flex flex-col gap-2.5">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                  <Sliders size={17} />
                </span>
                <div className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {copy.pauseAtEachMalaTitle}
                  </span>
                  <span className="block text-xs text-text-muted">
                    {copy.pauseAtEachMalaSubtitle}
                  </span>
                </div>
              </div>
              <div className="flex p-1 rounded-xl bg-surface-muted border border-border-subtle gap-1">
                {(['off', 'short', 'long'] as MaalaPauseMode[]).map((mode) => {
                  const active = settings.maalaPauseMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        patchSettings({
                          maalaPauseMode: mode,
                          maalaCompletionHold: mode !== 'off',
                        })
                      }
                      className={`flex-1 min-h-[40px] rounded-lg text-[11px] @[340px]:text-xs font-semibold cursor-pointer tactile-focus transition-colors motion-reduce:transition-none ${
                        active
                          ? 'bg-action-bg text-action-fg'
                          : 'text-text-muted hover:text-foreground'
                      }`}
                    >
                      {copy.pauseAtEachMalaOptions[mode]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-foreground">
                {copy.timerAutoModalLabel}
              </span>
              <SettingsToggle
                checked={settings.timerCompletionAutoModal}
                label={copy.timerAutoModalLabel}
                onToggle={() =>
                  patchSettings({
                    timerCompletionAutoModal: !settings.timerCompletionAutoModal,
                  })
                }
              />
            </div>

            <div className="px-4 py-3 flex items-start gap-3">
              <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                <RotateCcw size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {copy.rolloverTitle}
                </span>
                <span className="block text-xs text-text-muted leading-relaxed">
                  {copy.rolloverNote}
                </span>
              </span>
            </div>
          </div>
        )}

        {/* Sub-view 5: Language */}
        {subView === 'language' && (
          <div className="shrink-0 rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
            <button
              type="button"
              onClick={() => patchSettings({ language: 'en' })}
              className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
            >
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                  appLanguage === 'en'
                    ? 'bg-secondary/20 text-foreground'
                    : 'bg-surface-muted text-foreground'
                }`}
              >
                <Globe size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground leading-snug">
                  {copy.appLanguageEnglish}
                </span>
              </span>
              {appLanguage === 'en' && (
                <Check size={16} className="text-accent-text shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => patchSettings({ language: 'hi' })}
              className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
            >
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                  appLanguage === 'hi'
                    ? 'bg-secondary/20 text-foreground'
                    : 'bg-surface-muted text-foreground'
                }`}
              >
                <Globe size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground leading-snug">
                  {copy.appLanguageHindi}
                </span>
              </span>
              {appLanguage === 'hi' && (
                <Check size={16} className="text-accent-text shrink-0" />
              )}
            </button>
          </div>
        )}

        {/* Sub-view 6: Your Guru (optional) */}
        {subView === 'guru' && (
          <div className="shrink-0 rounded-[24px] border border-border-subtle bg-surface shadow-card overflow-hidden">
            <div className="px-4 py-3 bg-surface-recessed/60 border-b border-divider flex flex-col gap-1">
              <p className="text-xs text-foreground font-medium leading-snug">
                {copy.guruPrivacyNote}
              </p>
              <p className="text-[11px] text-text-muted leading-snug">
                {copy.guruChangeHint}
              </p>
            </div>

            <div className="p-3 flex flex-col gap-1.5">
              {GURUS.map((g) => {
                const active = selectedGuruId === g.id;
                const localized = getLocalizedGuruText(g, locale);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleSelectGuru(g.id)}
                    className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left text-xs cursor-pointer tactile-row tactile-focus ${
                      active
                        ? 'bg-action-bg text-action-fg font-semibold'
                        : 'text-foreground hover:bg-surface-muted/60'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{localized.name}</span>
                      <span
                        className={`block text-[11px] truncate ${
                          active ? 'opacity-80' : 'text-text-muted'
                        }`}
                      >
                        {localized.location}
                      </span>
                    </span>
                    {active && <Check size={14} className="shrink-0" />}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => handleSelectGuru('none')}
                className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left text-xs cursor-pointer tactile-row tactile-focus ${
                  selectedGuruId === 'none'
                    ? 'bg-action-bg text-action-fg font-semibold'
                    : 'text-foreground hover:bg-surface-muted/60'
                }`}
              >
                <span>{copy.guruNotInitiated}</span>
                {selectedGuruId === 'none' && <Check size={14} className="shrink-0" />}
              </button>
            </div>
          </div>
        )}

        {/* Sub-view 6b: Account & Cloud Sync */}
        {subView === 'account' && (
          <CloudAccountSubView
            onStatus={showTempMessage}
            onOpenAuth={onOpenAuth}
          />
        )}

        {/* Sub-view 6c: Data / Backup */}
        {subView === 'data' && (
          <div className="shrink-0 rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
            <div className="px-4 py-3 bg-surface-recessed/60">
              <p className="text-xs text-text-muted leading-relaxed">
                {copy.dataBackup.evictionNote}
              </p>
            </div>
            <LocalBackupRows onStatus={showTempMessage} />
          </div>
        )}

        {/* Sub-view 7: About & Support */}
        {subView === 'support' && (
          <div className="shrink-0 rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
            <button
              type="button"
              onClick={handleOpenFeedbackDialog}
              className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                <MessageSquare size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground leading-snug">
                  {copy.feedbackTitle}
                </span>
                <span className="block text-xs text-text-muted leading-snug">
                  {copy.feedbackSubtitle}
                </span>
              </span>
              <ChevronRight size={16} className="text-text-muted shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => showTempMessage(copy.rateArrivingSoonToast)}
              className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                <Star size={17} />
              </span>
              <span className="min-w-0 flex-1 flex flex-col @[340px]:flex-row @[340px]:items-center justify-between gap-1.5 @[340px]:gap-2">
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground leading-snug">
                    {copy.rateTitle}
                  </span>
                  <span className="block text-xs text-text-muted leading-snug">
                    {copy.rateSubtitle}
                  </span>
                </span>
                <ArrivingSoonPill label={copy.arrivingSoonBadge} />
              </span>
            </button>

            <button
              type="button"
              onClick={() => showTempMessage(copy.shareArrivingSoonToast)}
              className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-secondary/20 text-foreground flex items-center justify-center shrink-0">
                <Heart size={17} />
              </span>
              <span className="min-w-0 flex-1 flex flex-col @[340px]:flex-row @[340px]:items-center justify-between gap-1.5 @[340px]:gap-2">
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground leading-snug">
                    {copy.shareTitle}
                  </span>
                  <span className="block text-xs text-text-muted leading-snug">
                    {copy.shareSubtitle}
                  </span>
                </span>
                <ArrivingSoonPill label={copy.arrivingSoonBadge} />
              </span>
            </button>

            <div>
              <button
                type="button"
                onClick={() =>
                  setSupportExpanded((p) => (p === 'privacy' ? null : 'privacy'))
                }
                aria-expanded={supportExpanded === 'privacy'}
                className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
              >
                <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                  <ShieldCheck size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    {copy.privacyPolicyTitle}
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className={`text-text-muted shrink-0 transition-transform motion-reduce:transition-none ${
                    supportExpanded === 'privacy' ? 'rotate-90' : ''
                  }`}
                />
              </button>
              {supportExpanded === 'privacy' && (
                <div className="px-4 py-3 bg-surface-recessed border-t border-divider flex flex-col gap-2">
                  <p className="text-xs text-text-muted leading-relaxed">
                    {copy.privacyPolicySummary}
                  </p>
                  <a
                    href="https://www.bhajantracker.com/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (
                        typeof navigator !== 'undefined' &&
                        navigator.onLine === false
                      ) {
                        e.preventDefault();
                        showTempMessage(copy.offlineLegalMessage);
                      }
                    }}
                    className="self-start min-h-[44px] inline-flex items-center text-xs font-semibold text-accent-text underline underline-offset-2 tactile-focus"
                  >
                    {copy.readFullPrivacyLink}
                  </a>
                </div>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() =>
                  setSupportExpanded((p) => (p === 'terms' ? null : 'terms'))
                }
                aria-expanded={supportExpanded === 'terms'}
                className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
              >
                <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                  <FileText size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    {copy.termsTitle}
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className={`text-text-muted shrink-0 transition-transform motion-reduce:transition-none ${
                    supportExpanded === 'terms' ? 'rotate-90' : ''
                  }`}
                />
              </button>
              {supportExpanded === 'terms' && (
                <div className="px-4 py-3 bg-surface-recessed border-t border-divider flex flex-col gap-2">
                  <p className="text-xs text-text-muted leading-relaxed">
                    {copy.termsSummary}
                  </p>
                  <a
                    href="https://www.bhajantracker.com/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (
                        typeof navigator !== 'undefined' &&
                        navigator.onLine === false
                      ) {
                        e.preventDefault();
                        showTempMessage(copy.offlineLegalMessage);
                      }
                    }}
                    className="self-start min-h-[44px] inline-flex items-center text-xs font-semibold text-accent-text underline underline-offset-2 tactile-focus"
                  >
                    {copy.readFullTermsLink}
                  </a>
                </div>
              )}
            </div>

            <div className="min-h-[52px] px-4 py-3 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                <Info size={17} />
              </span>
              <span className="min-w-0 flex-1 text-sm font-semibold text-foreground">
                {copy.versionTitle}
              </span>
              <span className="text-xs font-medium text-text-muted tabular-nums shrink-0">
                {copy.versionLabel}
              </span>
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Send Feedback Topic & Draft Dialog */}
      <AnimatePresence>
        {showFeedbackDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setIsTopicMenuOpen(false);
              setShowFeedbackDialog(false);
            }}
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end @[360px]:items-center justify-center p-3 @[360px]:p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="settings-feedback-dialog-title"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[88%] overflow-y-auto rounded-[28px] border border-border-subtle bg-surface p-5 flex flex-col gap-3.5 shadow-card [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    id="settings-feedback-dialog-title"
                    className="text-base font-semibold tracking-tight text-foreground"
                  >
                    {copy.feedbackDialog.title}
                  </h2>
                  <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
                    {copy.feedbackDialog.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsTopicMenuOpen(false);
                    setShowFeedbackDialog(false);
                  }}
                  aria-label={copy.feedbackDialog.closeAria}
                  className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 rounded-full flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer tactile-utility tactile-focus shrink-0"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Topic Dropdown */}
              <div className="relative flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  {copy.feedbackDialog.topicLabel}
                </span>
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={isTopicMenuOpen}
                  aria-label={copy.feedbackDialog.topicLabel}
                  onClick={() => setIsTopicMenuOpen((o) => !o)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl border border-border-subtle bg-surface-recessed flex items-center justify-between gap-2 text-left text-sm font-semibold text-foreground tactile-row tactile-focus cursor-pointer"
                >
                  <span className="truncate">
                    {copy.feedbackDialog.topics[feedbackTopic]}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`text-text-muted shrink-0 transition-transform motion-reduce:transition-none ${
                      isTopicMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isTopicMenuOpen && (
                  <div
                    role="listbox"
                    aria-label={copy.feedbackDialog.topicListAria}
                    className="rounded-2xl border border-border-subtle bg-surface shadow-card p-1.5 flex flex-col gap-1"
                  >
                    {(
                      ['general', 'bug', 'feature'] as FeedbackTopic[]
                    ).map((topicKey) => {
                      const active = feedbackTopic === topicKey;
                      return (
                        <button
                          key={topicKey}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setFeedbackTopic(topicKey);
                            setIsTopicMenuOpen(false);
                          }}
                          className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-semibold cursor-pointer tactile-focus ${
                            active
                              ? 'bg-action-bg text-action-fg'
                              : 'text-foreground hover:bg-surface-muted/60'
                          }`}
                        >
                          <span>{copy.feedbackDialog.topics[topicKey]}</span>
                          {active && <Check size={14} className="shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Message Input */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="settings-feedback-message"
                  className="text-[11px] font-semibold uppercase tracking-wider text-text-muted"
                >
                  {copy.feedbackDialog.messageLabel}
                </label>
                <textarea
                  id="settings-feedback-message"
                  rows={3}
                  value={feedbackMessage}
                  onChange={(e) => setFeedbackMessage(e.target.value)}
                  placeholder={copy.feedbackDialog.messagePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-border-subtle bg-surface-recessed text-xs text-foreground placeholder:text-text-muted outline-none focus:border-primary resize-none"
                />
              </div>

              {/* Draft Preview */}
              <div className="rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 py-2.5 flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  {copy.feedbackDialog.draftPreviewLabel}
                </span>
                <pre className="text-[11px] text-foreground/90 whitespace-pre-wrap break-words font-sans leading-relaxed">
                  {feedbackDraft}
                </pre>
              </div>

              {/* Actions */}
              <div className="flex flex-col @[320px]:flex-row gap-2">
                <button
                  type="button"
                  onClick={handleCopyFeedbackDraft}
                  className="flex-1 min-h-[46px] px-4 py-2.5 rounded-full bg-action-bg text-action-fg text-xs font-semibold flex items-center justify-center gap-1.5 tactile-primary tactile-focus cursor-pointer"
                >
                  <Copy size={14} />
                  <span>{copy.feedbackDialog.copyDraftButton}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenMailClient}
                  className="flex-1 min-h-[46px] px-4 py-2.5 rounded-full bg-surface-recessed border border-border-subtle text-foreground text-xs font-semibold flex items-center justify-center gap-1.5 tactile-secondary tactile-focus cursor-pointer"
                >
                  <Mail size={14} />
                  <span>{copy.feedbackDialog.openMailButton}</span>
                </button>
              </div>

              <p className="text-[11px] text-text-muted text-center leading-snug">
                {copy.feedbackDialog.mailFallbackNote}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notice About Reminders Modal */}
      <AnimatePresence>
        {showRemindersNotice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowRemindersNotice(false)}
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end @[360px]:items-center justify-center p-3 @[360px]:p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="settings-reminders-notice-title"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[88%] overflow-y-auto rounded-[28px] border border-border-subtle bg-surface p-5 flex flex-col gap-4 shadow-card [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="w-11 h-11 rounded-2xl bg-saffron/15 border border-border-subtle text-saffron flex items-center justify-center shrink-0">
                  <Bell size={20} />
                </div>
                <button
                  type="button"
                  onClick={() => setShowRemindersNotice(false)}
                  aria-label={copy.remindersNoticeDialog.closeAria}
                  className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 rounded-full flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer tactile-utility tactile-focus shrink-0"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <h2
                  id="settings-reminders-notice-title"
                  className="text-lg font-semibold tracking-tight text-foreground"
                >
                  {copy.remindersNoticeDialog.title}
                </h2>
                {copy.remindersNoticeDialog.paragraphs.map((para, idx) => (
                  <p
                    key={idx}
                    className="text-xs text-text-muted leading-relaxed"
                  >
                    {para}
                  </p>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowRemindersNotice(false)}
                className="w-full min-h-[48px] py-3 px-5 rounded-full bg-action-bg text-action-fg text-sm font-semibold tactile-primary tactile-focus cursor-pointer"
              >
                {copy.remindersNoticeDialog.dismissButton}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CloudAccountSubView({
  onStatus,
  onOpenAuth,
}: {
  onStatus: (msg: string) => void;
  onOpenAuth?: () => void;
}) {
  const { strings } = useLocalizedStrings();
  const acc = strings.settings.account;
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userAvatarUrl, setUserAvatarUrl] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>(() =>
    getCloudSyncStatus()
  );
  const [busy, setBusy] = useState(false);
  const [exportedBeforeDelete, setExportedBeforeDelete] = useState(false);
  const [acknowledgedIrreversible, setAcknowledgedIrreversible] = useState(false);
  const [confirmDeleteMode, setConfirmDeleteMode] = useState<
    'cloud' | 'account' | null
  >(null);

  useEffect(() => {
    if (!isCloudSyncFeatureEnabled) return;
    let mounted = true;
    const loadUser = async () => {
      const user = await getCurrentUser();
      if (mounted) {
        setUserEmail(user?.email ?? null);
        setUserAvatarUrl(extractOAuthAvatarUrl(user?.user_metadata));
      }
    };
    void loadUser();

    const syncMeta = () => {
      setSyncStatus(getCloudSyncStatus());
    };
    window.addEventListener(BHAKTI_SYNC_UPDATED_EVENT, syncMeta);
    return () => {
      mounted = false;
      window.removeEventListener(BHAKTI_SYNC_UPDATED_EVENT, syncMeta);
    };
  }, []);

  const handleToggleSync = () => {
    const next = !syncStatus.enabled;
    setCloudSyncEnabled(next);
    setSyncStatus(getCloudSyncStatus());
    onStatus(next ? acc.syncEnabledToast : acc.syncPausedToast);
    if (next && isSupabaseConfigured && userEmail) {
      setBusy(true);
      void syncWithCloud({ savePreMergeSnapshot: true }).then((res) => {
        setBusy(false);
        setSyncStatus(getCloudSyncStatus());
        if (!('summary' in res)) {
          onStatus(res.error);
        } else {
          onStatus(
            acc.syncedSummaryToast(
              formatNumber(res.summary.entriesMerged),
              formatNumber(res.summary.mantraEntriesMerged),
              formatNumber(res.summary.brahmacharyaMerged),
              formatNumber(res.summary.wakeUpMerged)
            )
          );
        }
      });
    }
  };

  const handleSyncNow = async () => {
    setBusy(true);
    const res = await syncWithCloud({ savePreMergeSnapshot: true, force: true });
    setBusy(false);
    setSyncStatus(getCloudSyncStatus());
    if (!('summary' in res)) {
      onStatus(res.error);
      return;
    }
    onStatus(
      acc.syncedSummaryToast(
        formatNumber(res.summary.entriesMerged),
        formatNumber(res.summary.mantraEntriesMerged),
        formatNumber(res.summary.brahmacharyaMerged),
        formatNumber(res.summary.wakeUpMerged)
      )
    );
  };

  const handleSignOut = async () => {
    setBusy(true);
    await signOutCloud();
    setUserEmail(null);
    setUserAvatarUrl(null);
    setCloudSyncEnabled(false);
    setSyncStatus(getCloudSyncStatus());
    setBusy(false);
    onStatus(acc.signedOutToast);
  };

  const handleExportFirst = () => {
    try {
      downloadBackupJson();
      setExportedBeforeDelete(true);
      onStatus(acc.backupExportedToast);
    } catch {
      onStatus(acc.backupExportFailedToast);
    }
  };

  const handleDeleteCloudData = async () => {
    if (!exportedBeforeDelete) {
      onStatus(acc.exportRequiredToast);
      return;
    }
    if (!acknowledgedIrreversible) {
      onStatus(acc.acknowledgeRequiredToast);
      return;
    }
    const mode = confirmDeleteMode;
    setBusy(true);
    const res = await deleteCloudAccountData();
    setBusy(false);
    if (!('ok' in res) || !res.ok) {
      onStatus('error' in res ? res.error : acc.deleteCloudFailedToast);
      return;
    }
    setConfirmDeleteMode(null);
    setExportedBeforeDelete(false);
    setAcknowledgedIrreversible(false);
    setUserEmail(null);
    setUserAvatarUrl(null);
    setSyncStatus(getCloudSyncStatus());
    onStatus(
      mode === 'account'
        ? acc.deleteAccountSuccessToast
        : acc.deleteCloudSuccessToast
    );
  };

  const handleRequestDelete = (mode: 'cloud' | 'account') => {
    if (!isSupabaseConfigured) {
      onStatus(acc.deleteUnconfiguredToast);
      return;
    }
    if (!userEmail) {
      onStatus(
        mode === 'account'
          ? acc.deleteSignInAccountToast
          : acc.deleteSignInCloudToast
      );
      return;
    }
    setAcknowledgedIrreversible(false);
    setConfirmDeleteMode((prev) => (prev === mode ? null : mode));
  };

  const formattedLastSynced = syncStatus.lastSyncedAt
    ? new Date(syncStatus.lastSyncedAt).toLocaleString()
    : acc.never;
  const isBusyOrSyncing = busy || syncStatus.syncing;

  return (
    <div className="shrink-0 rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
      <div className="px-4 py-3.5 flex items-center gap-3">
        <ProfileAvatar src={userAvatarUrl} label={userEmail ?? ''} />
        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
          <span className="text-sm font-semibold text-foreground truncate">
            {!isCloudSyncFeatureEnabled
              ? acc.localOnlyTitle
              : userEmail
                ? userEmail
                : acc.guestTitle}
          </span>
          <span className="text-xs text-text-muted leading-snug">
            {!isCloudSyncFeatureEnabled
              ? acc.localOnlyHint
              : `${acc.lastSynced(formattedLastSynced)}${
                  syncStatus.dirtyTables.length > 0
                    ? ` · ${acc.pendingCount(formatNumber(syncStatus.dirtyTables.length))}`
                    : ''
                }`}
          </span>
        </div>
      </div>

      {isCloudSyncFeatureEnabled && (
        <>
          {syncStatus.error && (
            <div className="px-4 py-3 bg-surface-recessed flex items-center justify-between gap-2">
              <p className="text-xs text-destructive leading-snug">
                {syncStatus.error}
              </p>
              {syncStatus.paused && (
                <button
                  type="button"
                  onClick={() => {
                    resumeCloudSync();
                    setSyncStatus(getCloudSyncStatus());
                  }}
                  className="min-h-[36px] px-3 rounded-full border border-border-subtle bg-surface text-xs font-semibold text-foreground shrink-0 cursor-pointer"
                >
                  {acc.resumeButton}
                </button>
              )}
            </div>
          )}

          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                {acc.syncToggleTitle}
              </span>
              <span className="block text-xs text-text-muted">
                {acc.syncToggleSubtitle}
              </span>
            </div>
            <SettingsToggle
              checked={syncStatus.enabled}
              disabled={!isSupabaseConfigured || !userEmail}
              label={acc.syncToggleTitle}
              onToggle={handleToggleSync}
            />
          </div>

          <div className="px-4 py-3 flex flex-wrap gap-2">
            {isSupabaseConfigured && !userEmail && onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="flex-1 min-w-[140px] min-h-[44px] px-4 rounded-full bg-action-bg text-action-fg text-xs font-semibold tactile-primary tactile-focus cursor-pointer"
              >
                {acc.signInButton}
              </button>
            )}

            <button
              type="button"
              disabled={
                isBusyOrSyncing ||
                !isSupabaseConfigured ||
                !userEmail ||
                !syncStatus.enabled
              }
              onClick={handleSyncNow}
              className="flex-1 min-w-[140px] min-h-[44px] px-4 rounded-full bg-action-bg text-action-fg text-xs font-semibold tactile-primary tactile-focus cursor-pointer disabled:opacity-50"
            >
              {isBusyOrSyncing ? acc.syncingButton : acc.syncNowButton}
            </button>

            {userEmail && (
              <button
                type="button"
                disabled={busy}
                onClick={handleSignOut}
                className="min-h-[44px] px-4 rounded-full border border-border-subtle bg-surface-recessed text-xs font-semibold text-foreground tactile-row tactile-focus cursor-pointer"
              >
                {acc.signOutButton}
              </button>
            )}
          </div>

          <div className="px-4 py-3.5 bg-surface-recessed/50 flex flex-col gap-2.5">
            <span className="text-xs font-semibold text-foreground">
              {acc.deleteSectionTitle}
            </span>
            <p className="text-xs text-text-muted leading-relaxed">
              {acc.deleteSectionHint}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportFirst}
                className="min-h-[44px] px-4 rounded-full border border-border-subtle bg-surface text-xs font-semibold text-foreground tactile-row tactile-focus cursor-pointer"
              >
                {exportedBeforeDelete
                  ? acc.backupExportedButton
                  : acc.exportBackupButton}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleRequestDelete('cloud')}
                className={`min-h-[44px] px-4 rounded-full border border-destructive/40 bg-surface text-xs font-semibold text-destructive tactile-row tactile-focus cursor-pointer ${
                  !isSupabaseConfigured || !userEmail ? 'opacity-60' : ''
                }`}
              >
                {acc.deleteCloudButton}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleRequestDelete('account')}
                className={`min-h-[44px] px-4 rounded-full border border-destructive/40 bg-surface text-xs font-semibold text-destructive tactile-row tactile-focus cursor-pointer ${
                  !isSupabaseConfigured || !userEmail ? 'opacity-60' : ''
                }`}
              >
                {acc.deleteAccountButton}
              </button>
            </div>

            {confirmDeleteMode && (
              <div className="mt-1 p-3.5 rounded-2xl border border-destructive/40 bg-surface flex flex-col gap-3">
                <p className="text-xs font-semibold text-destructive leading-relaxed">
                  {acc.deleteIrreversibleWarning}
                </p>

                {!exportedBeforeDelete && (
                  <div className="p-3 rounded-xl bg-surface-recessed border border-border-subtle flex flex-col gap-2">
                    <p className="text-xs text-foreground leading-relaxed">
                      {acc.exportPromptBeforeDelete}
                    </p>
                    <button
                      type="button"
                      onClick={handleExportFirst}
                      className="self-start min-h-[44px] px-4 rounded-full bg-action-bg text-action-fg text-xs font-semibold tactile-primary tactile-focus cursor-pointer"
                    >
                      {acc.exportFirstButton}
                    </button>
                  </div>
                )}

                <label className="min-h-[44px] flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acknowledgedIrreversible}
                    onChange={(e) => setAcknowledgedIrreversible(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-destructive shrink-0 cursor-pointer"
                  />
                  <span className="text-xs text-foreground leading-snug">
                    {acc.acknowledgeIrreversibleLabel}
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={
                      busy || !exportedBeforeDelete || !acknowledgedIrreversible
                    }
                    onClick={handleDeleteCloudData}
                    className="flex-1 min-h-[44px] px-4 rounded-full bg-destructive text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {confirmDeleteMode === 'account'
                      ? acc.confirmDeleteAccountButton
                      : acc.confirmDeleteCloudButton}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteMode(null);
                      setAcknowledgedIrreversible(false);
                    }}
                    className="min-h-[44px] px-4 rounded-full border border-border-subtle bg-surface text-xs font-semibold text-foreground cursor-pointer"
                  >
                    {acc.cancelButton}
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function LocalBackupRows({ onStatus }: { onStatus: (msg: string) => void }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<{
    payload: BhajanBackupPayload;
    summary: BackupSummary;
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [canRevert, setCanRevert] = useState<boolean>(() =>
    hasPreImportSnapshot()
  );

  const handleExport = () => {
    try {
      downloadBackupJson();
      onStatus('Backup downloaded as JSON.');
    } catch {
      onStatus('Could not export backup.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const result = parseAndValidateBackup(text);
      if (!('payload' in result)) {
        setPendingImport(null);
        setImportError(result.error);
        return;
      }
      setPendingImport({ payload: result.payload, summary: result.summary });
    } catch {
      setPendingImport(null);
      setImportError('Could not read the selected file.');
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    const summary = applyBackupImport(pendingImport.payload);
    setPendingImport(null);
    setImportError(null);
    setCanRevert(hasPreImportSnapshot());
    onStatus(
      `Imported ${summary.naamEntries} naam, ${summary.mantraEntries} mantra, ${summary.brahmacharyaDates} brahmacharya, ${summary.wakeUpEntries} wake-up records.`
    );
  };

  const handleRevert = () => {
    if (revertLastBackupImport()) {
      setCanRevert(hasPreImportSnapshot());
      onStatus('Reverted to pre-import snapshot.');
    } else {
      onStatus('No pre-import snapshot found.');
    }
  };

  return (
    <div className="flex flex-col divide-y divide-divider">
      <button
        type="button"
        onClick={handleExport}
        className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
      >
        <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
          <Copy size={17} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-foreground leading-snug">
            Export Backup (JSON)
          </span>
          <span className="block text-xs text-text-muted leading-snug">
            Save all local records before changing devices or clearing data
          </span>
        </span>
        <ChevronRight size={16} className="text-text-muted shrink-0" />
      </button>

      <div className="flex flex-col">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
        >
          <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
            <FileText size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-foreground leading-snug">
              Import Backup (JSON)
            </span>
            <span className="block text-xs text-text-muted leading-snug">
              Validate and restore with an automatic safety snapshot
            </span>
          </span>
          <ChevronRight size={16} className="text-text-muted shrink-0" />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Import backup JSON file"
        />

        {importError && (
          <p className="px-4 py-2.5 bg-surface-recessed border-t border-divider text-xs text-destructive">
            {importError}
          </p>
        )}

        {pendingImport && (
          <div className="px-4 py-3 bg-surface-recessed border-t border-divider flex flex-col gap-2.5">
            <p className="text-xs font-semibold text-foreground">
              Ready to restore ({pendingImport.summary.keysCount} keys):
            </p>
            <p className="text-xs text-text-muted leading-relaxed">
              Naam: {pendingImport.summary.naamEntries} · Mantra:{' '}
              {pendingImport.summary.mantraEntries} · Target history:{' '}
              {pendingImport.summary.targetHistory} · Brahmacharya:{' '}
              {pendingImport.summary.brahmacharyaDates} · Wake Up:{' '}
              {pendingImport.summary.wakeUpEntries}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmImport}
                className="flex-1 min-h-[44px] px-4 rounded-full bg-action-bg text-action-fg text-xs font-semibold tactile-primary tactile-focus cursor-pointer"
              >
                Restore Backup
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="min-h-[44px] px-4 rounded-full border border-border-subtle bg-surface text-xs font-semibold text-foreground tactile-row tactile-focus cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {canRevert && (
        <button
          type="button"
          onClick={handleRevert}
          className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
        >
          <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
            <RotateCcw size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-foreground leading-snug">
              Revert Last Import
            </span>
            <span className="block text-xs text-text-muted leading-snug">
              Restore your pre-import safety snapshot
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
