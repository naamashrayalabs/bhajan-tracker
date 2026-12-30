import React, { useState, useEffect, useCallback, useId, useMemo, useRef } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { Home, SlidersHorizontal, Edit3, Minus, Plus, X, Calendar, ChevronRight, Sprout } from 'lucide-react';
import {
  BhaktiEntry,
  HeatmapLevel,
  LogMethod,
  PracticeKind,
  SadhanaTarget,
  TargetHistoryItem,
  TargetUnit,
  Theme,
  TimerMode,
  TimerSession,
} from '../types';
import {
  endSession,
  formatNumber,
  getHeatmapLevel,
  getLastEntry,
  getLastUsedMethod,
  getLocalDateString,
  getRecentValuesForMethod,
  getRelativeLocalDateString,
  getTargetForDate,
  lifetimeTotals,
  loadEntries,
  loadTarget,
  loadTargetHistory,
  maalaToNaam,
  naamEquivalent,
  naamToMaala,
  progressToday,
  saveEntries,
  saveTarget,
  todayBreakdown,
  weekDots,
} from '../sadhana';
import {
  STRINGS,
  StringsDictionary,
  useLocalizedStrings,
} from '../strings';
import {
  clearTimerSession,
  elapsedMs,
  FinishTimerResult,
  formatClockMs,
  formatCountdownMs,
  loadTimerSession,
  remainingMs,
} from '../timer';
import { YearlyGrid } from './YearGrid';
import {
  DurationWheelPicker,
  formatDurationHHMM,
  getEntryOriginLabel,
} from './DurationWheelPicker';
import { BrandTitle } from './BrandTitle';
import { MonthlyCalendarSheet } from './MonthlyCalendarSheet';
import { InsightsScreen } from './InsightsScreen';
import { NaamJapScreen } from './NaamJapScreen';
import { LifestyleScreen } from './LifestyleScreen';
import { SettingsScreen } from './SettingsScreen';
import {
  AppSettings,
  BHAKTI_SETTINGS_UPDATED_EVENT,
  getLandingTab,
  getSilentDefaultMantraTarget,
  getSilentDefaultNaamTarget,
  loadAppSettings,
  updateAppSettings,
} from '../settings';
import {
  loadMantraEntries,
  loadMantraTarget,
  loadMantraTargetHistory,
  saveMantraEntries,
  saveMantraTarget,
} from '../mantraPractice';
import { evaluateForegroundReminders } from '../reminders';

const WEEK_LEVEL_CLASS_MAP: Record<HeatmapLevel, string> = {
  0: 'bg-heatmap-0 border-heatmap-0-border text-text-muted',
  1: 'bg-heatmap-1 border-heatmap-1-border text-foreground',
  2: 'bg-heatmap-2 border-heatmap-2-border text-background',
  3: 'bg-heatmap-3 border-heatmap-3-border text-background',
};

const MANTRA_WEEK_LEVEL_CLASS_MAP: Record<HeatmapLevel, string> = {
  0: 'bg-mantra-heatmap-0 border-mantra-heatmap-0-border text-text-muted',
  1: 'bg-mantra-heatmap-1 border-mantra-heatmap-1-border text-foreground',
  2: 'bg-mantra-heatmap-2 border-mantra-heatmap-2-border text-background',
  3: 'bg-mantra-heatmap-3 border-mantra-heatmap-3-border text-background',
};

const BHAKTI_DATA_UPDATED_EVENT = 'bhakti-data-updated';

const TARGET_UNIT_STEPS: Record<TargetUnit, number> = {
  naam: 100,
  maala: 1,
  time: 5,
};

const METHOD_STEPS: Record<LogMethod, number> = {
  maala: 1,
  counter: 100,
  time: 5,
};

const METHOD_STARTERS: Record<LogMethod, number> = {
  maala: 1,
  counter: 100,
  time: 5,
};

function AppHeader({
  onSettingsClick,
  rightSlot,
}: {
  onSettingsClick: () => void;
  rightSlot?: React.ReactNode;
}) {
  const { strings } = useLocalizedStrings();
  return (
    <div className="px-4 @[340px]:px-5 pt-3.5 pb-2.5 shrink-0 bg-background z-30">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 h-11">
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={onSettingsClick}
            aria-label={strings.home.settingsLabel}
            className="min-w-[44px] min-h-[44px] -ml-2.5 rounded-xl text-foreground/75 hover:text-foreground flex items-center justify-center cursor-pointer shrink-0 tactile-utility tactile-focus"
          >
            <SlidersHorizontal size={19} />
          </button>
        </div>

        <div className="flex items-center justify-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full overflow-hidden shrink-0">
            <img
              src="/logos/bhajan-tracker-mini-logo.png.png"
              alt="Bhajan Tracker"
              className="w-full h-full object-cover object-center scale-[1.18] origin-center"
            />
          </div>
          <BrandTitle className="text-[15px] tracking-tight text-foreground" />
        </div>

        <div className="flex items-center justify-end min-w-0">
          {rightSlot ?? null}
        </div>
      </div>
    </div>
  );
}

const InsightsBarsIcon = ({ size = 14 }: { size?: number }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <rect
      x="1.5"
      y="9"
      width="2.5"
      height="5.5"
      rx="1.25"
      fill="currentColor"
      className="text-text-muted/70"
    />
    <rect
      x="6.5"
      y="3.5"
      width="2.5"
      height="11"
      rx="1.25"
      fill="currentColor"
      className="text-accent-text"
    />
    <rect
      x="11.5"
      y="6.5"
      width="2.5"
      height="8"
      rx="1.25"
      fill="currentColor"
      className="text-accent-text/75"
    />
  </svg>
);

