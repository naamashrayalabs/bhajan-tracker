import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { Home, SlidersHorizontal, Edit3, Minus, Plus, X, Calendar, ChevronRight } from 'lucide-react';
import {
  BhaktiEntry,
  LogMethod,
  SadhanaTarget,
  TargetHistoryItem,
  TargetUnit,
  Theme,
  TimerMode,
  TimerSession,
} from '../types';
import {
  endSession,
  formatDuration,
  formatNumber,
  getLastApproxNaam,
  getLastEntry,
  getLastUsedMethod,
  getLocalDateString,
  getRecentValuesForMethod,
  getRelativeLocalDateString,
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
import { STRINGS } from '../strings';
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
import { InsightsScreen } from './InsightsScreen';
import { NaamJapScreen } from './NaamJapScreen';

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
  return (
    <div className="px-4 @[340px]:px-5 pt-3.5 pb-2.5 shrink-0">
      <div className="flex items-center justify-between gap-2 h-11">
        <button
          type="button"
          onClick={onSettingsClick}
          aria-label={STRINGS.home.settingsLabel}
          className="min-w-[44px] min-h-[44px] -ml-2.5 rounded-xl text-foreground/75 hover:text-foreground flex items-center justify-center cursor-pointer shrink-0 tactile-utility tactile-focus"
        >
          <SlidersHorizontal size={19} />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full border border-logo-ring-border bg-logo-ring-bg flex items-center justify-center overflow-hidden p-0.5 shrink-0">
            <img
              src="/logos/logo-light.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain brand-logo-light"
            />
            <img
              src="/logos/logo-dark.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain brand-logo-dark"
            />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-foreground truncate">
            {STRINGS.home.brandFirst} {STRINGS.home.brandSecond}
          </span>
        </div>

        {rightSlot ?? <div className="w-11 shrink-0" aria-hidden="true" />}
      </div>
    </div>
  );
}

