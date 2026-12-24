import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Globe,
  Heart,
  MessageSquare,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Star,
  SunMoon,
  Target,
  Volume2,
} from 'lucide-react';
import { SadhanaTarget } from '../types';
import {
  formatDuration,
  formatNumber,
  loadSelectedMantraId,
  loadCustomMantra,
  saveSelectedMantraId,
} from '../sadhana';
import { getAllMantras } from '../mantras';
import { STRINGS } from '../strings';
import {
  ALL_REMINDER_WEEKDAYS,
  AppSettings,
  DEFAULT_CHECKIN_MESSAGE,
  DEFAULT_CHECKIN_TITLE,
  NaamJapReminderFrequency,
  NaamJapReminderSound,
  ReminderWeekday,
  ThemePreference,
  updateAppSettings,
  WeekStartDay,
} from '../settings';
import {
  dispatchBrowserNotification,
  formatTime12Hour,
  playReminderSound,
} from '../reminders';
import { BrandTitle } from './BrandTitle';
import { GURUS } from './Onboarding1';

interface SettingsScreenProps {
  target: SadhanaTarget | null;
  settings: AppSettings;
  onSettingsChange: (next: AppSettings) => void;
  onBack: () => void;
  onOpenTargetSheet: () => void;
}

function LotusDivider() {
  return (
    <div className="flex items-center justify-center gap-2.5 mt-1" aria-hidden="true">
      <span className="h-px w-12 bg-border-subtle" />
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4 text-accent-text/70"
      >
        <path d="M12 4.5C10.2 7.4 9.5 10 9.5 12.2c0 2.1 1.1 3.8 2.5 4.8 1.4-1 2.5-2.7 2.5-4.8 0-2.2-.7-4.8-2.5-7.7Z" />
        <path d="M9.6 15.8C7.4 15 5.4 12.8 4.8 9.7c2.4.3 4.3 1.4 5.4 3.2" />
        <path d="M14.4 15.8c2.2-.8 4.2-3 4.8-6.1-2.4.3-4.3 1.4-5.4 3.2" />
        <path d="M6.5 17.5c1.8.8 3.6 1 5.5 1s3.7-.2 5.5-1" />
      </svg>
      <span className="h-px w-12 bg-border-subtle" />
    </div>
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
        className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${
          checked ? 'bg-action-bg justify-end' : 'bg-surface-muted justify-start'
        }`}
      >
        <span className="w-5 h-5 rounded-full bg-surface shadow-xs" />
      </span>
    </button>
  );
}

function formatHeroTarget(target: SadhanaTarget | null): string {
  if (!target) return STRINGS.settings.heroNoTarget;
  if (target.unit === 'time') {
    return STRINGS.settings.heroDailyTarget(formatDuration(target.value));
  }
  if (target.unit === 'maala') {
    const unitWord =
      target.value === 1
        ? STRINGS.home.unitNames.maalaSingular
        : STRINGS.home.unitNames.maalaPlural;
    return STRINGS.settings.heroDailyTarget(
      `${formatNumber(target.value)} ${unitWord}`
    );
  }
  return STRINGS.settings.heroDailyTarget(
    `${formatNumber(target.value)} ${STRINGS.home.unitNames.naam}`
  );
}

export function SettingsScreen({
  target,
  settings,
  onSettingsChange,
  onBack,
  onOpenTargetSheet,
}: SettingsScreenProps) {
  const copy = STRINGS.settings;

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
  const [appLanguage, setAppLanguage] = useState<'en' | 'hi'>(() => {
    try {
      return localStorage.getItem('bhakti_language') === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  const [expandedPanel, setExpandedPanel] = useState<
    null | 'mantra' | 'guru' | 'motion' | 'sound' | 'completion' | 'notifications'
  >(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [checkInPreviewVisible, setCheckInPreviewVisible] = useState(false);

  const mantras = useMemo(() => getAllMantras(customMantraText), [customMantraText]);
  const activeMantra = useMemo(
    () => mantras.find((m) => m.id === selectedMantraId) ?? mantras[0],
    [mantras, selectedMantraId]
  );

  const activeGuruLabel = useMemo(() => {
    if (!selectedGuruId) return copy.guruNone;
    if (selectedGuruId === 'other') {
      try {
        const customName = localStorage.getItem('bhakti_custom_guru_name')?.trim();
        return customName || copy.guruOther;
      } catch {
        return copy.guruOther;
      }
    }
    if (selectedGuruId === 'none') return copy.guruNotInitiated;
    return GURUS.find((g) => g.id === selectedGuruId)?.name ?? copy.guruNone;
  }, [selectedGuruId, copy]);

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

  const handleSelectMantra = (id: string) => {
    saveSelectedMantraId(id);
    setSelectedMantraId(id);
    window.dispatchEvent(new Event('bhakti-data-updated'));
  };

  const handleSelectGuru = (guruId: string) => {
    try {
      localStorage.setItem('bhakti_selected_guru', guruId);
    } catch {
      // Ignore storage errors
    }
    setSelectedGuruId(guruId);
    setExpandedPanel(null);
  };

  const handleToggleReminderType = async (kind: 'naamJap' | 'dailyCheckIn') => {
    const isEnabling =
      kind === 'naamJap'
        ? !settings.naamJapReminderEnabled
        : !settings.dailyCheckInEnabled;

    if (!isEnabling) {
      patchSettings(
        kind === 'naamJap'
          ? { naamJapReminderEnabled: false }
          : { dailyCheckInEnabled: false }
      );
      return;
    }

    if (!notificationsSupported) {
      showTempMessage(copy.notificationsUnsupported);
      return;
    }
    if (Notification.permission === 'default') {
      try {
        const res = await Notification.requestPermission();
        if (res !== 'granted') {
          showTempMessage(copy.notificationsBlocked);
          return;
        }
      } catch {
        showTempMessage(copy.notificationsBlocked);
        return;
      }
    } else if (Notification.permission === 'denied') {
      showTempMessage(copy.notificationsBlocked);
      return;
    }

    patchSettings(
      kind === 'naamJap'
        ? { naamJapReminderEnabled: true }
        : { dailyCheckInEnabled: true }
    );
  };

  const handleToggleCheckInDay = (day: ReminderWeekday) => {
    const exists = settings.dailyCheckInDays.includes(day);
    const nextDays = exists
      ? settings.dailyCheckInDays.filter((d) => d !== day)
      : ALL_REMINDER_WEEKDAYS.filter(
          (d) => d === day || settings.dailyCheckInDays.includes(d)
        );
    patchSettings({ dailyCheckInDays: nextDays });
  };

  const handleTryNaamJapSound = () => {
    if (settings.naamJapSound === 'silent') {
      showTempMessage(copy.naamJapReminders.tryNowSilentStatus);
      return;
    }
    playReminderSound(settings.naamJapSound);
    showTempMessage(
      copy.naamJapReminders.tryNowPlayedStatus(
        copy.naamJapReminders.sounds[settings.naamJapSound]
      )
    );
  };

  const handlePreviewCheckInReminder = () => {
    const title = settings.dailyCheckInTitle.trim() || DEFAULT_CHECKIN_TITLE;
    const body = settings.dailyCheckInMessage.trim() || DEFAULT_CHECKIN_MESSAGE;
    setCheckInPreviewVisible(true);
    const sentNative = dispatchBrowserNotification(title, body);
    showTempMessage(
      sentNative
        ? copy.dailyCheckInReminders.previewNativeNote
        : copy.dailyCheckInReminders.previewInAppFallback
    );
  };

  const showTempMessage = (msg: string) => {
    setFeedbackBanner(msg);
    setTimeout(() => {
      setFeedbackBanner((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleFeedback = async () => {
    const body = `Bhajan Tracker ${copy.versionLabel} (${settings.themePreference} theme)`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(body);
        showTempMessage(copy.feedbackCopied);
        return;
      }
    } catch {
      // Fallback below
    }
    window.location.href = `mailto:support@bhajantracker.app?subject=${encodeURIComponent(
      'Bhajan Tracker Feedback'
    )}&body=${encodeURIComponent(body)}`;
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Bhajan Tracker',
          text: 'Track daily Naam Jap mindfully with Bhajan Tracker.',
          url: shareUrl,
        });
        return;
      }
      if (navigator.clipboard?.writeText && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        showTempMessage(copy.shareCopied);
        return;
      }
    } catch {
      // User cancelled or clipboard unavailable
    }
    showTempMessage(copy.shareCopied);
  };

  return (
    <div className="absolute inset-0 z-50 bg-background flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 @[340px]:px-5 pt-3.5 pb-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2 h-11">
          <button
            type="button"
            onClick={onBack}
            aria-label={copy.backAria}
            className="min-w-[44px] min-h-[44px] -ml-2 rounded-xl text-foreground flex items-center justify-center cursor-pointer tactile-utility tactile-focus"
          >
            <ChevronLeft size={22} />
          </button>

          <h1 className="text-base font-semibold tracking-tight text-foreground">
            {copy.title}
          </h1>

          <div className="w-11 shrink-0" aria-hidden="true" />
        </div>
        <LotusDivider />
      </div>

      {/* Scrollable Settings Body */}
      <div className="flex-1 overflow-y-auto px-4 @[340px]:px-5 pb-8 pt-2 flex flex-col gap-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* Hero Sadhana Card */}
        <button
          type="button"
          onClick={onOpenTargetSheet}
          className="w-full p-4 rounded-[24px] border border-border-subtle bg-surface shadow-card flex items-center gap-3.5 text-left tactile-row tactile-focus cursor-pointer"
        >
          <div className="w-14 h-14 rounded-full overflow-hidden shrink-0 border border-border-subtle">
            <img
              src="/logos/bhajan-tracker-mini-logo.png.png"
              alt="Bhajan Tracker"
              className="w-full h-full object-cover object-center scale-[1.18] origin-center"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-text-muted">{copy.heroKicker}</p>
            <p className="text-base font-semibold text-foreground tracking-tight truncate mt-0.5">
              {formatHeroTarget(target)}
            </p>
            <p className="text-xs text-text-muted truncate mt-0.5">
              {copy.heroNaamLine(activeMantra.name)} ·{' '}
              <span className="text-accent-text font-medium">
                {copy.heroEditTargetAction} →
              </span>
            </p>
          </div>
        </button>

        {/* Quiet Inline Banner Toast */}
        <AnimatePresence>
          {feedbackBanner && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="rounded-2xl bg-foreground text-background px-4 py-2.5 text-xs font-medium text-center"
            >
              {feedbackBanner}
            </motion.div>
          )}
        </AnimatePresence>

        {/* 1. Sadhana & Goals */}
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            {copy.sections.sadhana}
          </h2>
          <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
            {/* Daily Target & Units */}
            <button
              type="button"
              onClick={onOpenTargetSheet}
              className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-secondary/20 text-foreground flex items-center justify-center shrink-0">
                <Target size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {copy.dailyTargetTitle}
                </span>
                <span className="block text-xs text-text-muted truncate">
                  {copy.dailyTargetSubtitle}
                </span>
              </span>
              <span className="text-xs font-medium text-text-muted shrink-0">
                {target ? STRINGS.onboarding3.units[target.unit] : copy.heroNoTarget}
              </span>
              <ChevronRight size={16} className="text-text-muted shrink-0" />
            </button>

            {/* Your Current Practices — Centralized Visibility Toggles */}
            <div className="px-4 py-3 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                  <Compass size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    {copy.currentPracticesTitle}
                  </span>
                  <span className="block text-xs text-text-muted">
                    {copy.currentPracticesSubtitle}
                  </span>
                </span>
              </div>

              <div className="rounded-2xl border border-border-subtle bg-surface-recessed divide-y divide-divider">
                {/* 1. Naam Jap Section */}
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-foreground">
                      {copy.naamJapToggleTitle}
                    </span>
                    <span className="block text-[11px] text-text-muted">
                      {copy.naamJapToggleSubtitle}
                    </span>
                  </span>
                  <SettingsToggle
                    checked={settings.naamJapEnabled}
                    label={copy.naamJapToggleTitle}
                    onToggle={() =>
                      patchSettings({
                        naamJapEnabled: !settings.naamJapEnabled,
                      })
                    }
                  />
                </div>

                {/* 2. Naam Log */}
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-foreground">
                      {copy.naamLogToggleTitle}
                    </span>
                    <span className="block text-[11px] text-text-muted">
                      {copy.naamLogToggleSubtitle}
                    </span>
                  </span>
                  <SettingsToggle
                    checked={settings.naamLogEnabled}
                    label={copy.naamLogToggleTitle}
                    onToggle={() =>
                      patchSettings({
                        naamLogEnabled: !settings.naamLogEnabled,
                        activeHomePractice: !settings.naamLogEnabled
                          ? settings.activeHomePractice
                          : settings.mantraEnabled
                            ? 'mantra'
                            : 'naam',
                      })
                    }
                  />
                </div>

                {/* 3. Mantra Practice */}
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-foreground">
                      {copy.mantraPracticeToggleTitle}
                    </span>
                    <span className="block text-[11px] text-text-muted">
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

                {/* 4. Brahmacharya */}
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-foreground">
                      {copy.brahmacharyaToggleTitle}
                    </span>
                    <span className="block text-[11px] text-text-muted">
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

                {/* 5. Sleep & Wake-up */}
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-foreground">
                      {copy.sleepWakeToggleTitle}
                    </span>
                    <span className="block text-[11px] text-text-muted">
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
            </div>

            {/* Default Naam */}
            <div>
              <button
                type="button"
                onClick={() =>
                  setExpandedPanel((p) => (p === 'mantra' ? null : 'mantra'))
                }
                aria-expanded={expandedPanel === 'mantra'}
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
                    {activeMantra.name}
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className={`text-text-muted shrink-0 transition-transform motion-reduce:transition-none ${
                    expandedPanel === 'mantra' ? 'rotate-90' : ''
                  }`}
                />
              </button>

              {expandedPanel === 'mantra' && (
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
                        <span className="truncate">{m.name}</span>
                        {isSelected && <Check size={14} className="shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2. Appearance & Display */}
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            {copy.sections.appearance}
          </h2>
          <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
            {/* Theme: Light | Dark | System */}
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
                      className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer tactile-focus transition-colors ${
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

            {/* Motion & Feedback */}
            <div>
              <button
                type="button"
                onClick={() =>
                  setExpandedPanel((p) => (p === 'motion' ? null : 'motion'))
                }
                aria-expanded={expandedPanel === 'motion'}
                className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
              >
                <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                  <Sparkles size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    {copy.motionTitle}
                  </span>
                  <span className="block text-xs text-text-muted truncate">
                    {osReducedMotion
                      ? copy.motionOsReduced
                      : settings.alwaysReduceMotion
                        ? copy.motionAlwaysReduce
                        : copy.tactileFeedbackLabel}
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className={`text-text-muted shrink-0 transition-transform motion-reduce:transition-none ${
                    expandedPanel === 'motion' ? 'rotate-90' : ''
                  }`}
                />
              </button>

              {expandedPanel === 'motion' && (
                <div className="px-4 py-2.5 bg-surface-recessed border-t border-divider flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-foreground">
                      {copy.motionAlwaysReduce}
                    </span>
                    <SettingsToggle
                      checked={settings.alwaysReduceMotion}
                      label={copy.motionAlwaysReduce}
                      onToggle={() =>
                        patchSettings({
                          alwaysReduceMotion: !settings.alwaysReduceMotion,
                        })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-foreground">
                      {copy.tactileFeedbackLabel}
                    </span>
                    <SettingsToggle
                      checked={settings.tactileFeedback}
                      label={copy.tactileFeedbackLabel}
                      onToggle={() =>
                        patchSettings({
                          tactileFeedback: !settings.tactileFeedback,
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Week Start: Monday | Sunday */}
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
                      className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer tactile-focus transition-colors ${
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
          </div>
        </section>

        {/* 3. Timer & Session Controls */}
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            {copy.sections.timer}
          </h2>
          <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
            {/* Keep Screen On */}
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

            {/* Sound & Vibration */}
            <div>
              <button
                type="button"
                onClick={() =>
                  setExpandedPanel((p) => (p === 'sound' ? null : 'sound'))
                }
                aria-expanded={expandedPanel === 'sound'}
                className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
              >
                <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                  <Volume2 size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    {copy.soundVibrationTitle}
                  </span>
                  <span className="block text-xs text-text-muted truncate">
                    {vibrationSupported
                      ? copy.vibrationLabel
                      : copy.vibrationUnsupported}
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className={`text-text-muted shrink-0 transition-transform motion-reduce:transition-none ${
                    expandedPanel === 'sound' ? 'rotate-90' : ''
                  }`}
                />
              </button>

              {expandedPanel === 'sound' && (
                <div className="px-4 py-2.5 bg-surface-recessed border-t border-divider flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-xs font-medium text-foreground">
                        {copy.soundCuesLabel}
                      </span>
                      <span className="block text-[11px] text-text-muted">
                        {copy.soundCuesNote}
                      </span>
                    </div>
                    <SettingsToggle
                      checked={settings.soundCues}
                      label={copy.soundCuesLabel}
                      onToggle={() =>
                        patchSettings({ soundCues: !settings.soundCues })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-xs font-medium text-foreground">
                        {copy.vibrationLabel}
                      </span>
                      {!vibrationSupported && (
                        <span className="block text-[11px] text-text-muted">
                          {copy.vibrationUnsupported}
                        </span>
                      )}
                    </div>
                    <SettingsToggle
                      checked={settings.vibrationFeedback && vibrationSupported}
                      disabled={!vibrationSupported}
                      label={copy.vibrationLabel}
                      onToggle={() =>
                        patchSettings({
                          vibrationFeedback: !settings.vibrationFeedback,
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Completion Behaviour */}
            <div>
              <button
                type="button"
                onClick={() =>
                  setExpandedPanel((p) =>
                    p === 'completion' ? null : 'completion'
                  )
                }
                aria-expanded={expandedPanel === 'completion'}
                className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
              >
                <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                  <Sliders size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    {copy.completionTitle}
                  </span>
                  <span className="block text-xs text-text-muted truncate">
                    {copy.maalaHoldLabel}
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className={`text-text-muted shrink-0 transition-transform motion-reduce:transition-none ${
                    expandedPanel === 'completion' ? 'rotate-90' : ''
                  }`}
                />
              </button>

              {expandedPanel === 'completion' && (
                <div className="px-4 py-2.5 bg-surface-recessed border-t border-divider flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-foreground">
                      {copy.maalaHoldLabel}
                    </span>
                    <SettingsToggle
                      checked={settings.maalaCompletionHold}
                      label={copy.maalaHoldLabel}
                      onToggle={() =>
                        patchSettings({
                          maalaCompletionHold: !settings.maalaCompletionHold,
                        })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-foreground">
                      {copy.timerAutoModalLabel}
                    </span>
                    <SettingsToggle
                      checked={settings.timerCompletionAutoModal}
                      label={copy.timerAutoModalLabel}
                      onToggle={() =>
                        patchSettings({
                          timerCompletionAutoModal:
                            !settings.timerCompletionAutoModal,
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Reset / Rollover Info (Read-only) */}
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
        </section>

        {/* 4. Language & Guidance */}
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            {copy.sections.language}
          </h2>
          <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
            {/* App Language */}
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                  <Globe size={17} />
                </span>
                <div className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {copy.appLanguageTitle}
                  </span>
                  <span className="block text-xs text-text-muted truncate">
                    {appLanguage === 'en'
                      ? copy.appLanguageEnglish
                      : copy.appLanguageHindiHint}
                  </span>
                </div>
              </div>
              <div className="flex p-1 rounded-xl bg-surface-muted border border-border-subtle gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setAppLanguage('en');
                    try {
                      localStorage.setItem('bhakti_language', 'en');
                    } catch {
                      // ignore
                    }
                  }}
                  className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold cursor-pointer tactile-focus ${
                    appLanguage === 'en'
                      ? 'bg-action-bg text-action-fg'
                      : 'text-text-muted'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  disabled
                  title={copy.appLanguageHindiHint}
                  className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-text-muted/50 cursor-not-allowed"
                >
                  HI
                </button>
              </div>
            </div>

            {/* Notifications & Alarms */}
            <div>
              <button
                type="button"
                onClick={() =>
                  setExpandedPanel((p) =>
                    p === 'notifications' ? null : 'notifications'
                  )
                }
                aria-expanded={expandedPanel === 'notifications'}
                className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
              >
                <span className="w-9 h-9 rounded-full bg-secondary/20 text-foreground flex items-center justify-center shrink-0">
                  <Bell size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    {copy.notificationsTitle}
                  </span>
                  <span className="block text-xs text-text-muted truncate">
                    {notificationPermission === 'unsupported'
                      ? copy.notificationsUnsupported
                      : notificationPermission === 'denied'
                        ? copy.notificationsBlocked
                        : copy.notificationsSubtitle}
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className={`text-text-muted shrink-0 transition-transform motion-reduce:transition-none ${
                    expandedPanel === 'notifications' ? 'rotate-90' : ''
                  }`}
                />
              </button>

              {expandedPanel === 'notifications' && (
                <div className="px-4 py-3.5 bg-surface-recessed border-t border-divider flex flex-col gap-4">
                  {/* Feature 1: Enable Naam Jap Reminders */}
                  <div className="rounded-2xl border border-border-subtle bg-surface p-3.5 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold text-foreground">
                          {copy.naamJapReminders.title}
                        </span>
                        <span className="block text-[11px] text-text-muted mt-0.5">
                          {copy.naamJapReminders.description}
                        </span>
                      </div>
                      <SettingsToggle
                        checked={
                          settings.naamJapReminderEnabled &&
                          notificationsSupported &&
                          notificationPermission !== 'denied'
                        }
                        label={copy.naamJapReminders.title}
                        onToggle={() => handleToggleReminderType('naamJap')}
                      />
                    </div>

                    {/* Reminder Frequency */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-medium text-text-muted">
                        {copy.naamJapReminders.frequencyLabel}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          ['1h', '2h', '3h', '4h', 'custom'] as NaamJapReminderFrequency[]
                        ).map((freq) => {
                          const active = settings.naamJapFrequency === freq;
                          return (
                            <button
                              key={freq}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                patchSettings({ naamJapFrequency: freq })
                              }
                              className={`min-h-[40px] px-3 py-1.5 rounded-full text-xs font-semibold border tactile-secondary tactile-focus cursor-pointer ${
                                active
                                  ? 'bg-action-bg text-action-fg border-border-action'
                                  : 'bg-surface-recessed text-foreground border-border-subtle'
                              }`}
                            >
                              {copy.naamJapReminders.frequencies[freq]}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Conditional Custom Reminder Window */}
                    {settings.naamJapFrequency === 'custom' && (
                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex flex-col gap-1">
                          <span className="text-[11px] font-medium text-text-muted">
                            {copy.naamJapReminders.startTimeLabel}
                          </span>
                          <input
                            type="time"
                            value={settings.naamJapCustomStart}
                            onChange={(e) =>
                              patchSettings({
                                naamJapCustomStart: e.target.value,
                              })
                            }
                            className="w-full min-h-[42px] px-2.5 rounded-xl bg-surface-recessed border border-border-subtle text-xs text-foreground outline-none focus:border-primary"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="text-[11px] font-medium text-text-muted">
                            {copy.naamJapReminders.endTimeLabel}
                          </span>
                          <input
                            type="time"
                            value={settings.naamJapCustomEnd}
                            onChange={(e) =>
                              patchSettings({
                                naamJapCustomEnd: e.target.value,
                              })
                            }
                            className="w-full min-h-[42px] px-2.5 rounded-xl bg-surface-recessed border border-border-subtle text-xs text-foreground outline-none focus:border-primary"
                          />
                        </label>
                      </div>
                    )}

                    {/* Notification Sound + Try Now */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-medium text-text-muted">
                        {copy.naamJapReminders.soundLabel}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            'tune1',
                            'tune2',
                            'tune3',
                            'tune4',
                            'tune5',
                            'silent',
                          ] as NaamJapReminderSound[]
                        ).map((sound) => {
                          const active = settings.naamJapSound === sound;
                          return (
                            <button
                              key={sound}
                              type="button"
                              aria-pressed={active}
                              onClick={() => patchSettings({ naamJapSound: sound })}
                              className={`min-h-[38px] px-2.5 py-1 rounded-full text-xs font-semibold border tactile-secondary tactile-focus cursor-pointer ${
                                active
                                  ? 'bg-action-bg text-action-fg border-border-action'
                                  : 'bg-surface-recessed text-foreground border-border-subtle'
                              }`}
                            >
                              {copy.naamJapReminders.sounds[sound]}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={handleTryNaamJapSound}
                        className="mt-1 self-start min-h-[44px] px-4 rounded-full border border-border-subtle bg-surface-recessed text-xs font-semibold text-foreground tactile-secondary tactile-focus cursor-pointer flex items-center gap-1.5"
                      >
                        <Volume2 size={14} />
                        <span>{copy.naamJapReminders.tryNowButton}</span>
                      </button>
                    </div>
                  </div>

                  {/* Feature 2: Enable Daily Check-In Reminders */}
                  <div className="rounded-2xl border border-border-subtle bg-surface p-3.5 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold text-foreground">
                          {copy.dailyCheckInReminders.title}
                        </span>
                        <span className="block text-[11px] text-text-muted mt-0.5">
                          {copy.dailyCheckInReminders.description}
                        </span>
                      </div>
                      <SettingsToggle
                        checked={
                          settings.dailyCheckInEnabled &&
                          notificationsSupported &&
                          notificationPermission !== 'denied'
                        }
                        label={copy.dailyCheckInReminders.title}
                        onToggle={() => handleToggleReminderType('dailyCheckIn')}
                      />
                    </div>

                    {/* Repeat On (Mon-Sun multi-select) */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-medium text-text-muted">
                        {copy.dailyCheckInReminders.repeatOnLabel}
                      </span>
                      <div className="grid grid-cols-7 gap-1">
                        {ALL_REMINDER_WEEKDAYS.map((day) => {
                          const active = settings.dailyCheckInDays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              aria-pressed={active}
                              onClick={() => handleToggleCheckInDay(day)}
                              className={`min-h-[40px] rounded-xl text-[10px] @[340px]:text-[11px] font-semibold border tactile-secondary tactile-focus cursor-pointer flex items-center justify-center ${
                                active
                                  ? 'bg-action-bg text-action-fg border-border-action'
                                  : 'bg-surface-recessed text-text-muted border-border-subtle'
                              }`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Reminder Time + Dynamic 12h Helper */}
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="daily-checkin-time"
                        className="text-[11px] font-medium text-text-muted"
                      >
                        {copy.dailyCheckInReminders.timeLabel}
                      </label>
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-text-muted shrink-0" />
                        <input
                          id="daily-checkin-time"
                          type="time"
                          value={settings.dailyCheckInTime}
                          onChange={(e) => {
                            if (e.target.value) {
                              patchSettings({ dailyCheckInTime: e.target.value });
                            }
                          }}
                          className="min-h-[42px] px-3 rounded-xl bg-surface-recessed border border-border-subtle text-xs text-foreground outline-none focus:border-primary"
                        />
                      </div>
                      <p className="text-[11px] font-medium text-accent-text mt-0.5">
                        {copy.dailyCheckInReminders.timeHelper(
                          formatTime12Hour(settings.dailyCheckInTime)
                        )}
                      </p>
                    </div>

                    {/* Notification Title & Message */}
                    <div className="flex flex-col gap-2">
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] font-medium text-text-muted">
                          {copy.dailyCheckInReminders.notifTitleLabel}
                        </span>
                        <input
                          type="text"
                          value={settings.dailyCheckInTitle}
                          onChange={(e) =>
                            patchSettings({ dailyCheckInTitle: e.target.value })
                          }
                          placeholder={DEFAULT_CHECKIN_TITLE}
                          className="w-full min-h-[42px] px-3 rounded-xl bg-surface-recessed border border-border-subtle text-xs text-foreground placeholder:text-text-muted outline-none focus:border-primary"
                        />
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] font-medium text-text-muted">
                          {copy.dailyCheckInReminders.notifMessageLabel}
                        </span>
                        <textarea
                          rows={2}
                          value={settings.dailyCheckInMessage}
                          onChange={(e) =>
                            patchSettings({ dailyCheckInMessage: e.target.value })
                          }
                          placeholder={DEFAULT_CHECKIN_MESSAGE}
                          className="w-full px-3 py-2 rounded-xl bg-surface-recessed border border-border-subtle text-xs text-foreground placeholder:text-text-muted outline-none focus:border-primary resize-none"
                        />
                      </label>
                    </div>

                    <button
                      type="button"
                      onClick={handlePreviewCheckInReminder}
                      className="self-start min-h-[44px] px-4 rounded-full border border-border-subtle bg-surface-recessed text-xs font-semibold text-foreground tactile-secondary tactile-focus cursor-pointer flex items-center gap-1.5"
                    >
                      <Bell size={14} />
                      <span>{copy.dailyCheckInReminders.previewButton}</span>
                    </button>

                    {checkInPreviewVisible && (
                      <div className="rounded-xl border border-border-subtle bg-surface-recessed p-3 flex items-start gap-2.5">
                        <span className="w-8 h-8 rounded-full bg-secondary/25 text-foreground flex items-center justify-center shrink-0">
                          <Bell size={14} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-foreground break-words">
                            {settings.dailyCheckInTitle.trim() ||
                              DEFAULT_CHECKIN_TITLE}
                          </p>
                          <p className="text-[11px] text-text-muted mt-0.5 break-words">
                            {settings.dailyCheckInMessage.trim() ||
                              DEFAULT_CHECKIN_MESSAGE}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-text-muted leading-relaxed">
                    {copy.notificationsHonestNote}
                  </p>
                </div>
              )}
            </div>

            {/* Guru / Lineage Reference */}
            <div>
              <button
                type="button"
                onClick={() =>
                  setExpandedPanel((p) => (p === 'guru' ? null : 'guru'))
                }
                aria-expanded={expandedPanel === 'guru'}
                className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
              >
                <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                  <BookOpen size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    {copy.guruTitle}
                  </span>
                  <span className="block text-xs text-text-muted truncate">
                    {activeGuruLabel}
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className={`text-text-muted shrink-0 transition-transform motion-reduce:transition-none ${
                    expandedPanel === 'guru' ? 'rotate-90' : ''
                  }`}
                />
              </button>

              {expandedPanel === 'guru' && (
                <div className="px-4 pb-3 pt-2 bg-surface-recessed border-t border-divider flex flex-col gap-1.5 max-h-60 overflow-y-auto">
                  <p className="text-[11px] text-text-muted mb-1">
                    {copy.guruChangeHint}
                  </p>
                  {GURUS.map((g) => {
                    const active = selectedGuruId === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => handleSelectGuru(g.id)}
                        className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs cursor-pointer tactile-focus ${
                          active
                            ? 'bg-action-bg text-action-fg font-semibold'
                            : 'text-foreground hover:bg-surface-muted/60'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate">{g.name}</span>
                          <span
                            className={`block text-[11px] truncate ${
                              active ? 'opacity-80' : 'text-text-muted'
                            }`}
                          >
                            {g.location}
                          </span>
                        </span>
                        {active && <Check size={14} className="shrink-0" />}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => handleSelectGuru('none')}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs cursor-pointer tactile-focus ${
                      selectedGuruId === 'none'
                        ? 'bg-action-bg text-action-fg font-semibold'
                        : 'text-foreground hover:bg-surface-muted/60'
                    }`}
                  >
                    <span>{copy.guruNotInitiated}</span>
                    {selectedGuruId === 'none' && <Check size={14} />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 5. Support */}
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            {copy.sections.support}
          </h2>
          <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
            <button
              type="button"
              onClick={handleFeedback}
              className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                <MessageSquare size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {copy.feedbackTitle}
                </span>
                <span className="block text-xs text-text-muted truncate">
                  {copy.feedbackSubtitle}
                </span>
              </span>
              <ChevronRight size={16} className="text-text-muted shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => showTempMessage(copy.rateSubtitle)}
              className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-surface-muted text-foreground flex items-center justify-center shrink-0">
                <Star size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {copy.rateTitle}
                </span>
                <span className="block text-xs text-text-muted truncate">
                  {copy.rateSubtitle}
                </span>
              </span>
              <ChevronRight size={16} className="text-text-muted shrink-0" />
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3 text-left tactile-row tactile-focus cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-secondary/20 text-foreground flex items-center justify-center shrink-0">
                <Heart size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {copy.shareTitle}
                </span>
                <span className="block text-xs text-text-muted truncate">
                  {copy.shareSubtitle}
                </span>
              </span>
              <ChevronRight size={16} className="text-text-muted shrink-0" />
            </button>
          </div>
        </section>

        {/* Quiet Footer */}
        <footer className="pt-2 pb-2 flex items-center justify-center gap-1.5 text-xs text-text-muted">
          <BrandTitle />
          <span>· {copy.versionLabel}</span>
        </footer>
      </div>
    </div>
  );
}