const RosaryIcon = ({
  size = 20,
  className = '',
}: {
  size?: number;
  className?: string;
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <circle cx="12" cy="10" r="7" strokeDasharray="3.5 3.5" />
    <path d="M12 17v4" />
    <path d="M10 21h4" />
  </svg>
);

function formatMethodValue(
  method: LogMethod,
  value: number,
  practice: PracticeKind = 'naam',
  strings: StringsDictionary = STRINGS
): string {
  if (method === 'maala') {
    const unit =
      value === 1
        ? strings.home.unitNames.maalaSingular
        : strings.home.unitNames.maalaPlural;
    return `${formatNumber(value)} ${unit}`;
  }
  if (method === 'counter') {
    const unit =
      practice === 'mantra'
        ? strings.home.unitNames.mantra
        : strings.home.unitNames.naam;
    return `${formatNumber(value)} ${unit}`;
  }
  return formatDurationHHMM(value);
}

function resolveUnitTargetDefaults(
  activeTarget: SadhanaTarget | null,
  targetHistory: TargetHistoryItem[],
  practice: PracticeKind
): Record<TargetUnit, string> {
  let os2Level: string | null = null;
  let os3Targets: Partial<Record<'maala' | 'counter' | 'time' | 'inapp', number>> = {};
  try {
    os2Level = localStorage.getItem('bhakti_naam_jap_level');
    const rawOs3 = localStorage.getItem('bhakti_onboarding_practice');
    if (rawOs3) {
      const parsed = JSON.parse(rawOs3) as {
        targets?: Partial<Record<'maala' | 'counter' | 'time' | 'inapp', number>>;
      };
      if (parsed?.targets) os3Targets = parsed.targets;
    }
  } catch {
    // Ignore storage errors
  }

  const levelFallback: Record<TargetUnit, number> =
    practice === 'mantra'
      ? { naam: 108, maala: 1, time: 15 }
      : os2Level === 'new'
        ? { naam: 100, maala: 1, time: 5 }
        : os2Level === 'sometimes'
          ? { naam: 200, maala: 2, time: 10 }
          : { naam: 108, maala: 1, time: 15 };

  const pickForUnit = (u: TargetUnit): string => {
    if (activeTarget?.unit === u && activeTarget.value > 0) {
      return String(activeTarget.value);
    }
    for (let i = targetHistory.length - 1; i >= 0; i -= 1) {
      if (targetHistory[i]?.target.unit === u && targetHistory[i].target.value > 0) {
        return String(targetHistory[i].target.value);
      }
    }
    if (practice === 'naam') {
      const os3Val =
        u === 'naam'
          ? os3Targets.counter ?? os3Targets.inapp
          : u === 'maala'
            ? os3Targets.maala
            : os3Targets.time;
      if (typeof os3Val === 'number' && os3Val > 0) {
        return String(os3Val);
      }
    }
    return String(levelFallback[u]);
  };

  return {
    naam: pickForUnit('naam'),
    maala: pickForUnit('maala'),
    time: pickForUnit('time'),
  };
}

function formatEntrySummary(
  entry: Pick<BhaktiEntry, 'method' | 'value'>,
  practice: PracticeKind = 'naam',
  strings: StringsDictionary = STRINGS
): string {
  return formatMethodValue(entry.method, entry.value, practice, strings);
}

function createEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function HomeScreen({
  theme: _theme,
  onOpenAuth,
}: {
  theme: Theme;
  onOpenAuth?: () => void;
}) {
  const instanceId = useId();
  const { strings } = useLocalizedStrings();
  const [activeMainTab, setActiveMainTab] = useState<'home' | 'naam_jap' | 'lifestyle'>(() =>
    getLandingTab(loadAppSettings())
  );
  const [showSettings, setShowSettings] = useState(false);
  const [showInsights, setShowInsights] = useState(false);

  const [target, setTarget] = useState<SadhanaTarget | null>(() => loadTarget());
  const [targetHistory, setTargetHistory] = useState<TargetHistoryItem[]>(() =>
    loadTargetHistory()
  );
  const [entries, setEntries] = useState<BhaktiEntry[]>(() => loadEntries());
  const [mantraTarget, setMantraTarget] = useState<SadhanaTarget | null>(() =>
    loadMantraTarget()
  );
  const [mantraTargetHistory, setMantraTargetHistory] = useState<
    TargetHistoryItem[]
  >(() => loadMantraTargetHistory());
  const [mantraEntries, setMantraEntries] = useState<BhaktiEntry[]>(() =>
    loadMantraEntries()
  );
  const [appSettings, setAppSettings] = useState<AppSettings>(() =>
    loadAppSettings()
  );
  const naamHomeVisible = appSettings.naamJapEnabled;
  const mantraHomeVisible = appSettings.mantraEnabled;
  const showHomePracticeSlider = naamHomeVisible && mantraHomeVisible;
  const hasAnyHomePractice = naamHomeVisible || mantraHomeVisible;
  const activePractice: PracticeKind =
    !naamHomeVisible && mantraHomeVisible
      ? 'mantra'
      : mantraHomeVisible
        ? appSettings.activeHomePractice
        : 'naam';
  const activeTarget = activePractice === 'mantra' ? mantraTarget : target;
  const activeTargetHistory =
    activePractice === 'mantra' ? mantraTargetHistory : targetHistory;
  const activeEntries = activePractice === 'mantra' ? mantraEntries : entries;
  const countUnitWord =
    activePractice === 'mantra'
      ? strings.home.unitNames.mantra
      : strings.home.unitNames.naam;
  const methodLabels =
    activePractice === 'mantra'
      ? strings.logging.mantraMethods
      : strings.logging.methods;

  // Edit Target Sheet
  const [showTargetSheet, setShowTargetSheet] = useState(false);
  const autoPromptedTargetRef = useRef<Record<PracticeKind, boolean>>({
    naam: false,
    mantra: false,
  });
  const [draftUnit, setDraftUnit] = useState<TargetUnit>('naam');
  const [draftValue, setDraftValue] = useState<string>('');
  const targetUnitDraftsRef = useRef<Record<TargetUnit, string>>({
    naam: '108',
    maala: '1',
    time: '15',
  });

  // Log Naam Jap Sheet
  const [showLogSheet, setShowLogSheet] = useState(false);
  const [logMethod, setLogMethod] = useState<LogMethod>('maala');
  const [logValue, setLogValue] = useState<string>('');
  const [logDate, setLogDate] = useState<string>(() => getLocalDateString());
  const [isLoggingFromTimer, setIsLoggingFromTimer] = useState(false);
  const [activeTimerSession, setActiveTimerSession] =
    useState<TimerSession | null>(() => loadTimerSession());
  const [timerBannerNowMs, setTimerBannerNowMs] = useState<number>(() =>
    Date.now()
  );
  const [timerLaunchIntent, setTimerLaunchIntent] = useState<{
    nonce: number;
    subMode?: TimerMode;
  } | null>(null);

  // Monthly Calendar Drill-Down Sheet
  const [calendarInitial, setCalendarInitial] = useState<{
    year: number;
    month: number;
  } | null>(null);

  // Edit/Delete Entry Sheet
  const [editingEntry, setEditingEntry] = useState<BhaktiEntry | null>(null);
  const [editEntryValue, setEditEntryValue] = useState<string>('');

  // Quiet Undo Toast
  const [undoToast, setUndoToast] = useState<{
    headline: string;
    progressLine: string | null;
    previousEntries: BhaktiEntry[];
    practice: PracticeKind;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const syncFromStorage = useCallback(() => {
    setTarget(loadTarget());
    setTargetHistory(loadTargetHistory());
    setEntries(loadEntries());
    setMantraTarget(loadMantraTarget());
    setMantraTargetHistory(loadMantraTargetHistory());
    setMantraEntries(loadMantraEntries());
    setActiveTimerSession(loadTimerSession());
    setTimerBannerNowMs(Date.now());
    setAppSettings(loadAppSettings());
  }, []);

  useEffect(() => {
    const syncSettings = () => setAppSettings(loadAppSettings());
    window.addEventListener(BHAKTI_SETTINGS_UPDATED_EVENT, syncSettings);
    return () => {
      window.removeEventListener(BHAKTI_SETTINGS_UPDATED_EVENT, syncSettings);
    };
  }, []);

  useEffect(() => {
    if (appSettings.naamJapEnabled && loadTarget() === null) {
      let level: string | null = null;
      try {
        level = localStorage.getItem('bhakti_naam_jap_level');
      } catch {
        // Ignore storage errors
      }
      const seeded = getSilentDefaultNaamTarget(level);
      saveTarget(seeded);
      setTarget(seeded);
      setTargetHistory(loadTargetHistory());
    }
    if (appSettings.mantraEnabled && loadMantraTarget() === null) {
      const seededMantra = getSilentDefaultMantraTarget();
      saveMantraTarget({
        unit: seededMantra.unit === 'maala' ? 'maala' : 'naam',
        value: seededMantra.value,
      });
      setMantraTarget(loadMantraTarget());
      setMantraTargetHistory(loadMantraTargetHistory());
    }
  }, [appSettings.naamJapEnabled, appSettings.mantraEnabled]);

  useEffect(() => {
    if (!appSettings.naamJapEnabled && activeMainTab === 'naam_jap') {
      endSession();
      setTimerLaunchIntent(null);
      setActiveMainTab(appSettings.mantraEnabled ? 'home' : 'lifestyle');
      return;
    }
    if (
      !appSettings.naamJapEnabled &&
      !appSettings.mantraEnabled &&
      (appSettings.brahmacharyaEnabled || appSettings.sleepWakeEnabled) &&
      activeMainTab === 'home'
    ) {
      setActiveMainTab('lifestyle');
      return;
    }
    if (
      !appSettings.naamJapEnabled &&
      appSettings.mantraEnabled &&
      appSettings.activeHomePractice !== 'mantra'
    ) {
      updateAppSettings({ activeHomePractice: 'mantra' });
    }
  }, [
    appSettings.naamJapEnabled,
    appSettings.mantraEnabled,
    appSettings.brahmacharyaEnabled,
    appSettings.sleepWakeEnabled,
    appSettings.activeHomePractice,
    activeMainTab,
  ]);

  // Foreground reminder evaluator (single deduped minute check while tab is open)
  useEffect(() => {
    if (!appSettings.naamJapReminderEnabled && !appSettings.dailyCheckInEnabled) {
      return;
    }
    evaluateForegroundReminders(appSettings, new Date());
    const id = setInterval(() => {
      evaluateForegroundReminders(loadAppSettings(), new Date());
    }, 30_000);
    return () => clearInterval(id);
  }, [appSettings]);

  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState !== 'hidden') {
        setActiveTimerSession(loadTimerSession());
        setTimerBannerNowMs(Date.now());
      }
    };

    window.addEventListener(BHAKTI_DATA_UPDATED_EVENT, syncFromStorage);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener(BHAKTI_DATA_UPDATED_EVENT, syncFromStorage);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [syncFromStorage]);

  // Update Home's quiet timer reminder clock once a second while active timer is running
  const isBannerTimerRunning = Boolean(
    activeMainTab === 'home' &&
      activeTimerSession &&
      activeTimerSession.pausedAt === null
  );
  useEffect(() => {
    if (!isBannerTimerRunning) return;
    setTimerBannerNowMs(Date.now());
    const id = setInterval(() => {
      setTimerBannerNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [isBannerTimerRunning]);

  const timerBannerText = useMemo(() => {
    if (!activeTimerSession) return null;
    const clock =
      activeTimerSession.mode === 'countdown'
        ? formatCountdownMs(remainingMs(activeTimerSession, timerBannerNowMs))
        : formatClockMs(elapsedMs(activeTimerSession, timerBannerNowMs), false);
    return activeTimerSession.pausedAt === null
      ? strings.home.timerRunningBanner(clock)
      : strings.home.timerPausedBanner(clock);
  }, [activeTimerSession, timerBannerNowMs, strings]);

  const progress = progressToday(activeTarget, activeEntries);
  const breakdown = todayBreakdown(activeEntries);
  const week = weekDots(activeEntries);
  const weekCells = useMemo(() => {
    const today = new Date();
    const todayStr = getLocalDateString(today);
    const firstEntryDate =
      activeEntries.length > 0
        ? activeEntries.reduce(
            (min, entry) => (entry.date < min ? entry.date : min),
            activeEntries[0].date
          )
        : null;

    const orderedWeekDays =
      appSettings.weekStart === 'sunday'
        ? (() => {
            const dow = today.getDay(); // 0 = Sun
            const sunday = new Date(
              today.getFullYear(),
              today.getMonth(),
              today.getDate() - dow
            );
            const sundayLabels = strings.home.weekdaysSundayFirst;
            return Array.from({ length: 7 }, (_, i) => {
              const d = new Date(
                sunday.getFullYear(),
                sunday.getMonth(),
                sunday.getDate() + i
              );
              const dateStr = getLocalDateString(d);
              return {
                date: dateStr,
                label: sundayLabels?.[i] ?? '',
                isToday: dateStr === todayStr,
              };
            });
          })()
        : week.map((day, i) => ({
            ...day,
            label: strings.home.weekdaysMondayFirst?.[i] ?? day.label,
          }));

    return orderedWeekDays.map((day) => {
      const dayNumber = Number(day.date.split('-')[2]);
      const isFuture = day.date > todayStr;
      if (isFuture) {
        return {
          ...day,
          dayNumber,
          isFuture: true,
          level: 0 as HeatmapLevel,
        };
      }
      const dayTarget = getTargetForDate(
        day.date,
        activeTarget,
        activeTargetHistory,
        firstEntryDate,
        todayStr
      );
      const dayProgress = progressToday(dayTarget, activeEntries, day.date);
      const level = getHeatmapLevel(dayProgress, dayTarget);
      return {
        ...day,
        dayNumber,
        isFuture: false,
        level,
      };
    });
  }, [week, activeEntries, activeTarget, activeTargetHistory, appSettings.weekStart, strings]);
  const lifetime = lifetimeTotals(activeEntries);

  const formatTargetSummaryForState = (
    targetVal: SadhanaTarget | null,
    entryList: BhaktiEntry[],
    practice: PracticeKind = activePractice
  ) => {
    if (!targetVal) return null;
    const p = progressToday(targetVal, entryList);

    if (targetVal.unit === 'time') {
      const currentText = formatDurationHHMM(p.completedMinutes);
      const targetText = formatDurationHHMM(targetVal.value);
      let message = strings.home.progressZero(currentText, targetText);
      if (p.completedMinutes >= targetVal.value) {
        message = strings.home.progressComplete(currentText, targetText);
      } else if (p.completedMinutes > 0) {
        message = strings.home.progressPartialTime(currentText, targetText);
      }
      return {
        bigCurrent: currentText,
        targetLabel: targetText,
        message,
        subLine: null as string | null,
      };
    }

    const partialMsg =
      practice === 'mantra'
        ? strings.home.progressPartialMantra
        : strings.home.progressPartialNaam;
    const countUnitLabel =
      practice === 'mantra'
        ? strings.home.unitNames.mantra
        : strings.home.unitNames.naam;

    if (targetVal.unit === 'maala') {
      const currentText = formatNumber(p.completedMaalas);
      const unitWord =
        targetVal.value === 1
          ? strings.home.unitNames.maalaSingular
          : strings.home.unitNames.maalaPlural;
      const targetText = `${formatNumber(targetVal.value)} ${unitWord}`;

      let message = strings.home.progressZero(currentText, targetText);
      if (p.percent >= 100) {
        message = strings.home.progressComplete(currentText, targetText);
      } else if (p.completedNaam > 0) {
        message = partialMsg(currentText, targetText);
      }

      const subLine =
        p.completedNaam > 0
          ? `${formatNumber(p.completedNaam)} ${countUnitLabel}`
          : null;

      return {
        bigCurrent: currentText,
        targetLabel: targetText,
        message,
        subLine,
      };
    }

    const currentText = formatNumber(p.completedNaam);
    const targetText = formatNumber(targetVal.value);

    let message = strings.home.progressZero(currentText, targetText);
    if (p.completedNaam >= targetVal.value) {
      message = strings.home.progressComplete(currentText, targetText);
    } else if (p.completedNaam > 0) {
      message = partialMsg(currentText, targetText);
    }

    return {
      bigCurrent: currentText,
      targetLabel: `${targetText} ${countUnitLabel}`,
      message,
      subLine: null as string | null,
    };
  };

  const summary = formatTargetSummaryForState(
    activeTarget,
    activeEntries,
    activePractice
  );
  const showHeroTimeLine =
    breakdown.groups.some((g) => g.method === 'time') &&
    breakdown.totalMinutes > 0 &&
    activeTarget?.unit !== 'time';

  // Target Sheet Handlers
  const openTargetSheet = useCallback(() => {
    const unitDefaults = resolveUnitTargetDefaults(
      activeTarget,
      activeTargetHistory,
      activePractice
    );
    targetUnitDraftsRef.current = unitDefaults;
    const initialUnit: TargetUnit = activeTarget
      ? activePractice === 'mantra' && activeTarget.unit === 'time'
        ? 'naam'
        : activeTarget.unit
      : 'naam';
    setDraftUnit(initialUnit);
    setDraftValue(unitDefaults[initialUnit]);
    setShowTargetSheet(true);
  }, [activeTarget, activeTargetHistory, activePractice]);

  const isActiveTargetConfirmed =
    activePractice === 'mantra'
      ? appSettings.mantraTargetConfirmed
      : appSettings.naamTargetConfirmed;

  useEffect(() => {
    if (
      activeMainTab === 'home' &&
      hasAnyHomePractice &&
      !isActiveTargetConfirmed &&
      !showTargetSheet &&
      !showSettings &&
      !showInsights &&
      !showLogSheet &&
      !calendarInitial &&
      !editingEntry &&
      !autoPromptedTargetRef.current[activePractice]
    ) {
      autoPromptedTargetRef.current[activePractice] = true;
      openTargetSheet();
    }
  }, [
    activeMainTab,
    hasAnyHomePractice,
    isActiveTargetConfirmed,
    showTargetSheet,
    showSettings,
    showInsights,
    showLogSheet,
    calendarInitial,
    editingEntry,
    activePractice,
    openTargetSheet,
  ]);

  const handleConfirmDefaultOrSkipTarget = () => {
    if (activePractice === 'mantra') {
      if (loadMantraTarget() === null) {
        const seededMantra = getSilentDefaultMantraTarget();
        saveMantraTarget({
          unit: seededMantra.unit === 'maala' ? 'maala' : 'naam',
          value: seededMantra.value,
        });
        setMantraTarget(loadMantraTarget());
        setMantraTargetHistory(loadMantraTargetHistory());
      }
      if (!appSettings.mantraTargetConfirmed) {
        updateAppSettings({ mantraTargetConfirmed: true });
      }
    } else {
      if (loadTarget() === null) {
        let level: string | null = null;
        try {
          level = localStorage.getItem('bhakti_naam_jap_level');
        } catch {
          // Ignore storage errors
        }
        const seeded = getSilentDefaultNaamTarget(level);
        saveTarget(seeded);
        setTarget(seeded);
        setTargetHistory(loadTargetHistory());
      }
      if (!appSettings.naamTargetConfirmed) {
        updateAppSettings({ naamTargetConfirmed: true });
      }
    }
    setShowTargetSheet(false);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleUpdateDraftValue = (nextValue: string) => {
    targetUnitDraftsRef.current[draftUnit] = nextValue;
    setDraftValue(nextValue);
  };

  const handleSelectTargetUnit = (nextUnit: TargetUnit) => {
    if (nextUnit === draftUnit) return;
    targetUnitDraftsRef.current[draftUnit] = draftValue;
    setDraftUnit(nextUnit);
    setDraftValue(targetUnitDraftsRef.current[nextUnit] ?? '');
  };

  const handleSheetStep = (deltaSign: 1 | -1) => {
    const current = parseInt(draftValue, 10) || 0;
    const next = Math.max(0, current + deltaSign * TARGET_UNIT_STEPS[draftUnit]);
    handleUpdateDraftValue(next === 0 ? '' : String(next));
  };

  const handleSaveTarget = () => {
    const numeric = parseInt(draftValue, 10) || 0;
    if (numeric <= 0) return;

    const updated: SadhanaTarget = { unit: draftUnit, value: numeric };
    if (activePractice === 'mantra') {
      saveMantraTarget({
        unit: draftUnit === 'maala' ? 'maala' : 'naam',
        value: numeric,
      });
      setMantraTarget(loadMantraTarget());
      setMantraTargetHistory(loadMantraTargetHistory());
      if (!appSettings.mantraTargetConfirmed) {
        updateAppSettings({ mantraTargetConfirmed: true });
      }
    } else {
      saveTarget(updated);
      setTarget(updated);
      setTargetHistory(loadTargetHistory());
      if (!appSettings.naamTargetConfirmed) {
        updateAppSettings({ naamTargetConfirmed: true });
      }
    }
    setShowTargetSheet(false);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const draftNumeric = parseInt(draftValue, 10) || 0;
  const getSheetConversionLine = () => {
    if (draftNumeric <= 0) return null;
    if (draftUnit === 'maala') {
      return strings.onboarding3.conversionMaala(
        formatNumber(draftNumeric),
        formatNumber(maalaToNaam(draftNumeric)),
        draftNumeric === 1,
        countUnitWord
      );
    }
    if (draftUnit === 'naam') {
      const maalas = naamToMaala(draftNumeric);
      return strings.onboarding3.conversionNaam(
        formatNumber(draftNumeric),
        formatNumber(maalas),
        maalas === 1,
        countUnitWord
      );
    }
    return strings.onboarding3.conversionTime(formatDurationHHMM(draftNumeric));
  };
  const sheetConversionText = getSheetConversionLine();

  // Log Sheet Handlers
  const todayStr = getLocalDateString();
  const yesterdayStr = getRelativeLocalDateString(-1);

  const openLogSheet = (initialDate?: string) => {
    const defaultMethod = getLastUsedMethod(activeEntries, activeTarget);
    const safeMethod =
      activePractice === 'mantra' && defaultMethod === 'time'
        ? 'maala'
        : defaultMethod;
    setIsLoggingFromTimer(false);
    setActiveTimerSession(loadTimerSession());
    setLogMethod(safeMethod);
    setLogValue('');
    setLogDate(initialDate ?? getLocalDateString());
    setShowLogSheet(true);
  };

  const openLogSheetFromTimer = (result: FinishTimerResult) => {
    setIsLoggingFromTimer(true);
    setActiveTimerSession(loadTimerSession());
    setLogMethod('time');
    setLogValue(String(result.minutes));
    setLogDate(result.startDate);
    setShowLogSheet(true);
  };

  const closeLogSheet = () => {
    setShowLogSheet(false);
    setIsLoggingFromTimer(false);
  };

  const handleGoToTimerFromSheet = () => {
    const activeTimer = loadTimerSession();
    setShowLogSheet(false);
    setIsLoggingFromTimer(false);
    setTimerLaunchIntent({
      nonce: Date.now(),
      subMode: activeTimer ? activeTimer.mode : 'stopwatch',
    });
    setActiveMainTab('naam_jap');
  };

  const handleOpenActiveTimerFromBanner = () => {
    const activeTimer = loadTimerSession();
    if (!activeTimer) {
      setActiveTimerSession(null);
      return;
    }
    setTimerLaunchIntent({
      nonce: Date.now(),
      subMode: activeTimer.mode,
    });
    setActiveMainTab('naam_jap');
  };

  const handleSelectLogMethod = (nextMethod: LogMethod) => {
    setLogMethod(nextMethod);
    setLogValue('');
  };

  const handleLogStep = (deltaSign: 1 | -1) => {
    const current = parseInt(logValue, 10) || 0;
    const next = Math.max(0, current + deltaSign * METHOD_STEPS[logMethod]);
    setLogValue(next === 0 ? '' : String(next));
  };

  const lastEntry = getLastEntry(activeEntries);
  const recentForMethod = getRecentValuesForMethod(activeEntries, logMethod, 3);

  const handleApplyRepeatLast = () => {
    if (!lastEntry) return;
    setLogMethod(lastEntry.method);
    setLogValue(String(lastEntry.value));
  };

  const logNumeric = parseInt(logValue, 10) || 0;

  const handleSaveEntry = () => {
    if (logNumeric <= 0) return;

    const targetPractice: PracticeKind =
      isLoggingFromTimer && logMethod === 'time' ? 'naam' : activePractice;

    const newEntry: BhaktiEntry = {
      id: createEntryId(),
      date: logDate,
      method: logMethod,
      ...(isLoggingFromTimer && logMethod === 'time'
        ? { source: 'timer' as const }
        : {}),
      value: logNumeric,
      createdAt: new Date().toISOString(),
    };

    const previousEntries =
      targetPractice === 'mantra' ? mantraEntries : entries;
    const nextEntries = [...previousEntries, newEntry];
    if (targetPractice === 'mantra') {
      saveMantraEntries(nextEntries);
      setMantraEntries(nextEntries);
    } else {
      saveEntries(nextEntries);
      setEntries(nextEntries);
    }
    if (isLoggingFromTimer) {
      clearTimerSession();
      setIsLoggingFromTimer(false);
      setActiveTimerSession(null);
    }
    setShowLogSheet(false);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));

    const entryText = formatEntrySummary(newEntry, targetPractice, strings);
    const dateLabel =
      logDate === todayStr
        ? undefined
        : logDate === yesterdayStr
          ? strings.logging.yesterday
          : logDate;
    const nextSummary = formatTargetSummaryForState(
      targetPractice === 'mantra' ? mantraTarget : target,
      nextEntries,
      targetPractice
    );

    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setUndoToast({
      headline: strings.logging.loggedToast(entryText, dateLabel),
      progressLine: nextSummary ? nextSummary.message : null,
      previousEntries,
      practice: targetPractice,
    });
    toastTimerRef.current = setTimeout(() => {
      setUndoToast(null);
    }, 5500);
  };

  const handleUndoLog = () => {
    if (!undoToast) return;
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    if (undoToast.practice === 'mantra') {
      saveMantraEntries(undoToast.previousEntries);
      setMantraEntries(undoToast.previousEntries);
    } else {
      saveEntries(undoToast.previousEntries);
      setEntries(undoToast.previousEntries);
    }
    setUndoToast(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  // Edit / Delete Entry Handlers
  const openEditEntry = (entry: BhaktiEntry) => {
    setEditingEntry(entry);
    setEditEntryValue(String(entry.value));
  };

  const handleEditEntryStep = (deltaSign: 1 | -1) => {
    if (!editingEntry) return;
    const current = parseInt(editEntryValue, 10) || 0;
    const next = Math.max(
      0,
      current + deltaSign * METHOD_STEPS[editingEntry.method]
    );
    setEditEntryValue(next === 0 ? '' : String(next));
  };

  const editNumeric = parseInt(editEntryValue, 10) || 0;

  const handleSaveEditedEntry = () => {
    if (!editingEntry || editNumeric <= 0) return;

    const mapFn = (item: BhaktiEntry) => {
      if (item.id !== editingEntry.id) return item;
      if (typeof item.chants === 'number' && editingEntry.value > 0) {
        const scaledChants = Math.max(
          1,
          Math.round((editNumeric / editingEntry.value) * item.chants)
        );
        return {
          ...item,
          value: editNumeric,
          ...(scaledChants !== editNumeric ? { chants: scaledChants } : { chants: undefined }),
        };
      }
      return { ...item, value: editNumeric };
    };

    if (activePractice === 'mantra') {
      const nextEntries = mantraEntries.map(mapFn);
      saveMantraEntries(nextEntries);
      setMantraEntries(nextEntries);
    } else {
      const nextEntries = entries.map(mapFn);
      saveEntries(nextEntries);
      setEntries(nextEntries);
    }
    setEditingEntry(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleDeleteEditedEntry = () => {
    if (!editingEntry) return;
    if (activePractice === 'mantra') {
      const nextEntries = mantraEntries.filter(
        (item) => item.id !== editingEntry.id
      );
      saveMantraEntries(nextEntries);
      setMantraEntries(nextEntries);
    } else {
      const nextEntries = entries.filter((item) => item.id !== editingEntry.id);
      saveEntries(nextEntries);
      setEntries(nextEntries);
    }
    setEditingEntry(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleSwitchMainTab = (nextTab: 'home' | 'naam_jap' | 'lifestyle') => {
    if (activeMainTab === 'naam_jap' && nextTab !== 'naam_jap') {
      endSession();
      setTimerLaunchIntent(null);
      window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
    }
    setActiveMainTab(nextTab);
  };

  return (
    <MotionConfig reducedMotion={appSettings.alwaysReduceMotion ? 'always' : 'user'}>
    <div className="@container flex flex-col h-full bg-background relative overflow-hidden pb-16">
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ x: -375, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -375, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="absolute inset-0 z-50"
          >
            <SettingsScreen
              target={target}
              settings={appSettings}
              onSettingsChange={setAppSettings}
              onBack={() => setShowSettings(false)}
              onOpenTargetSheet={openTargetSheet}
              onOpenAuth={onOpenAuth}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showInsights && (
          <motion.div
            initial={{ x: 375, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 375, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="absolute inset-0 z-50"
          >
            <InsightsScreen
              entries={entries}
              target={target}
              targetHistory={targetHistory}
              initialPractice={activePractice}
              naamEnabled={appSettings.naamLogEnabled}
              mantraEnabled={appSettings.mantraEnabled}
              mantraEntries={mantraEntries}
              mantraTarget={mantraTarget}
              mantraTargetHistory={mantraTargetHistory}
              onBack={() => setShowInsights(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Single Persistent Header across Home, Naam Jap, and Lifestyle */}
      <AppHeader
        onSettingsClick={() => setShowSettings(true)}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowInsights(true)}
            aria-label={strings.insights.entryAria}
            tabIndex={activeMainTab === 'home' ? 0 : -1}
            aria-hidden={activeMainTab !== 'home'}
            className={`min-w-[44px] min-h-[44px] -mr-2 px-1.5 rounded-xl text-xs font-medium text-foreground/85 hover:text-foreground flex items-center justify-end gap-1.5 cursor-pointer shrink-0 tactile-utility tactile-focus transition-opacity duration-150 ${
              activeMainTab === 'home'
                ? 'opacity-100'
                : 'opacity-0 pointer-events-none'
            }`}
          >
            <InsightsBarsIcon size={14} />
            <span>{strings.insights.entryButton}</span>
          </button>
        }
      />

      {/* Tab Content Stack */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <AnimatePresence initial={false}>
          {activeMainTab === 'naam_jap' && (
            <motion.div
              key="naam_jap"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="absolute inset-0 z-20"
            >
              <NaamJapScreen
                headerSlot={null}
                target={target}
                entries={entries}
                onOpenTargetSheet={openTargetSheet}
                onFinishTimer={openLogSheetFromTimer}
                externalTimerIntent={timerLaunchIntent}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {activeMainTab === 'lifestyle' && (
            <motion.div
              key="lifestyle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="absolute inset-0 z-20"
            >
              <LifestyleScreen
                headerSlot={null}
                brahmacharyaEnabled={appSettings.brahmacharyaEnabled}
                sleepWakeEnabled={appSettings.sleepWakeEnabled}
                naamJapEnabled={appSettings.naamJapEnabled}
                weekStart={appSettings.weekStart}
                onOpenSettings={() => setShowSettings(true)}
                onOpenNaamJap={() => handleSwitchMainTab('naam_jap')}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Scrollable Dashboard */}
        <div
          className={`flex-1 flex flex-col overflow-y-auto pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            activeMainTab !== 'home' ? 'pointer-events-none' : ''
          }`}
        >

        {/* Optional Naam / Mantra Practice Slider (visible only when both Naam Log and Mantra are enabled) */}
        {showHomePracticeSlider && (
          <div className="mx-5 mb-3 shrink-0">
            <div
              role="tablist"
              aria-label={strings.home.practiceSlider.ariaLabel}
              className="flex p-1 rounded-full bg-surface-muted border border-border-subtle gap-1"
            >
              {(['naam', 'mantra'] as PracticeKind[]).map((kind) => {
                const selected = activePractice === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      const next = updateAppSettings({ activeHomePractice: kind });
                      setAppSettings(next);
                    }}
                    className={`relative flex-1 min-h-[40px] py-1.5 rounded-full text-xs font-semibold cursor-pointer tactile-focus transition-colors ${
                      selected
                        ? kind === 'mantra'
                          ? 'text-background'
                          : 'text-action-fg'
                        : 'text-text-muted hover:text-foreground'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId={`${instanceId}-home-practice-slider-pill`}
                        transition={{ type: 'spring', damping: 30, stiffness: 360 }}
                        className={`absolute inset-0 rounded-full transition-colors duration-200 ${
                          kind === 'mantra' ? 'bg-mantra-heatmap-2' : 'bg-action-bg'
                        }`}
                      />
                    )}
                    <span className="relative z-10">
                      {strings.home.practiceSlider[kind]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quiet Running/Paused Timer Banner (when active on Home) */}
        {timerBannerText && (
          <button
            type="button"
            onClick={handleOpenActiveTimerFromBanner}
            aria-label={strings.home.timerBannerAria}
            className="mx-5 mb-3 px-4 py-2.5 min-h-[44px] rounded-[20px] border border-border-subtle bg-surface shadow-card flex items-center justify-between gap-3 text-left tactile-row tactile-focus cursor-pointer shrink-0"
          >
            <span className="text-xs font-medium text-foreground tabular-nums">
              {timerBannerText}
            </span>
            <ChevronRight size={15} className="text-accent-text shrink-0" />
          </button>
        )}

        {!hasAnyHomePractice ? (
          <div className="mx-5 mt-2 p-6 rounded-[28px] border border-border-subtle bg-surface shadow-card flex flex-col items-center text-center gap-4">
            <div className="flex flex-col gap-1.5">
              <h2 className="text-base font-semibold text-foreground tracking-tight">
                {strings.home.allHiddenCard.title}
              </h2>
              <p className="text-xs text-text-muted leading-relaxed">
                {strings.home.allHiddenCard.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="w-full min-h-[48px] px-6 rounded-full bg-action-bg text-action-fg text-sm font-semibold tactile-primary tactile-focus cursor-pointer"
            >
              {strings.home.allHiddenCard.openSettingsButton}
            </button>
          </div>
        ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activePractice}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex flex-col"
          >
        {/* 2. Progress Card */}
        <div className="mx-5 mb-3.5 p-4 rounded-[20px] border border-border-subtle bg-surface shadow-card shrink-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              {strings.home.progressTitle}
            </span>
            <button
              type="button"
              onClick={openTargetSheet}
              aria-label={strings.home.editTargetAria}
              className="min-h-[44px] -my-2.5 px-1.5 -mr-1.5 rounded-xl text-xs font-medium text-accent-text flex items-center gap-1 hover:opacity-80 tactile-utility tactile-focus cursor-pointer"
            >
              <Edit3 size={12} />
              <span>
                {target
                  ? strings.home.editTargetAction
                  : strings.home.noTargetAction}
              </span>
            </button>
          </div>

          {summary ? (
            <button
              type="button"
              onClick={openTargetSheet}
              className="w-full min-h-[44px] rounded-xl text-left cursor-pointer group transition-opacity active:opacity-85 tactile-focus"
            >
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-[28px] leading-none font-bold text-foreground tracking-tight">
                  {summary.bigCurrent}
                </span>
                <span className="text-[13px] font-normal text-text-muted">
                  / {summary.targetLabel}
                </span>
                {summary.subLine && (
                  <span className="text-xs text-text-muted ml-auto">
                    {summary.subLine}
                  </span>
                )}
              </div>

              <div className="mt-3 h-2 w-full rounded-full overflow-hidden bg-progress-track">
                <div
                  className={`h-full rounded-full transition-all duration-500 motion-reduce:transition-none ${
                    activePractice === 'mantra'
                      ? 'bg-mantra-heatmap-2'
                      : 'bg-progress-fill'
                  } ${
                    progress.completedNaam > 0 || progress.completedMinutes > 0
                      ? 'min-w-[10px]'
                      : ''
                  }`}
                  style={{ width: `${progress.percent}%` }}
                />
              </div>

              <p className="mt-2.5 text-xs font-normal text-text-muted leading-relaxed">
                {summary.message}
              </p>
              {showHeroTimeLine && (
                <p className="mt-1.5 text-xs font-medium text-text-muted tabular-nums">
                  {strings.home.timeLoggedToday(
                    formatDurationHHMM(breakdown.totalMinutes)
                  )}
                </p>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={openTargetSheet}
              className="w-full min-h-[48px] rounded-xl text-left cursor-pointer py-1 transition-opacity active:opacity-85 tactile-focus"
            >
              <p className="text-base font-semibold text-foreground">
                {strings.home.noTargetTitle}
              </p>
              <p className="text-xs text-text-muted mt-1">
                {strings.home.breakdownEmpty}
              </p>
              {showHeroTimeLine && (
                <p className="mt-1.5 text-xs font-medium text-text-muted tabular-nums">
                  {strings.home.timeLoggedToday(
                    formatDurationHHMM(breakdown.totalMinutes)
                  )}
                </p>
              )}
            </button>
          )}
        </div>

        {/* 3. Shared Primary Log Button */}
        <div className="mx-5 mb-3.5 shrink-0">
          <button
            type="button"
            onClick={() => openLogSheet()}
            className="w-full min-h-[50px] py-3 px-6 rounded-full bg-action-bg text-action-fg font-semibold text-sm tactile-primary tactile-focus flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <RosaryIcon size={18} />
            <span>
              {activePractice === 'mantra'
                ? strings.home.logMantraButton
                : strings.home.logButton}
            </span>
          </button>
        </div>

        {/* 4. Today's Breakdown */}
        <div className="mx-5 mb-3.5 p-4 rounded-[20px] border border-border-subtle bg-surface shadow-card shrink-0">
          <div className="flex items-start justify-between gap-3 mb-2.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted leading-snug min-w-0">
              {strings.home.breakdownTitle}
            </h2>
            {breakdown.groups.length > 0 && (
              <span className="text-[11px] text-text-muted text-right leading-snug max-w-[165px]">
                {strings.logging.breakdownTapHint}
              </span>
            )}
          </div>

          {breakdown.groups.length === 0 ? (
            <p className="text-sm text-text-muted">
              {strings.home.breakdownEmpty}
            </p>
          ) : (
            <div className="flex flex-col gap-3.5">
              {breakdown.groups.map((group) => {
                const groupHeading =
                  activePractice === 'naam' && group.method === 'counter'
                    ? (() => {
                        const labels = Array.from(
                          new Set(
                            group.entries.map(
                              (e) =>
                                getEntryOriginLabel(
                                  e,
                                  activePractice,
                                  strings.logging.sourceLabels
                                ) ?? methodLabels.counter
                            )
                          )
                        );
                        if (
                          labels.includes(strings.logging.sourceLabels.tap) &&
                          labels.includes(strings.logging.sourceLabels.type)
                        ) {
                          return labels
                            .filter(
                              (l) =>
                                l !== strings.logging.sourceLabels.tap &&
                                l !== strings.logging.sourceLabels.type
                            )
                            .concat(strings.logging.inAppCombinedLabel)
                            .join(' · ');
                        }
                        return labels.join(' · ');
                      })()
                    : methodLabels[group.method];

                const subtotalText =
                  group.method === 'counter'
                    ? group.subtotalChants !== group.subtotalValue
                      ? `${formatNumber(group.subtotalValue)} ${countUnitWord} (${strings.logging.chantsLabel(
                          formatNumber(group.subtotalChants),
                          group.subtotalChants === 1
                        )})`
                      : `${formatNumber(group.subtotalValue)} ${countUnitWord}`
                    : group.method === 'maala'
                      ? `${formatMethodValue('maala', group.subtotalValue, activePractice, strings)} (${formatNumber(group.subtotalNaam)} ${countUnitWord})`
                      : formatDurationHHMM(group.subtotalValue);

                return (
                  <div key={group.method} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-[13px]">
                      <span className="font-semibold text-foreground">
                        {groupHeading}
                      </span>
                      <span className="text-xs text-text-muted font-normal">
                        {strings.logging.breakdownSubtotal}: {subtotalText}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2">
                      {group.entries.map((entry) => {
                        const originLabel = getEntryOriginLabel(
                          entry,
                          activePractice,
                          strings.logging.sourceLabels
                        );
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => openEditEntry(entry)}
                            className="w-full min-h-[44px] px-3 @[340px]:px-3.5 py-2.5 rounded-xl bg-surface-recessed border border-border-subtle flex items-center justify-between gap-2 @[340px]:gap-3 text-left hover:border-accent-text/50 tactile-row tactile-focus cursor-pointer"
                          >
                            <span className="text-[13px] font-semibold text-foreground whitespace-nowrap">
                              {formatEntrySummary(entry, activePractice, strings)}
                            </span>
                            <span className="flex items-center gap-1.5 @[340px]:gap-2 text-xs text-text-muted shrink-0">
                              {originLabel && (
                                <span className="px-2 py-0.5 rounded-full bg-surface border border-border-subtle text-[10px] font-semibold text-text-muted whitespace-nowrap">
                                  {originLabel}
                                </span>
                              )}
                              {entry.method === 'maala' && (
                                <span>
                                  {formatNumber(naamEquivalent(entry))}{' '}
                                  {countUnitWord}
                                </span>
                              )}
                              {entry.method === 'counter' &&
                                typeof entry.chants === 'number' &&
                                entry.chants !== entry.value && (
                                  <span className="whitespace-nowrap">
                                    {strings.logging.chantsLabel(
                                      formatNumber(entry.chants),
                                      entry.chants === 1
                                    )}
                                  </span>
                                )}
                              <Edit3 size={14} />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div className="pt-3 border-t border-divider flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  {strings.logging.breakdownTotal}
                </span>
                <span className="text-[13px] font-semibold text-foreground text-right">
                  {formatNumber(breakdown.totalMaalas)}{' '}
                  {breakdown.totalMaalas === 1
                    ? strings.home.unitNames.maalaSingular
                    : strings.home.unitNames.maalaPlural}
                  {breakdown.totalChants !== breakdown.totalNaam
                    ? ` (${strings.logging.chantsLabel(
                        formatNumber(breakdown.totalChants),
                        breakdown.totalChants === 1
                      )})`
                    : ''}{' '}
                  · {formatNumber(breakdown.totalNaam)}{' '}
                  {countUnitWord}
                  {breakdown.totalMinutes > 0
                    ? ` · ${formatDurationHHMM(breakdown.totalMinutes)}`
                    : ''}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 5. This Week (Seven Circular Mon-Sun Indicators) */}
        <div className="mx-4 @[340px]:mx-5 mb-3.5 p-3.5 @[340px]:p-4 rounded-[20px] border border-border-subtle bg-surface shadow-card shrink-0">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-3">
            {strings.home.weekTitle}
          </h2>
          <div className="grid grid-cols-7 gap-1 @[310px]:gap-1.5 @[355px]:gap-2 justify-items-center">
            {weekCells.map((day) => (
              <div
                key={day.date}
                title={`${day.label} ${day.dayNumber} — ${strings.yearHeatmap.levels[day.level]}`}
                aria-label={`${day.label} ${day.dayNumber}: ${strings.yearHeatmap.levels[day.level]}`}
                className="flex flex-col items-center gap-1.5 min-w-0"
              >
                <span className="text-[9.5px] @[355px]:text-[11px] font-medium text-text-muted leading-none whitespace-nowrap">
                  {day.label}
                </span>
                <div
                  className={`w-6 h-6 @[290px]:w-7 @[290px]:h-7 @[355px]:w-9 @[355px]:h-9 rounded-full border flex items-center justify-center text-[11px] @[355px]:text-xs font-semibold tabular-nums transition-colors ${
                    (activePractice === 'mantra'
                      ? MANTRA_WEEK_LEVEL_CLASS_MAP
                      : WEEK_LEVEL_CLASS_MAP)[day.level]
                  } ${
                    day.isToday
                      ? 'ring-1 ring-primary ring-offset-1 ring-offset-surface'
                      : ''
                  }`}
                >
                  {day.dayNumber}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 6. Yearly Activity Heatmap */}
        <YearlyGrid
          entries={activeEntries}
          currentTarget={activeTarget}
          targetHistory={activeTargetHistory}
          variant={activePractice}
          onOpenCalendar={(year, month) => setCalendarInitial({ year, month })}
        />

        {/* 7. Lifetime Total */}
        <div className="mx-5 mb-4 p-4 rounded-[20px] border border-border-subtle bg-surface shadow-card shrink-0">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-3">
            {strings.home.lifetimeTitle}
          </h2>
          <div className="flex items-baseline gap-6 flex-wrap">
            <div>
              <div className="text-2xl font-semibold tracking-tight text-foreground leading-none">
                {formatNumber(lifetime.maalas)}
              </div>
              <div className="text-xs font-normal text-text-muted mt-1.5">
                {strings.home.lifetimeMaalasLabel}
              </div>
            </div>
            <div>
              <div className="text-2xl font-semibold tracking-tight text-foreground leading-none">
                {formatNumber(lifetime.naam)}
              </div>
              <div className="text-xs font-normal text-text-muted mt-1.5">
                {activePractice === 'mantra'
                  ? strings.home.lifetimeMantrasLabel
                  : strings.home.lifetimeNaamLabel}
              </div>
            </div>
            {lifetime.timeMinutes > 0 && (
              <div>
                <div className="text-2xl font-semibold tracking-tight text-foreground leading-none tabular-nums">
                  {formatDurationHHMM(lifetime.timeMinutes)}
                </div>
                <div className="text-xs font-normal text-text-muted mt-1.5">
                  {strings.home.lifetimeTimeLabel}
                </div>
              </div>
            )}
          </div>
        </div>
          </motion.div>
        </AnimatePresence>
        )}
      </div>
      </div>

      {/* Quiet Undo Toast */}
      <AnimatePresence>
        {undoToast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="absolute bottom-[76px] left-4 right-4 z-40 rounded-2xl bg-foreground text-background px-4 py-3 shadow-xl flex items-center justify-between gap-3"
          >
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold leading-snug">
                {undoToast.headline}
              </span>
              {undoToast.progressLine && (
                <span className="text-[11px] opacity-80 leading-snug mt-0.5">
                  {undoToast.progressLine}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleUndoLog}
              className="min-h-[44px] px-3 rounded-xl bg-background/15 text-background text-xs font-bold shrink-0 cursor-pointer tactile-utility tactile-focus"
            >
              {strings.logging.undoButton}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Navigation: Home | Naam Jap | Lifestyle */}
      <div className="absolute bottom-0 left-0 right-0 h-16 border-t border-divider bg-nav-bg flex z-40">
        <button
          type="button"
          onClick={() => handleSwitchMainTab('home')}
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center gap-1 h-full border-t-2 cursor-pointer transition-[color,opacity] active:opacity-75 tactile-focus ${
            activeMainTab === 'home'
              ? 'border-nav-active text-nav-active'
              : 'border-transparent text-text-muted'
          }`}
        >
          <Home size={19} />
          <span className="text-[11px] font-medium leading-tight">
            {strings.home.navHome}
          </span>
        </button>

        {appSettings.naamJapEnabled && (
          <button
            type="button"
            onClick={() => handleSwitchMainTab('naam_jap')}
            className={`flex-1 min-h-[44px] flex flex-col items-center justify-center gap-1 h-full border-t-2 cursor-pointer transition-[color,opacity] active:opacity-75 tactile-focus ${
              activeMainTab === 'naam_jap'
                ? 'border-nav-active text-nav-active'
                : 'border-transparent text-text-muted'
            }`}
          >
            <RosaryIcon size={19} />
            <span className="text-[11px] font-medium leading-tight">
              {strings.home.navNaamJap}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => handleSwitchMainTab('lifestyle')}
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center gap-1 h-full border-t-2 cursor-pointer transition-[color,opacity] active:opacity-75 tactile-focus ${
            activeMainTab === 'lifestyle'
              ? 'border-nav-active text-nav-active'
              : 'border-transparent text-text-muted'
          }`}
        >
          <Sprout size={19} />
          <span className="text-[11px] font-medium leading-tight">
            {strings.home.navLifestyle}
          </span>
        </button>
      </div>

      {/* Monthly Calendar Drill-Down Sheet */}
      <AnimatePresence>
        {calendarInitial && (
          <MonthlyCalendarSheet
            initialYear={calendarInitial.year}
            initialMonth={calendarInitial.month}
            weekStart={appSettings.weekStart}
            variant={activePractice}
            entries={activeEntries}
            currentTarget={activeTarget}
            targetHistory={activeTargetHistory}
            onClose={() => setCalendarInitial(null)}
            onEditEntry={openEditEntry}
            onLogForDate={(dateStr) => openLogSheet(dateStr)}
          />
        )}
      </AnimatePresence>

      {/* Log Naam Jap Bottom Sheet */}
      <AnimatePresence>
        {showLogSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeLogSheet}
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex flex-col justify-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface rounded-t-[28px] border-t border-border-subtle p-6 pb-8 flex flex-col gap-4 max-h-[90%] overflow-y-auto shadow-card"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  {activePractice === 'mantra'
                    ? strings.logging.mantraSheetTitle
                    : strings.logging.sheetTitle}
                </h2>
                <button
                  type="button"
                  onClick={closeLogSheet}
                  aria-label={strings.home.targetSheet.cancelButton}
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer tactile-utility tactile-focus"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Method Selector: Maala | Counter | Time (or Maala | Counter in Mantra mode) */}
              <div className="flex p-1 rounded-2xl bg-surface-muted border border-border-subtle gap-1">
                {(activePractice === 'mantra'
                  ? (['maala', 'counter'] as LogMethod[])
                  : (['maala', 'counter', 'time'] as LogMethod[])
                ).map((method) => {
                  const isSelected = logMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => handleSelectLogMethod(method)}
                      className={`flex-1 min-h-[44px] py-2 rounded-xl text-sm font-semibold transition-all active:opacity-80 tactile-focus cursor-pointer ${
                        isSelected
                          ? 'bg-action-bg text-action-fg shadow-sm'
                          : 'text-text-muted hover:text-foreground'
                      }`}
                    >
                      {methodLabels[method]}
                    </button>
                  );
                })}
              </div>

              {/* Repeat Last + Quick Chips */}
              <div className="flex flex-col gap-2">
                {lastEntry && (
                  <button
                    type="button"
                    onClick={handleApplyRepeatLast}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-border-subtle bg-surface-recessed text-xs font-semibold text-foreground hover:border-primary/50 tactile-row tactile-focus cursor-pointer text-left flex items-center justify-between"
                  >
                    <span>
                      {strings.logging.repeatLast(
                        formatEntrySummary(lastEntry, activePractice, strings)
                      )}
                    </span>
                    <span className="text-primary">{methodLabels[lastEntry.method]}</span>
                  </button>
                )}

                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-medium text-text-muted">
                    {recentForMethod.length > 0
                      ? strings.logging.quickPicksLabel
                      : strings.logging.startersLabel}
                    :
                  </span>
                  {(recentForMethod.length > 0
                    ? recentForMethod
                    : [METHOD_STARTERS[logMethod]]
                  ).map((chipVal) => {
                    const isActive = logNumeric === chipVal;
                    return (
                      <button
                        key={chipVal}
                        type="button"
                        onClick={() => setLogValue(String(chipVal))}
                        className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-semibold border tactile-secondary tactile-focus cursor-pointer ${
                          isActive
                            ? 'bg-action-bg text-action-fg border-border-action'
                            : 'bg-surface-recessed text-foreground border-border-subtle'
                        }`}
                      >
                        {formatMethodValue(logMethod, chipVal, activePractice, strings)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Value Input: Wheel Picker for Time, +/- Steppers for Maala/Counter */}
              {logMethod === 'time' ? (
                <DurationWheelPicker
                  valueMinutes={logNumeric}
                  onChange={(mins) => setLogValue(mins <= 0 ? '' : String(mins))}
                  ariaLabel={strings.logging.sheetTitle}
                />
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleLogStep(-1)}
                      aria-label={strings.logging.decreaseValueAria}
                      className="w-12 h-12 min-w-[44px] min-h-[44px] rounded-full bg-surface-muted text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer shrink-0"
                    >
                      <Minus size={20} />
                    </button>

                    <div className="flex-1 min-w-0">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={logValue}
                        onChange={(e) =>
                          setLogValue(e.target.value.replace(/[^0-9]/g, ''))
                        }
                        placeholder={strings.logging.valuePlaceholder}
                        aria-label={strings.logging.sheetTitle}
                        className="w-full text-center text-4xl font-bold text-primary bg-transparent border-b-2 border-primary pb-1.5 outline-none min-h-[48px] placeholder:text-text-muted"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleLogStep(1)}
                      aria-label={strings.logging.increaseValueAria}
                      className="w-12 h-12 min-w-[44px] min-h-[44px] rounded-full bg-surface-muted text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer shrink-0"
                    >
                      <Plus size={20} />
                    </button>
                  </div>

                  {logNumeric > 0 && (
                    <p className="text-center text-xs font-medium text-text-muted -mt-1">
                      {logMethod === 'maala' &&
                        strings.onboarding3.conversionMaala(
                          formatNumber(logNumeric),
                          formatNumber(maalaToNaam(logNumeric)),
                          logNumeric === 1,
                          countUnitWord
                        )}
                      {logMethod === 'counter' &&
                        strings.onboarding3.conversionNaam(
                          formatNumber(logNumeric),
                          formatNumber(naamToMaala(logNumeric)),
                          naamToMaala(logNumeric) === 1,
                          countUnitWord
                        )}
                    </p>
                  )}
                </>
              )}

              {/* Quiet Text Link to In-App Timer (Time method, Today only) */}
              {logMethod === 'time' && logDate === todayStr && (
                <div className="flex justify-center -my-1">
                  <button
                    type="button"
                    onClick={handleGoToTimerFromSheet}
                    className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-accent-text hover:opacity-80 tactile-utility tactile-focus cursor-pointer"
                  >
                    {activeTimerSession !== null
                      ? strings.logging.returnToTimerLink
                      : strings.logging.startTimerLink}
                  </button>
                </div>
              )}

              {/* Date Picker Row (Defaults to Today) */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-medium text-text-muted flex items-center gap-1.5">
                  <Calendar size={14} />
                  {strings.logging.dateLabel}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setLogDate(todayStr)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-full text-xs font-semibold border tactile-secondary tactile-focus cursor-pointer ${
                      logDate === todayStr
                        ? 'bg-action-bg text-action-fg border-border-action'
                        : 'bg-surface-recessed text-foreground border-border-subtle'
                    }`}
                  >
                    {strings.logging.today}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogDate(yesterdayStr)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-full text-xs font-semibold border tactile-secondary tactile-focus cursor-pointer ${
                      logDate === yesterdayStr
                        ? 'bg-action-bg text-action-fg border-border-action'
                        : 'bg-surface-recessed text-foreground border-border-subtle'
                    }`}
                  >
                    {strings.logging.yesterday}
                  </button>
                  <button
                    type="button"
                    aria-label={strings.logging.pickDate}
                    onClick={() => {
                      const [yearStr, monthStr] = logDate.split('-');
                      const year = Number(yearStr) || new Date().getFullYear();
                      const month = monthStr ? Number(monthStr) - 1 : new Date().getMonth();
                      closeLogSheet();
                      setCalendarInitial({ year, month });
                    }}
                    className="min-h-[44px] px-3 py-1.5 rounded-full text-xs font-medium bg-surface-recessed text-foreground border border-border-subtle tactile-secondary tactile-focus cursor-pointer flex items-center gap-1.5"
                  >
                    <Calendar size={13} className="text-text-muted shrink-0" />
                    <span className="tabular-nums">
                      {(() => {
                        const [yyyy, mm, dd] = logDate.split('-');
                        return yyyy && mm && dd ? `${dd}/${mm}/${yyyy}` : logDate;
                      })()}
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveEntry}
                disabled={logNumeric <= 0}
                className={`w-full min-h-[50px] py-3 px-6 rounded-full text-sm font-semibold tactile-primary tactile-focus flex items-center justify-center ${
                  logNumeric > 0
                    ? 'bg-action-bg text-action-fg cursor-pointer'
                    : 'bg-surface-muted text-text-muted cursor-not-allowed pointer-events-none'
                }`}
              >
                {strings.logging.saveButton}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit / Delete Entry Bottom Sheet */}
      <AnimatePresence>
        {editingEntry && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setEditingEntry(null)}
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex flex-col justify-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface rounded-t-[28px] border-t border-border-subtle p-6 pb-8 flex flex-col gap-4 shadow-card"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    {strings.logging.editTitle}
                  </h2>
                  <p className="text-xs font-normal text-text-muted mt-0.5">
                    {getEntryOriginLabel(
                      editingEntry,
                      activePractice,
                      strings.logging.sourceLabels
                    ) ?? methodLabels[editingEntry.method]}{' '}
                    · {editingEntry.date}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  aria-label={strings.home.targetSheet.cancelButton}
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer tactile-utility tactile-focus"
                >
                  <X size={20} />
                </button>
              </div>

              {editingEntry.method === 'time' ? (
                <DurationWheelPicker
                  valueMinutes={editNumeric}
                  onChange={(mins) =>
                    setEditEntryValue(mins <= 0 ? '' : String(mins))
                  }
                  ariaLabel={strings.logging.editTitle}
                />
              ) : (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleEditEntryStep(-1)}
                    aria-label={strings.logging.decreaseValueAria}
                    className="w-12 h-12 min-w-[44px] min-h-[44px] rounded-full bg-surface-muted text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer shrink-0"
                  >
                    <Minus size={20} />
                  </button>

                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={editEntryValue}
                      onChange={(e) =>
                        setEditEntryValue(e.target.value.replace(/[^0-9]/g, ''))
                      }
                      aria-label={strings.logging.editTitle}
                      className="w-full text-center text-4xl font-bold text-primary bg-transparent border-b-2 border-primary pb-1.5 outline-none min-h-[48px]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleEditEntryStep(1)}
                    aria-label={strings.logging.increaseValueAria}
                    className="w-12 h-12 min-w-[44px] min-h-[44px] rounded-full bg-surface-muted text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer shrink-0"
                  >
                    <Plus size={20} />
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleSaveEditedEntry}
                  disabled={editNumeric <= 0}
                  className={`w-full min-h-[50px] py-3 px-6 rounded-full text-sm font-semibold tactile-primary tactile-focus flex items-center justify-center ${
                    editNumeric > 0
                      ? 'bg-action-bg text-action-fg cursor-pointer'
                      : 'bg-surface-muted text-text-muted cursor-not-allowed pointer-events-none'
                  }`}
                >
                  {strings.logging.saveChangesButton}
                </button>
                <button
                  type="button"
                  onClick={handleDeleteEditedEntry}
                  className="w-full min-h-[48px] py-3 px-6 rounded-full text-sm font-semibold bg-surface border tactile-destructive tactile-focus cursor-pointer"
                >
                  {strings.logging.deleteButton}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Target Bottom Sheet */}
      <AnimatePresence>
        {showTargetSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!isActiveTargetConfirmed) {
                handleConfirmDefaultOrSkipTarget();
              } else {
                setShowTargetSheet(false);
              }
            }}
            className="absolute inset-0 z-[60] bg-black/50 backdrop-blur-xs flex flex-col justify-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface rounded-t-[28px] border-t border-border-subtle p-6 pb-8 flex flex-col gap-4 shadow-card"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  {activePractice === 'mantra'
                    ? strings.logging.mantraTargetTitle
                    : strings.home.targetSheet.title}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    if (!isActiveTargetConfirmed) {
                      handleConfirmDefaultOrSkipTarget();
                    } else {
                      setShowTargetSheet(false);
                    }
                  }}
                  aria-label={strings.home.targetSheet.cancelButton}
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer tactile-utility tactile-focus"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex p-1 rounded-2xl bg-surface-muted border border-border-subtle gap-1">
                {(activePractice === 'mantra'
                  ? (['maala', 'naam'] as TargetUnit[])
                  : (['naam', 'maala', 'time'] as TargetUnit[])
                ).map((u) => {
                  const isSelected = draftUnit === u;
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleSelectTargetUnit(u)}
                      className={`flex-1 min-h-[44px] py-2 rounded-xl text-sm font-semibold transition-all active:opacity-80 tactile-focus cursor-pointer ${
                        isSelected
                          ? 'bg-action-bg text-action-fg shadow-sm'
                          : 'text-text-muted hover:text-foreground'
                      }`}
                    >
                      {activePractice === 'mantra'
                        ? strings.logging.mantraTargetUnits[u]
                        : strings.onboarding3.units[u]}
                    </button>
                  );
                })}
              </div>

              {draftUnit === 'time' ? (
                <DurationWheelPicker
                  valueMinutes={draftNumeric}
                  onChange={(mins) =>
                    handleUpdateDraftValue(mins <= 0 ? '' : String(mins))
                  }
                  ariaLabel={strings.home.targetSheet.title}
                />
              ) : (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSheetStep(-1)}
                    aria-label={strings.logging.decreaseValueAria}
                    className="w-12 h-12 min-w-[44px] min-h-[44px] rounded-full bg-surface-muted text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer shrink-0"
                  >
                    <Minus size={20} />
                  </button>

                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={draftValue}
                      onChange={(e) =>
                        handleUpdateDraftValue(
                          e.target.value.replace(/[^0-9]/g, '')
                        )
                      }
                      placeholder={strings.onboarding3.inputPlaceholder}
                      aria-label={strings.home.targetSheet.title}
                      className={`w-full text-center bg-transparent border-b-2 border-primary pb-1.5 outline-none min-h-[48px] transition-colors ${
                        draftValue
                          ? 'text-3xl font-bold text-primary'
                          : 'text-xs font-medium text-foreground placeholder:text-text-muted'
                      }`}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSheetStep(1)}
                    aria-label={strings.logging.increaseValueAria}
                    className="w-12 h-12 min-w-[44px] min-h-[44px] rounded-full bg-surface-muted text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer shrink-0"
                  >
                    <Plus size={20} />
                  </button>
                </div>
              )}

              {sheetConversionText && (
                <p className="text-center text-xs font-medium text-text-muted">
                  {sheetConversionText}
                </p>
              )}

              <p className="text-center text-xs text-text-muted">
                {strings.onboarding3.changeAnytime}
              </p>

              <button
                type="button"
                onClick={handleSaveTarget}
                disabled={draftNumeric <= 0}
                className={`w-full min-h-[50px] py-3 px-6 rounded-full text-sm font-semibold tactile-primary tactile-focus flex items-center justify-center ${
                  draftNumeric > 0
                    ? 'bg-action-bg text-action-fg cursor-pointer'
                    : 'bg-surface-muted text-text-muted cursor-not-allowed pointer-events-none'
                }`}
              >
                {strings.home.targetSheet.saveButton}
              </button>

              {!isActiveTargetConfirmed && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmDefaultOrSkipTarget}
                    className="flex-1 min-h-[44px] py-2.5 px-4 rounded-full text-xs font-semibold bg-surface-recessed border border-border-subtle text-foreground tactile-secondary tactile-focus cursor-pointer"
                  >
                    {strings.home.firstLogPrompt.keepDefaultButton}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDefaultOrSkipTarget}
                    className="min-h-[44px] py-2.5 px-4 rounded-full text-xs font-medium text-text-muted hover:text-foreground tactile-utility tactile-focus cursor-pointer"
                  >
                    {strings.home.firstLogPrompt.skipButton}
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