function SettingsScreenPlaceholder({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute inset-0 bg-background z-50 flex flex-col items-center justify-center gap-4">
      <p className="text-text-muted text-sm">
        {STRINGS.home.settingsPlaceholder}
      </p>
      <button
        type="button"
        onClick={onClose}
        className="min-h-[44px] px-4 text-primary text-sm font-semibold cursor-pointer tactile-utility tactile-focus"
      >
        {STRINGS.home.closeButton}
      </button>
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

function formatMethodValue(method: LogMethod, value: number): string {
  if (method === 'maala') {
    const unit =
      value === 1
        ? STRINGS.home.unitNames.maalaSingular
        : STRINGS.home.unitNames.maalaPlural;
    return `${formatNumber(value)} ${unit}`;
  }
  if (method === 'counter') {
    return `${formatNumber(value)} ${STRINGS.home.unitNames.naam}`;
  }
  return formatDuration(value);
}

function formatEntrySummary(
  entry: Pick<BhaktiEntry, 'method' | 'value' | 'approxNaam'>
): string {
  const base = formatMethodValue(entry.method, entry.value);
  if (entry.method === 'time' && (entry.approxNaam ?? 0) > 0) {
    return `${base} (~${formatNumber(entry.approxNaam!)})`;
  }
  return base;
}

function createEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function HomeScreen({ theme: _theme }: { theme: Theme }) {
  const [activeMainTab, setActiveMainTab] = useState<'home' | 'naam_jap'>('home');
  const [showSettings, setShowSettings] = useState(false);
  const [showInsights, setShowInsights] = useState(false);

  const [target, setTarget] = useState<SadhanaTarget | null>(() => loadTarget());
  const [targetHistory, setTargetHistory] = useState<TargetHistoryItem[]>(() =>
    loadTargetHistory()
  );
  const [entries, setEntries] = useState<BhaktiEntry[]>(() => loadEntries());

  // Edit Target Sheet
  const [showTargetSheet, setShowTargetSheet] = useState(false);
  const [draftUnit, setDraftUnit] = useState<TargetUnit>('naam');
  const [draftValue, setDraftValue] = useState<string>('');

  // Log Naam Jap Sheet
  const [showLogSheet, setShowLogSheet] = useState(false);
  const [logMethod, setLogMethod] = useState<LogMethod>('maala');
  const [logValue, setLogValue] = useState<string>('');
  const [logApproxNaam, setLogApproxNaam] = useState<string>('');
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

  // Edit/Delete Entry Sheet
  const [editingEntry, setEditingEntry] = useState<BhaktiEntry | null>(null);
  const [editEntryValue, setEditEntryValue] = useState<string>('');
  const [editEntryApprox, setEditEntryApprox] = useState<string>('');

  // Quiet Undo Toast
  const [undoToast, setUndoToast] = useState<{
    headline: string;
    progressLine: string | null;
    previousEntries: BhaktiEntry[];
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const syncFromStorage = useCallback(() => {
    setTarget(loadTarget());
    setTargetHistory(loadTargetHistory());
    setEntries(loadEntries());
    setActiveTimerSession(loadTimerSession());
    setTimerBannerNowMs(Date.now());
  }, []);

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
      ? STRINGS.home.timerRunningBanner(clock)
      : STRINGS.home.timerPausedBanner(clock);
  }, [activeTimerSession, timerBannerNowMs]);

  const progress = progressToday(target, entries);
  const breakdown = todayBreakdown(entries);
  const week = weekDots(entries);
  const lifetime = lifetimeTotals(entries);

  const formatTargetSummaryForState = (
    targetVal: SadhanaTarget | null,
    entryList: BhaktiEntry[]
  ) => {
    if (!targetVal) return null;
    const p = progressToday(targetVal, entryList);

    if (targetVal.unit === 'time') {
      const currentText = formatDuration(p.completedMinutes);
      const targetText = formatDuration(targetVal.value);
      let message = STRINGS.home.progressZero(currentText, targetText);
      if (p.completedMinutes >= targetVal.value) {
        message = STRINGS.home.progressComplete(currentText, targetText);
      } else if (p.completedMinutes > 0) {
        message = STRINGS.home.progressPartialTime(currentText, targetText);
      }
      return {
        bigCurrent: currentText,
        targetLabel: targetText,
        message,
        subLine: null as string | null,
      };
    }

    if (targetVal.unit === 'maala') {
      const approxPrefix = p.hasApproxNaam ? '~' : '';
      const currentText = `${approxPrefix}${formatNumber(p.completedMaalas)}`;
      const unitWord =
        targetVal.value === 1
          ? STRINGS.home.unitNames.maalaSingular
          : STRINGS.home.unitNames.maalaPlural;
      const targetText = `${formatNumber(targetVal.value)} ${unitWord}`;

      let message = STRINGS.home.progressZero(currentText, targetText);
      if (p.percent >= 100) {
        message = STRINGS.home.progressComplete(currentText, targetText);
      } else if (p.completedNaam > 0) {
        message = STRINGS.home.progressPartialNaam(currentText, targetText);
      }

      const subLine =
        p.completedNaam > 0
          ? `${approxPrefix}${formatNumber(p.completedNaam)} ${STRINGS.home.unitNames.naam}`
          : null;

      return {
        bigCurrent: currentText,
        targetLabel: targetText,
        message,
        subLine,
      };
    }

    const approxPrefix = p.hasApproxNaam ? '~' : '';
    const currentText = `${approxPrefix}${formatNumber(p.completedNaam)}`;
    const targetText = formatNumber(targetVal.value);

    let message = STRINGS.home.progressZero(currentText, targetText);
    if (p.completedNaam >= targetVal.value) {
      message = STRINGS.home.progressComplete(currentText, targetText);
    } else if (p.completedNaam > 0) {
      message = STRINGS.home.progressPartialNaam(currentText, targetText);
    }

    return {
      bigCurrent: currentText,
      targetLabel: `${targetText} ${STRINGS.home.unitNames.naam}`,
      message,
      subLine: null as string | null,
    };
  };

  const summary = formatTargetSummaryForState(target, entries);

  // Target Sheet Handlers
  const openTargetSheet = () => {
    if (target) {
      setDraftUnit(target.unit);
      setDraftValue(String(target.value));
    } else {
      setDraftUnit('naam');
      setDraftValue('');
    }
    setShowTargetSheet(true);
  };

  const handleSheetStep = (deltaSign: 1 | -1) => {
    const current = parseInt(draftValue, 10) || 0;
    const next = Math.max(0, current + deltaSign * TARGET_UNIT_STEPS[draftUnit]);
    setDraftValue(next === 0 ? '' : String(next));
  };

  const handleSaveTarget = () => {
    const numeric = parseInt(draftValue, 10) || 0;
    if (numeric <= 0) return;

    const updated: SadhanaTarget = { unit: draftUnit, value: numeric };
    saveTarget(updated);
    setTarget(updated);
    setTargetHistory(loadTargetHistory());
    setShowTargetSheet(false);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const draftNumeric = parseInt(draftValue, 10) || 0;
  const getSheetConversionLine = () => {
    if (draftNumeric <= 0) return null;
    if (draftUnit === 'maala') {
      return STRINGS.onboarding3.conversionMaala(
        formatNumber(draftNumeric),
        formatNumber(maalaToNaam(draftNumeric)),
        draftNumeric === 1
      );
    }
    if (draftUnit === 'naam') {
      const maalas = naamToMaala(draftNumeric);
      return STRINGS.onboarding3.conversionNaam(
        formatNumber(draftNumeric),
        formatNumber(maalas),
        maalas === 1
      );
    }
    return STRINGS.onboarding3.conversionTime(formatDuration(draftNumeric));
  };
  const sheetConversionText = getSheetConversionLine();

  // Log Sheet Handlers
  const todayStr = getLocalDateString();
  const yesterdayStr = getRelativeLocalDateString(-1);

  const openLogSheet = () => {
    const defaultMethod = getLastUsedMethod(entries, target);
    setIsLoggingFromTimer(false);
    setActiveTimerSession(loadTimerSession());
    setLogMethod(defaultMethod);
    setLogValue('');
    setLogApproxNaam('');
    setLogDate(getLocalDateString());
    setShowLogSheet(true);
  };

  const openLogSheetFromTimer = (result: FinishTimerResult) => {
    setIsLoggingFromTimer(true);
    setActiveTimerSession(loadTimerSession());
    setLogMethod('time');
    setLogValue(String(result.minutes));
    setLogApproxNaam('');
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
    setLogApproxNaam('');
  };

  const handleLogStep = (deltaSign: 1 | -1) => {
    const current = parseInt(logValue, 10) || 0;
    const next = Math.max(0, current + deltaSign * METHOD_STEPS[logMethod]);
    setLogValue(next === 0 ? '' : String(next));
  };

  const lastEntry = getLastEntry(entries);
  const recentForMethod = getRecentValuesForMethod(entries, logMethod, 3);
  const lastApproxNaam = getLastApproxNaam(entries);

  const handleApplyRepeatLast = () => {
    if (!lastEntry) return;
    setLogMethod(lastEntry.method);
    setLogValue(String(lastEntry.value));
    setLogApproxNaam(
      lastEntry.method === 'time' && lastEntry.approxNaam
        ? String(lastEntry.approxNaam)
        : ''
    );
  };

  const logNumeric = parseInt(logValue, 10) || 0;
  const approxNumeric = parseInt(logApproxNaam, 10) || 0;

  const handleSaveEntry = () => {
    if (logNumeric <= 0) return;

    const newEntry: BhaktiEntry = {
      id: createEntryId(),
      date: logDate,
      method: logMethod,
      ...(isLoggingFromTimer && logMethod === 'time'
        ? { source: 'timer' as const }
        : {}),
      value: logNumeric,
      ...(logMethod === 'time' && approxNumeric > 0
        ? { approxNaam: approxNumeric }
        : {}),
      createdAt: new Date().toISOString(),
    };

    const previousEntries = entries;
    const nextEntries = [...entries, newEntry];
    saveEntries(nextEntries);
    if (isLoggingFromTimer) {
      clearTimerSession();
      setIsLoggingFromTimer(false);
      setActiveTimerSession(null);
    }
    setEntries(nextEntries);
    setShowLogSheet(false);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));

    const entryText = formatEntrySummary(newEntry);
    const dateLabel =
      logDate === todayStr
        ? undefined
        : logDate === yesterdayStr
          ? STRINGS.logging.yesterday
          : logDate;
    const nextSummary = formatTargetSummaryForState(target, nextEntries);

    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setUndoToast({
      headline: STRINGS.logging.loggedToast(entryText, dateLabel),
      progressLine: nextSummary ? nextSummary.message : null,
      previousEntries,
    });
    toastTimerRef.current = setTimeout(() => {
      setUndoToast(null);
    }, 5500);
  };

  const handleUndoLog = () => {
    if (!undoToast) return;
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    saveEntries(undoToast.previousEntries);
    setEntries(undoToast.previousEntries);
    setUndoToast(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  // Edit / Delete Entry Handlers
  const openEditEntry = (entry: BhaktiEntry) => {
    setEditingEntry(entry);
    setEditEntryValue(String(entry.value));
    setEditEntryApprox(
      entry.method === 'time' && entry.approxNaam ? String(entry.approxNaam) : ''
    );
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
  const editApproxNumeric = parseInt(editEntryApprox, 10) || 0;

  const handleSaveEditedEntry = () => {
    if (!editingEntry || editNumeric <= 0) return;

    const nextEntries = entries.map((item) => {
      if (item.id !== editingEntry.id) return item;
      const updated: BhaktiEntry = {
        ...item,
        value: editNumeric,
      };
      if (item.method === 'time' && editApproxNumeric > 0) {
        updated.approxNaam = editApproxNumeric;
      } else {
        delete updated.approxNaam;
      }
      return updated;
    });

    saveEntries(nextEntries);
    setEntries(nextEntries);
    setEditingEntry(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleDeleteEditedEntry = () => {
    if (!editingEntry) return;
    const nextEntries = entries.filter((item) => item.id !== editingEntry.id);
    saveEntries(nextEntries);
    setEntries(nextEntries);
    setEditingEntry(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleSwitchMainTab = (nextTab: 'home' | 'naam_jap') => {
    if (activeMainTab === 'naam_jap' && nextTab !== 'naam_jap') {
      endSession();
      setTimerLaunchIntent(null);
      window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
    }
    setActiveMainTab(nextTab);
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="@container flex flex-col h-full bg-background relative overflow-hidden pb-16">
      <AnimatePresence>
        {activeMainTab === 'naam_jap' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-x-0 top-0 bottom-16 z-30"
          >
            <NaamJapScreen
              headerSlot={
                <AppHeader onSettingsClick={() => setShowSettings(true)} />
              }
              target={target}
              entries={entries}
              onOpenTargetSheet={openTargetSheet}
              onFinishTimer={openLogSheetFromTimer}
              externalTimerIntent={timerLaunchIntent}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSettings && (
          <SettingsScreenPlaceholder onClose={() => setShowSettings(false)} />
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
              onBack={() => setShowInsights(false)}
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
        {/* 1. Header */}
        <AppHeader
          onSettingsClick={() => setShowSettings(true)}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowInsights(true)}
              aria-label={STRINGS.insights.entryAria}
              className="min-w-[44px] min-h-[44px] -mr-2 px-1.5 rounded-xl text-xs font-medium text-foreground/85 hover:text-foreground flex items-center justify-end gap-1.5 cursor-pointer shrink-0 tactile-utility tactile-focus"
            >
              <InsightsBarsIcon size={14} />
              <span>{STRINGS.insights.entryButton}</span>
            </button>
          }
        />

        {/* Quiet Running/Paused Timer Banner (when active on Home) */}
        {timerBannerText && (
          <button
            type="button"
            onClick={handleOpenActiveTimerFromBanner}
            aria-label={STRINGS.home.timerBannerAria}
            className="mx-5 mb-3 px-4 py-2.5 min-h-[44px] rounded-[20px] border border-border-subtle bg-surface shadow-card flex items-center justify-between gap-3 text-left tactile-row tactile-focus cursor-pointer shrink-0"
          >
            <span className="text-xs font-medium text-foreground tabular-nums">
              {timerBannerText}
            </span>
            <ChevronRight size={15} className="text-accent-text shrink-0" />
          </button>
        )}

        {/* 2. Progress Card */}
        <div className="mx-5 mb-3.5 p-4 rounded-[20px] border border-border-subtle bg-surface shadow-card shrink-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              {STRINGS.home.progressTitle}
            </span>
            <button
              type="button"
              onClick={openTargetSheet}
              aria-label={STRINGS.home.editTargetAria}
              className="min-h-[44px] -my-2.5 px-1.5 -mr-1.5 rounded-xl text-xs font-medium text-accent-text flex items-center gap-1 hover:opacity-80 tactile-utility tactile-focus cursor-pointer"
            >
              <Edit3 size={12} />
              <span>
                {target
                  ? STRINGS.home.editTargetAction
                  : STRINGS.home.noTargetAction}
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
                  className={`h-full rounded-full bg-progress-fill transition-all duration-500 motion-reduce:transition-none ${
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
              {progress.hasApproxNaam && (
                <p className="mt-1 text-[11px] text-text-muted">
                  {STRINGS.home.approxSymbolNote}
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
                {STRINGS.home.noTargetTitle}
              </p>
              <p className="text-xs text-text-muted mt-1">
                {STRINGS.home.breakdownEmpty}
              </p>
            </button>
          )}
        </div>

        {/* 3. Primary Log Naam Jap Button */}
        <div className="mx-5 mb-3.5 shrink-0">
          <button
            type="button"
            onClick={openLogSheet}
            className="w-full min-h-[50px] py-3 px-6 rounded-full bg-action-bg text-action-fg font-semibold text-sm tactile-primary tactile-focus flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <RosaryIcon size={18} />
            <span>{STRINGS.home.logButton}</span>
          </button>
        </div>

        {/* 4. Today's Breakdown */}
        <div className="mx-5 mb-3.5 p-4 rounded-[20px] border border-border-subtle bg-surface shadow-card shrink-0">
          <div className="flex items-start justify-between gap-3 mb-2.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted leading-snug max-w-[115px]">
              {STRINGS.home.breakdownTitle}
            </h2>
            {breakdown.groups.length > 0 && (
              <span className="text-[11px] text-text-muted text-right leading-snug max-w-[165px]">
                {STRINGS.logging.breakdownTapHint}
              </span>
            )}
          </div>

          {breakdown.groups.length === 0 ? (
            <p className="text-sm text-text-muted">
              {STRINGS.home.breakdownEmpty}
            </p>
          ) : (
            <div className="flex flex-col gap-3.5">
              {breakdown.groups.map((group) => {
                const subtotalText =
                  group.method === 'counter'
                    ? `${formatNumber(group.subtotalValue)} ${STRINGS.home.unitNames.naam}`
                    : group.method === 'maala'
                      ? `${formatMethodValue('maala', group.subtotalValue)} (${formatNumber(group.subtotalNaam)} ${STRINGS.home.unitNames.naam})`
                      : `${formatDuration(group.subtotalValue)}${
                          group.hasApproxNaam
                            ? ` (~${formatNumber(group.subtotalNaam)} ${STRINGS.home.unitNames.naam})`
                            : ''
                        }`;

                return (
                  <div key={group.method} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-[13px]">
                      <span className="font-semibold text-foreground">
                        {STRINGS.logging.methods[group.method]}
                      </span>
                      <span className="text-xs text-text-muted font-normal">
                        {STRINGS.logging.breakdownSubtotal}: {subtotalText}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2">
                      {group.entries.map((entry) => (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => openEditEntry(entry)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-surface-recessed border border-border-subtle flex items-center justify-between gap-3 text-left hover:border-accent-text/50 tactile-row tactile-focus cursor-pointer"
                        >
                          <span className="text-[13px] font-semibold text-foreground">
                            {formatEntrySummary(entry)}
                          </span>
                          <span className="flex items-center gap-2 text-xs text-text-muted">
                            {entry.method === 'maala' && (
                              <span>
                                {formatNumber(naamEquivalent(entry))}{' '}
                                {STRINGS.home.unitNames.naam}
                              </span>
                            )}
                            <Edit3 size={14} />
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}

              <div className="pt-3 border-t border-divider flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  {STRINGS.logging.breakdownTotal}
                </span>
                <span className="text-[13px] font-semibold text-foreground">
                  {breakdown.hasApproxNaam ? '~' : ''}
                  {formatNumber(breakdown.totalMaalas)}{' '}
                  {breakdown.totalMaalas === 1
                    ? STRINGS.home.unitNames.maalaSingular
                    : STRINGS.home.unitNames.maalaPlural}{' '}
                  · {breakdown.hasApproxNaam ? '~' : ''}
                  {formatNumber(breakdown.totalNaam)} {STRINGS.home.unitNames.naam}
                  {breakdown.totalMinutes > 0
                    ? ` · ${formatDuration(breakdown.totalMinutes)}`
                    : ''}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 5. This Week (Seven Circular Mon-Sun Indicators) */}
        <div className="mx-4 @[340px]:mx-5 mb-3.5 p-3.5 @[340px]:p-4 rounded-[20px] border border-border-subtle bg-surface shadow-card shrink-0">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-3">
            {STRINGS.home.weekTitle}
          </h2>
          <div className="grid grid-cols-7 gap-1 @[310px]:gap-1.5 @[355px]:gap-2 justify-items-center">
            {week.map((day) => (
              <div
                key={day.date}
                title={day.label}
                aria-label={`${day.label}: ${day.showedUp ? 'active' : 'none'}`}
                className={`w-6 h-6 @[290px]:w-7 @[290px]:h-7 @[355px]:w-9 @[355px]:h-9 rounded-full flex items-center justify-center text-[11px] @[355px]:text-xs font-semibold transition-colors ${
                  day.showedUp
                    ? 'bg-indicator-active text-indicator-active-fg'
                    : 'bg-surface-recessed border border-border-subtle text-text-muted'
                }`}
              >
                {day.shortLabel}
              </div>
            ))}
          </div>
        </div>

        {/* 6. Yearly Activity Heatmap */}
        <YearlyGrid
          entries={entries}
          currentTarget={target}
          targetHistory={targetHistory}
        />

        {/* 7. Lifetime Total */}
        <div className="mx-5 mb-4 p-4 rounded-[20px] border border-border-subtle bg-surface shadow-card shrink-0">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-3">
            {STRINGS.home.lifetimeTitle}
          </h2>
          <div className="flex items-baseline gap-6 flex-wrap">
            <div>
              <div className="text-2xl font-semibold tracking-tight text-foreground leading-none">
                {lifetime.hasApproximateCounts ? '~' : ''}
                {formatNumber(lifetime.maalas)}
              </div>
              <div className="text-xs font-normal text-text-muted mt-1.5">
                {STRINGS.home.lifetimeMaalasLabel}
              </div>
            </div>
            <div>
              <div className="text-2xl font-semibold tracking-tight text-foreground leading-none">
                {lifetime.hasApproximateCounts ? '~' : ''}
                {formatNumber(lifetime.naam)}
              </div>
              <div className="text-xs font-normal text-text-muted mt-1.5">
                {STRINGS.home.lifetimeNaamLabel}
              </div>
            </div>
            {lifetime.timeMinutes > 0 && (
              <div>
                <div className="text-2xl font-semibold tracking-tight text-foreground leading-none">
                  {formatDuration(lifetime.timeMinutes)}
                </div>
                <div className="text-xs font-normal text-text-muted mt-1.5">
                  {STRINGS.home.lifetimeTimeLabel}
                </div>
              </div>
            )}
          </div>
          {lifetime.hasApproximateCounts && (
            <p className="mt-2.5 text-[11px] text-text-muted">
              {STRINGS.home.lifetimeApproxNote}
            </p>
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
              {STRINGS.logging.undoButton}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Navigation: Home | Naam Jap */}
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
          <span className="text-[11px] font-medium">
            {STRINGS.home.navHome}
          </span>
        </button>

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
          <span className="text-[11px] font-medium">
            {STRINGS.home.navNaamJap}
          </span>
        </button>
      </div>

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
                  {STRINGS.logging.sheetTitle}
                </h2>
                <button
                  type="button"
                  onClick={closeLogSheet}
                  aria-label={STRINGS.home.targetSheet.cancelButton}
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer tactile-utility tactile-focus"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Method Selector: Maala | Counter | Time */}
              <div className="flex p-1 rounded-2xl bg-surface-muted border border-border-subtle gap-1">
                {(['maala', 'counter', 'time'] as LogMethod[]).map((method) => {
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
                      {STRINGS.logging.methods[method]}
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
                      {STRINGS.logging.repeatLast(formatEntrySummary(lastEntry))}
                    </span>
                    <span className="text-primary">{STRINGS.logging.methods[lastEntry.method]}</span>
                  </button>
                )}

                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-medium text-text-muted">
                    {recentForMethod.length > 0
                      ? STRINGS.logging.quickPicksLabel
                      : STRINGS.logging.startersLabel}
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
                        {formatMethodValue(logMethod, chipVal)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Value Input with Large +/- Steppers */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleLogStep(-1)}
                  aria-label="Decrease log value"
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
                    placeholder={STRINGS.logging.valuePlaceholder}
                    aria-label={STRINGS.logging.sheetTitle}
                    className="w-full text-center text-4xl font-bold text-primary bg-transparent border-b-2 border-primary pb-1.5 outline-none min-h-[48px] placeholder:text-text-muted"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleLogStep(1)}
                  aria-label="Increase log value"
                  className="w-12 h-12 min-w-[44px] min-h-[44px] rounded-full bg-surface-muted text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer shrink-0"
                >
                  <Plus size={20} />
                </button>
              </div>

              {logNumeric > 0 && (
                <p className="text-center text-xs font-medium text-text-muted -mt-1">
                  {logMethod === 'maala' &&
                    STRINGS.onboarding3.conversionMaala(
                      formatNumber(logNumeric),
                      formatNumber(maalaToNaam(logNumeric)),
                      logNumeric === 1
                    )}
                  {logMethod === 'counter' &&
                    STRINGS.onboarding3.conversionNaam(
                      formatNumber(logNumeric),
                      formatNumber(naamToMaala(logNumeric)),
                      naamToMaala(logNumeric) === 1
                    )}
                  {logMethod === 'time' && formatDuration(logNumeric)}
                </p>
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
                      ? STRINGS.logging.returnToTimerLink
                      : STRINGS.logging.startTimerLink}
                  </button>
                </div>
              )}

              {/* Optional Approximate Naam Count (Time entries only) */}
              {logMethod === 'time' && (
                <div className="p-3.5 rounded-2xl bg-surface-recessed border border-border-subtle flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label
                      htmlFor="approx-naam-input"
                      className="text-xs font-medium text-text-muted"
                    >
                      {STRINGS.logging.approxLabel}
                    </label>
                    {lastApproxNaam !== null && (
                      <button
                        type="button"
                        onClick={() => setLogApproxNaam(String(lastApproxNaam))}
                        className="min-h-[44px] px-3 py-1.5 rounded-full bg-surface border border-border-subtle text-xs font-semibold text-primary tactile-secondary tactile-focus cursor-pointer"
                      >
                        {STRINGS.logging.useLastApprox(
                          formatNumber(lastApproxNaam)
                        )}
                      </button>
                    )}
                  </div>
                  <input
                    id="approx-naam-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={logApproxNaam}
                    onChange={(e) =>
                      setLogApproxNaam(e.target.value.replace(/[^0-9]/g, ''))
                    }
                    placeholder={STRINGS.logging.approxPlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-sm text-foreground placeholder:text-text-muted outline-none focus:border-primary"
                  />
                </div>
              )}

              {/* Date Picker Row (Defaults to Today) */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-medium text-text-muted flex items-center gap-1.5">
                  <Calendar size={14} />
                  {STRINGS.logging.dateLabel}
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
                    {STRINGS.logging.today}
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
                    {STRINGS.logging.yesterday}
                  </button>
                  <input
                    type="date"
                    value={logDate}
                    max={todayStr}
                    aria-label={STRINGS.logging.pickDate}
                    onChange={(e) => {
                      if (e.target.value) setLogDate(e.target.value);
                    }}
                    className="min-h-[44px] px-2.5 py-1.5 rounded-full text-xs font-medium bg-surface-recessed text-foreground border border-border-subtle outline-none focus:border-primary"
                  />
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
                {STRINGS.logging.saveButton}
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
                    {STRINGS.logging.editTitle}
                  </h2>
                  <p className="text-xs font-normal text-text-muted mt-0.5">
                    {STRINGS.logging.methods[editingEntry.method]} · {editingEntry.date}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  aria-label={STRINGS.home.targetSheet.cancelButton}
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer tactile-utility tactile-focus"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleEditEntryStep(-1)}
                  aria-label="Decrease entry value"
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
                    aria-label={STRINGS.logging.editTitle}
                    className="w-full text-center text-4xl font-bold text-primary bg-transparent border-b-2 border-primary pb-1.5 outline-none min-h-[48px]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleEditEntryStep(1)}
                  aria-label="Increase entry value"
                  className="w-12 h-12 min-w-[44px] min-h-[44px] rounded-full bg-surface-muted text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer shrink-0"
                >
                  <Plus size={20} />
                </button>
              </div>

              {editingEntry.method === 'time' && (
                <div className="p-3.5 rounded-2xl bg-surface-recessed border border-border-subtle flex flex-col gap-2">
                  <label
                    htmlFor="edit-approx-naam-input"
                    className="text-xs font-medium text-text-muted"
                  >
                    {STRINGS.logging.approxLabel}
                  </label>
                  <input
                    id="edit-approx-naam-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={editEntryApprox}
                    onChange={(e) =>
                      setEditEntryApprox(e.target.value.replace(/[^0-9]/g, ''))
                    }
                    placeholder={STRINGS.logging.approxPlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-sm text-foreground placeholder:text-text-muted outline-none focus:border-primary"
                  />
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
                  {STRINGS.logging.saveChangesButton}
                </button>
                <button
                  type="button"
                  onClick={handleDeleteEditedEntry}
                  className="w-full min-h-[48px] py-3 px-6 rounded-full text-sm font-semibold bg-surface border tactile-destructive tactile-focus cursor-pointer"
                >
                  {STRINGS.logging.deleteButton}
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
            onClick={() => setShowTargetSheet(false)}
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
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  {STRINGS.home.targetSheet.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowTargetSheet(false)}
                  aria-label={STRINGS.home.targetSheet.cancelButton}
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer tactile-utility tactile-focus"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex p-1 rounded-2xl bg-surface-muted border border-border-subtle gap-1">
                {(['naam', 'maala', 'time'] as TargetUnit[]).map((u) => {
                  const isSelected = draftUnit === u;
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setDraftUnit(u)}
                      className={`flex-1 min-h-[44px] py-2 rounded-xl text-sm font-semibold transition-all active:opacity-80 tactile-focus cursor-pointer ${
                        isSelected
                          ? 'bg-action-bg text-action-fg shadow-sm'
                          : 'text-text-muted hover:text-foreground'
                      }`}
                    >
                      {STRINGS.onboarding3.units[u]}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSheetStep(-1)}
                  aria-label="Decrease target"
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
                      setDraftValue(e.target.value.replace(/[^0-9]/g, ''))
                    }
                    placeholder={STRINGS.onboarding3.inputPlaceholder}
                    aria-label={STRINGS.home.targetSheet.title}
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
                  aria-label="Increase target"
                  className="w-12 h-12 min-w-[44px] min-h-[44px] rounded-full bg-surface-muted text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer shrink-0"
                >
                  <Plus size={20} />
                </button>
              </div>

              {sheetConversionText && (
                <p className="text-center text-xs font-medium text-text-muted">
                  {sheetConversionText}
                </p>
              )}

              <p className="text-center text-xs text-text-muted">
                {STRINGS.onboarding3.changeAnytime}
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
                {STRINGS.home.targetSheet.saveButton}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
