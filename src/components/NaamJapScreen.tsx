import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { Award, Check, ChevronDown, Keyboard, Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { BhaktiEntry, ChantSource, SadhanaTarget, TimerMode, TimerSession } from '../types';
import {
  CASE_INSENSITIVE_TYPING,
  ResolvedMantra,
  evaluateTypedScreen,
  getAllMantras,
  getEffectiveNaamWeight,
  resolveMantra,
} from '../mantras';
import {
  addToSession,
  buildWeightedEntryValues,
  clearSession,
  endSession,
  formatNumber,
  getActiveSession,
  loadCustomMantra,
  loadEntries,
  loadSelectedMantraId,
  loadTarget,
  progressToday,
  saveCustomMantra,
  saveEntries,
  saveSelectedMantraId,
  startSession,
  todayBreakdown,
} from '../sadhana';
import { StringsDictionary, useLocalizedStrings } from '../strings';
import {
  clearTimerSession,
  elapsedMs,
  finishTimer,
  FinishTimerResult,
  formatClockMs,
  formatCountdownMs,
  loadTimerSession,
  pauseTimer,
  remainingMs,
  resumeTimer,
  startTimer,
} from '../timer';
import { CustomMantraDialog } from './CustomMantraDialog';
import { formatDurationHHMM } from './DurationWheelPicker';
import { MaalaBeadRing } from './MaalaBeadRing';
import { TimerProgressRing } from './TimerProgressRing';
import {
  formatCompletedElapsed,
  TimerCompletionMethod,
  TimerCompletionModal,
  TimerCompletionPayload,
} from './TimerCompletionModal';
import {
  AppSettings,
  BHAKTI_SETTINGS_UPDATED_EVENT,
  loadAppSettings,
  updateAppSettings,
} from '../settings';

type NaamJapTabMode = ChantSource | 'timer';

const COUNTDOWN_PRESETS = [10, 20, 30, 45, 60] as const;

interface WakeLockSentinelLike {
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

const BHAKTI_DATA_UPDATED_EVENT = 'bhakti-data-updated';
const MALA_SIZE = 108;

function getCircleTextSizeClass(text: string): string {
  const len = text.length;
  if (len > 80) return 'text-[11px] leading-snug';
  if (len > 60) return 'text-xs leading-snug';
  if (len > 40) return 'text-sm leading-snug';
  if (len > 25) return 'text-base leading-snug';
  return 'text-xl leading-snug';
}

function getTypeTextSizeClass(targetLength: number): string {
  if (targetLength > 75) return 'text-sm leading-relaxed';
  if (targetLength > 40) return 'text-base leading-relaxed';
  return 'text-lg leading-loose';
}

type RenderSegment =
  | { type: 'word'; chars: Array<{ index: number; char: string }> }
  | { type: 'space'; index: number; isLineBreakSpace?: boolean };

function buildRenderLines(mantra: ResolvedMantra): RenderSegment[][] {
  if (!mantra.targetText) return [];

  const tokenizeSlice = (
    text: string,
    startOffset: number,
    trailingSpaceIndex?: number
  ): RenderSegment[] => {
    const segments: RenderSegment[] = [];
    let currentWord: Array<{ index: number; char: string }> = [];

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const absIndex = startOffset + i;
      if (ch === ' ') {
        if (currentWord.length > 0) {
          segments.push({ type: 'word', chars: currentWord });
          currentWord = [];
        }
        segments.push({ type: 'space', index: absIndex });
      } else {
        currentWord.push({ index: absIndex, char: ch });
      }
    }

    if (currentWord.length > 0) {
      segments.push({ type: 'word', chars: currentWord });
    }

    if (typeof trailingSpaceIndex === 'number') {
      segments.push({
        type: 'space',
        index: trailingSpaceIndex,
        isLineBreakSpace: true,
      });
    }

    return segments;
  };

  if (mantra.screenLines.length > 1) {
    let offset = 0;
    return mantra.screenLines.map((line, idx) => {
      const isLast = idx === mantra.screenLines.length - 1;
      const trailingSpaceIndex = isLast ? undefined : offset + line.length;
      const segments = tokenizeSlice(line, offset, trailingSpaceIndex);
      offset += line.length + 1;
      return segments;
    });
  }

  return [tokenizeSlice(mantra.targetText, 0)];
}

const INDIC_SCRIPT_REGEX = /[\u0900-\u0D7F]/;

function hasIndicScript(text: string): boolean {
  return INDIC_SCRIPT_REGEX.test(text);
}

function isCoarseTouchPointer(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
}

function buildWarmProgressLine(
  target: SadhanaTarget | null,
  strings: StringsDictionary
): string | null {
  if (!target) return null;
  const entries = loadEntries();
  const progress = progressToday(target, entries);

  if (target.unit === 'time') {
    const currentText = formatDurationHHMM(progress.completedMinutes);
    const targetText = formatDurationHHMM(target.value);
    if (progress.completedMinutes >= target.value) {
      return strings.home.progressComplete(currentText, targetText);
    }
    if (progress.completedMinutes > 0) {
      return strings.home.progressPartialTime(currentText, targetText);
    }
    return strings.home.progressZero(currentText, targetText);
  }

  if (target.unit === 'maala') {
    const currentText = formatNumber(progress.completedMaalas);
    const unitWord =
      target.value === 1
        ? strings.home.unitNames.maalaSingular
        : strings.home.unitNames.maalaPlural;
    const targetText = `${formatNumber(target.value)} ${unitWord}`;
    if (progress.percent >= 100) {
      return strings.home.progressComplete(currentText, targetText);
    }
    if (progress.completedNaam > 0) {
      return strings.home.progressPartialNaam(currentText, targetText);
    }
    return strings.home.progressZero(currentText, targetText);
  }

  const currentText = formatNumber(progress.completedNaam);
  const targetText = `${formatNumber(target.value)} ${strings.home.unitNames.naam}`;
  if (progress.percent >= 100) {
    return strings.home.progressComplete(currentText, targetText);
  }
  if (progress.completedNaam > 0) {
    return strings.home.progressPartialNaam(currentText, targetText);
  }
  return strings.home.progressZero(currentText, targetText);
}

export function NaamJapScreen({
  headerSlot,
  target,
  entries,
  onOpenTargetSheet,
  onFinishTimer,
  externalTimerIntent,
}: {
  headerSlot: React.ReactNode;
  target: SadhanaTarget | null;
  entries: BhaktiEntry[];
  onOpenTargetSheet: () => void;
  onFinishTimer?: (result: FinishTimerResult) => void;
  externalTimerIntent?: { nonce: number; subMode?: TimerMode } | null;
}) {
  const instanceId = useId();
  const { locale, strings } = useLocalizedStrings();
  // Keep reference so TypeScript and Stage 4 share the single typing sensitivity toggle
  void CASE_INSENSITIVE_TYPING;

  const [mode, setMode] = useState<NaamJapTabMode>(() => {
    if (externalTimerIntent) return 'timer';
    const active = getActiveSession();
    if (active && active.count > 0) return active.source;
    if (loadTimerSession()) return 'timer';
    return active?.source ?? 'tap';
  });
  const [selectedMantraId, setSelectedMantraId] = useState<string>(() =>
    loadSelectedMantraId()
  );
  const [customText, setCustomText] = useState<string>(() => loadCustomMantra());
  const [isMantraOpen, setIsMantraOpen] = useState(false);

  const [sessionCount, setSessionCount] = useState<number>(() => {
    const existing = getActiveSession();
    return existing?.count ?? 0;
  });
  const [sessionChantCount, setSessionChantCount] = useState<number>(() => {
    const existing = getActiveSession();
    return existing?.chants ?? 0;
  });

  // Timer mode state (backed by bhakti_timer_session timestamps)
  const [timerSession, setTimerSession] = useState<TimerSession | null>(() =>
    loadTimerSession()
  );
  const [timerSubMode, setTimerSubMode] = useState<TimerMode>(() => {
    const existing = loadTimerSession();
    if (existing) return existing.mode;
    return externalTimerIntent?.subMode ?? 'stopwatch';
  });
  const [timerNowMs, setTimerNowMs] = useState<number>(() => Date.now());
  const [confirmTimerClear, setConfirmTimerClear] = useState(false);
  const [timerNotice, setTimerNotice] = useState<string | null>(null);
  const [countdownInputStr, setCountdownInputStr] = useState<string>(() =>
    target?.unit === 'time' && target.value > 0 ? String(target.value) : '10'
  );
  const [countdownPromptDismissed, setCountdownPromptDismissed] = useState(false);
  const [appSettings, setAppSettings] = useState<AppSettings>(() =>
    loadAppSettings()
  );
  const [keepScreenOn, setKeepScreenOn] = useState<boolean>(
    () => loadAppSettings().keepScreenOn
  );
  const wakeLockSentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const vibratedSessionKeyRef = useRef<string | null>(null);

  const wakeLockSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  const [showMalaOverlay, setShowMalaOverlay] = useState(false);
  const [overlayMaalasCount, setOverlayMaalasCount] = useState(0);
  const [isCompletingMaala, setIsCompletingMaala] = useState(false);
  const malaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maalaResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [confirmClear, setConfirmClear] = useState(false);
  const [timerCompletionPayload, setTimerCompletionPayload] =
    useState<TimerCompletionPayload | null>(null);
  const [timerUndoToast, setTimerUndoToast] = useState<{
    headline: string;
    previousEntries: BhaktiEntry[];
  } | null>(null);
  const timerUndoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isCustomDialogOpen, setIsCustomDialogOpen] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    headline: string;
    progressLine: string | null;
  } | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);

  // Stage 4 Type mode state
  const [typedRaw, setTypedRaw] = useState('');
  const [cursorPos, setCursorPos] = useState(0);
  const [isTypeFocused, setIsTypeFocused] = useState(false);
  const [isScreenFading, setIsScreenFading] = useState(false);
  const [highlightRep, setHighlightRep] = useState<number | null>(null);
  const [keyboardInsetPx, setKeyboardInsetPx] = useState(0);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const displayBoxRef = useRef<HTMLDivElement | null>(null);
  const isComposingRef = useRef(false);
  const maxCountedOnScreenRef = useRef(0);
  const screenFadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repHighlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focusScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mantras = useMemo(
    () => getAllMantras(customText, locale),
    [customText, locale]
  );
  const selectedMantra = useMemo(
    () => resolveMantra(selectedMantraId, customText, locale),
    [selectedMantraId, customText, locale]
  );
  const activeWeight = useMemo(
    () => getEffectiveNaamWeight(selectedMantra, appSettings),
    [selectedMantra, appSettings]
  );

  const typedEval = useMemo(
    () => evaluateTypedScreen(typedRaw, selectedMantra),
    [typedRaw, selectedMantra]
  );
  const renderLines = useMemo(
    () => buildRenderLines(selectedMantra),
    [selectedMantra]
  );

  const clearMaalaCompletionHold = useCallback(() => {
    if (maalaResetTimerRef.current) {
      clearTimeout(maalaResetTimerRef.current);
      maalaResetTimerRef.current = null;
    }
    setIsCompletingMaala(false);
  }, []);

  const triggerMalaOverlay = useCallback(
    (totalCount: number) => {
      setOverlayMaalasCount(Math.floor(totalCount / MALA_SIZE));
      setShowMalaOverlay(true);
      if (malaTimerRef.current) clearTimeout(malaTimerRef.current);
      malaTimerRef.current = setTimeout(() => {
        setShowMalaOverlay(false);
      }, 3000);
      if (maalaResetTimerRef.current) clearTimeout(maalaResetTimerRef.current);
      if (appSettings.maalaCompletionHold) {
        setIsCompletingMaala(true);
        maalaResetTimerRef.current = setTimeout(() => {
          maalaResetTimerRef.current = null;
          setIsCompletingMaala(false);
        }, 900);
      } else {
        setIsCompletingMaala(false);
      }
    },
    [appSettings.maalaCompletionHold]
  );

  const syncFromStore = useCallback(() => {
    setSelectedMantraId(loadSelectedMantraId());
    setCustomText(loadCustomMantra());
    const active = getActiveSession();
    setSessionCount(active?.count ?? 0);
    setSessionChantCount(active?.chants ?? 0);
    const loadedTimer = loadTimerSession();
    setTimerSession(loadedTimer);
    if (!loadedTimer) {
      vibratedSessionKeyRef.current = null;
      setCountdownPromptDismissed(false);
      setConfirmTimerClear(false);
      setTimerNotice(null);
    }
    setTimerNowMs(Date.now());
  }, []);

  // Apply external navigation requests into Timer mode (e.g. from Log sheet link)
  useEffect(() => {
    if (!externalTimerIntent) return;
    clearMaalaCompletionHold();
    if (mode !== 'timer') {
      endSession();
      setSessionCount(0);
      setSessionChantCount(0);
    }
    const existingTimer = loadTimerSession();
    setMode('timer');
    setTimerSession(existingTimer);
    setTimerSubMode(
      existingTimer ? existingTimer.mode : (externalTimerIntent.subMode ?? 'stopwatch')
    );
    setConfirmTimerClear(false);
    setTimerNotice(null);
    setTimerNowMs(Date.now());
  }, [externalTimerIntent]);

  const resetTypingScreen = useCallback((keepFocus: boolean) => {
    if (screenFadeTimerRef.current) {
      clearTimeout(screenFadeTimerRef.current);
      screenFadeTimerRef.current = null;
    }
    if (repHighlightTimerRef.current) {
      clearTimeout(repHighlightTimerRef.current);
      repHighlightTimerRef.current = null;
    }
    maxCountedOnScreenRef.current = 0;
    isComposingRef.current = false;
    setTypedRaw('');
    setCursorPos(0);
    setIsScreenFading(false);
    setHighlightRep(null);

    const el = inputRef.current;
    if (el) {
      el.value = '';
      if (keepFocus) {
        el.focus({ preventScroll: true });
        try {
          el.setSelectionRange(0, 0);
        } catch {
          // Ignore selection errors on unsupported browsers
        }
      }
    }
  }, []);

  useEffect(() => {
    if (mode !== 'timer' && !getActiveSession()) {
      startSession(mode);
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        const active = getActiveSession();
        if (active && active.count > 0) {
          addToSession(0, active.source);
          window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
        }
      } else {
        setTimerSession(loadTimerSession());
        setTimerNowMs(Date.now());
      }
    };

    const handleWindowFocus = () => {
      setTimerSession(loadTimerSession());
      setTimerNowMs(Date.now());
    };

    window.addEventListener(BHAKTI_DATA_UPDATED_EVENT, syncFromStore);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener(BHAKTI_DATA_UPDATED_EVENT, syncFromStore);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (malaTimerRef.current) clearTimeout(malaTimerRef.current);
      if (maalaResetTimerRef.current) clearTimeout(maalaResetTimerRef.current);
      if (screenFadeTimerRef.current) clearTimeout(screenFadeTimerRef.current);
      if (repHighlightTimerRef.current) clearTimeout(repHighlightTimerRef.current);
      if (focusScrollTimerRef.current) clearTimeout(focusScrollTimerRef.current);
    };
  }, [syncFromStore]);

  // Tick timer display roughly once per second only while running
  const isTimerRunning = Boolean(timerSession && timerSession.pausedAt === null);
  useEffect(() => {
    if (!isTimerRunning) return;
    setTimerNowMs(Date.now());
    const id = setInterval(() => {
      setTimerNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [isTimerRunning]);

  // Optional screen Wake Lock while timer is running and tab is visible (off by default)
  useEffect(() => {
    if (!wakeLockSupported) return;
    let cancelled = false;

    const releaseWakeLock = async () => {
      const current = wakeLockSentinelRef.current;
      wakeLockSentinelRef.current = null;
      if (current) {
        try {
          await current.release();
        } catch {
          // Ignore release failures when already inactive
        }
      }
    };

    const requestWakeLock = async () => {
      if (
        !keepScreenOn ||
        !isTimerRunning ||
        document.visibilityState !== 'visible'
      ) {
        await releaseWakeLock();
        return;
      }
      if (wakeLockSentinelRef.current) return;
      try {
        const navWithWakeLock = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
        };
        const sentinel = await navWithWakeLock.wakeLock?.request('screen');
        if (!sentinel) return;
        if (cancelled) {
          sentinel.release().catch(() => {});
          return;
        }
        sentinel.addEventListener?.('release', () => {
          if (wakeLockSentinelRef.current === sentinel) {
            wakeLockSentinelRef.current = null;
          }
        });
        wakeLockSentinelRef.current = sentinel;
      } catch {
        // Browsers may decline Wake Lock (e.g. battery saver mode)
      }
    };

    requestWakeLock();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      } else {
        releaseWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      releaseWakeLock();
    };
  }, [keepScreenOn, isTimerRunning, wakeLockSupported]);

  // Sync app settings & mantra preference updates from Settings
  useEffect(() => {
    const handleSettingsSync = () => {
      const latest = loadAppSettings();
      setAppSettings(latest);
      setKeepScreenOn(latest.keepScreenOn);
    };
    const handleDataSync = () => {
      setSelectedMantraId(loadSelectedMantraId());
      setCustomText(loadCustomMantra());
    };
    window.addEventListener(BHAKTI_SETTINGS_UPDATED_EVENT, handleSettingsSync);
    window.addEventListener(BHAKTI_DATA_UPDATED_EVENT, handleDataSync);
    return () => {
      window.removeEventListener(BHAKTI_SETTINGS_UPDATED_EVENT, handleSettingsSync);
      window.removeEventListener(BHAKTI_DATA_UPDATED_EVENT, handleDataSync);
    };
  }, []);

  // Gently vibrate / sound once and open Timer Completion Modal when an active countdown reaches zero
  useEffect(() => {
    if (!timerSession || timerSession.mode !== 'countdown' || timerSession.pausedAt !== null) {
      return;
    }
    const rem = remainingMs(timerSession, timerNowMs);
    if (rem > 0) return;

    const sessionKey = `${timerSession.startDate}-${timerSession.startedAt}-${timerSession.targetMs ?? 0}`;
    if (vibratedSessionKeyRef.current === sessionKey) return;
    vibratedSessionKeyRef.current = sessionKey;

    if (
      appSettings.vibrationFeedback &&
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      try {
        navigator.vibrate([140, 80, 140]);
      } catch {
        // Ignore vibrate errors on restricted browsers
      }
    }

    if (appSettings.soundCues && typeof window !== 'undefined') {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(528, ctx.currentTime);
          gain.gain.setValueAtTime(0.08, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.65);
        }
      } catch {
        // Ignore AudioContext restriction errors
      }
    }

    const now = Date.now();
    const targetMs = timerSession.targetMs ?? elapsedMs(timerSession, now);
    const paused = pauseTimer(now);
    setTimerSession(paused);
    setTimerNowMs(now);
    if (appSettings.timerCompletionAutoModal) {
      setTimerCompletionPayload({
        elapsedMs: targetMs,
        minutes: Math.max(1, Math.round(targetMs / 60_000)),
        startDate: timerSession.startDate,
      });
    }
  }, [timerSession, timerNowMs, appSettings]);

  // Keep the display box and hint visible above on-screen mobile keyboards
  useEffect(() => {
    if (mode !== 'type') {
      setKeyboardInsetPx(0);
      return;
    }
    const vv = window.visualViewport;
    if (!vv) return;

    const handleViewportChange = () => {
      const hiddenBottom = Math.max(
        0,
        window.innerHeight - vv.height - vv.offsetTop
      );
      setKeyboardInsetPx(hiddenBottom > 60 ? hiddenBottom : 0);
      if (isTypeFocused && hiddenBottom > 60) {
        displayBoxRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }
    };

    vv.addEventListener('resize', handleViewportChange);
    vv.addEventListener('scroll', handleViewportChange);
    return () => {
      vv.removeEventListener('resize', handleViewportChange);
      vv.removeEventListener('scroll', handleViewportChange);
    };
  }, [mode, isTypeFocused]);

  const handleModeSwitch = (nextMode: NaamJapTabMode) => {
    if (nextMode === mode) return;
    clearMaalaCompletionHold();
    if (mode !== 'timer') {
      endSession();
    }
    if (nextMode !== 'timer') {
      startSession(nextMode);
    }
    resetTypingScreen(false);
    setMode(nextMode);
    setIsMantraOpen(false);
    setSessionCount(0);
    setSessionChantCount(0);
    setConfirmClear(false);
    setConfirmTimerClear(false);
    setStatusMessage(null);
    setTimerNotice(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleStartStopwatch = () => {
    const existing = loadTimerSession();
    if (existing) return;
    const created = startTimer('stopwatch');
    setTimerSession(created);
    setTimerNowMs(Date.now());
    setConfirmTimerClear(false);
    setTimerNotice(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const parsedCountdownMinutes = Math.max(
    0,
    Math.min(720, parseInt(countdownInputStr, 10) || 0)
  );

  const handleAdjustCountdownMinutes = (delta: number) => {
    const current = parsedCountdownMinutes;
    const next =
      delta < 0
        ? Math.max(1, current - Math.abs(delta))
        : Math.min(720, (current || 0) + delta);
    setCountdownInputStr(String(next));
    setTimerNotice(null);
  };

  const handleStartCountdown = () => {
    const existing = loadTimerSession();
    if (existing || parsedCountdownMinutes < 1) return;
    const created = startTimer('countdown', parsedCountdownMinutes * 60_000);
    vibratedSessionKeyRef.current = null;
    setCountdownPromptDismissed(false);
    setTimerSession(created);
    setTimerNowMs(Date.now());
    setConfirmTimerClear(false);
    setTimerNotice(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handlePauseTimer = () => {
    const updated = pauseTimer();
    setTimerSession(updated);
    setTimerNowMs(Date.now());
    setTimerNotice(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleResumeTimer = () => {
    const updated = resumeTimer();
    setTimerSession(updated);
    setTimerNowMs(Date.now());
    setConfirmTimerClear(false);
    setTimerNotice(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleFinishTimer = () => {
    const now = Date.now();
    const active = timerSession ?? loadTimerSession();
    if (!active) return;

    const result = finishTimer(active, now);
    if (!result) {
      setTimerNotice(strings.naamJap.timer.underMinDuration);
      return;
    }

    const rawElapsedMs = elapsedMs(active, now);
    const paused = active.pausedAt === null ? pauseTimer(now) : active;
    setTimerSession(paused);
    setTimerNowMs(now);
    setConfirmTimerClear(false);
    setTimerNotice(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));

    setTimerCompletionPayload({
      elapsedMs: rawElapsedMs,
      minutes: result.minutes,
      startDate: result.startDate,
    });
  };

  const handleSaveTimerCompletion = (
    method: TimerCompletionMethod,
    count: number
  ) => {
    if (!timerCompletionPayload) return;

    const previousEntries = loadEntries();
    const nowIso = new Date().toISOString();
    const baseId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    const newEntries: BhaktiEntry[] = [
      {
        id: `${baseId}-t`,
        date: timerCompletionPayload.startDate,
        method: 'time',
        source: 'timer',
        value: timerCompletionPayload.minutes,
        createdAt: nowIso,
      },
    ];

    if (count > 0) {
      const weightedValues = buildWeightedEntryValues(
        method,
        count,
        activeWeight
      );
      newEntries.push({
        id: `${baseId}-n`,
        date: timerCompletionPayload.startDate,
        method,
        source: 'timer',
        value: weightedValues.value,
        ...(typeof weightedValues.chants === 'number'
          ? { chants: weightedValues.chants }
          : {}),
        createdAt: nowIso,
      });
    }

    saveEntries([...previousEntries, ...newEntries]);
    clearTimerSession();
    vibratedSessionKeyRef.current = null;
    setCountdownPromptDismissed(false);
    setTimerSession(null);
    setTimerNowMs(Date.now());
    setTimerCompletionPayload(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));

    const durationText = formatCompletedElapsed(timerCompletionPayload.elapsedMs);
    const naamPart =
      count > 0
        ? method === 'maala'
          ? ` · ${formatNumber(count)} ${
              count === 1
                ? strings.home.unitNames.maalaSingular
                : strings.home.unitNames.maalaPlural
            }`
          : ` · ${formatNumber(count)} ${strings.home.unitNames.naam}`
        : '';

    if (timerUndoTimerRef.current) clearTimeout(timerUndoTimerRef.current);
    setTimerUndoToast({
      headline: strings.naamJap.timer.completionModal.loggedToast(
        durationText,
        naamPart
      ),
      previousEntries,
    });
    timerUndoTimerRef.current = setTimeout(() => {
      setTimerUndoToast(null);
    }, 5500);
  };

  const handleSkipTimerCompletion = () => {
    clearTimerSession();
    vibratedSessionKeyRef.current = null;
    setCountdownPromptDismissed(false);
    setTimerSession(null);
    setTimerNowMs(Date.now());
    setConfirmTimerClear(false);
    setTimerNotice(null);
    setTimerCompletionPayload(null);
  };

  const handleUndoTimerCompletion = () => {
    if (!timerUndoToast) return;
    if (timerUndoTimerRef.current) clearTimeout(timerUndoTimerRef.current);
    saveEntries(timerUndoToast.previousEntries);
    setTimerUndoToast(null);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleConfirmClearTimer = () => {
    clearTimerSession();
    vibratedSessionKeyRef.current = null;
    setCountdownPromptDismissed(false);
    setTimerSession(null);
    setTimerNowMs(Date.now());
    setConfirmTimerClear(false);
    setTimerNotice(strings.naamJap.timer.clearedStatus);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleSelectMantra = (mantraId: string) => {
    if (mantraId === 'custom') {
      setIsMantraOpen(false);
      setIsDarkTheme(Boolean(rootRef.current?.closest('.dark')));
      setIsCustomDialogOpen(true);
      return;
    }

    saveSelectedMantraId(mantraId);
    setSelectedMantraId(mantraId);
    setIsMantraOpen(false);
    setConfirmClear(false);
    setStatusMessage(null);
    resetTypingScreen(false);
    clearMaalaCompletionHold();

    endSession();
    startSession(mode);
    setSessionCount(0);
    setSessionChantCount(0);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleSaveCustomMantra = (normalizedText: string, weight: number) => {
    saveCustomMantra(normalizedText);
    saveSelectedMantraId('custom');
    updateAppSettings({ customMantraWeight: weight });
    setCustomText(normalizedText);
    setSelectedMantraId('custom');
    setIsCustomDialogOpen(false);
    setIsMantraOpen(false);
    setConfirmClear(false);
    setStatusMessage(null);
    resetTypingScreen(false);
    clearMaalaCompletionHold();

    endSession();
    startSession(mode);
    setSessionCount(0);
    setSessionChantCount(0);
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleSetPresetWeightMode = (choice: '1' | 'prescribed') => {
    if (selectedMantra.prescribedNaamPerCompletion <= 1) return;
    updateAppSettings({
      mantraWeightModes: {
        ...appSettings.mantraWeightModes,
        [selectedMantra.id]: choice,
      },
    });
  };

  const handleTapCircle = () => {
    const prevChants = sessionChantCount;
    const nextChants = prevChants + 1;
    const updated = addToSession(activeWeight, 'tap', new Date(), 1);
    setSessionCount(updated.count);
    setSessionChantCount(updated.chants);
    setConfirmClear(false);
    setStatusMessage(null);

    if (
      Math.floor(nextChants / MALA_SIZE) > Math.floor(prevChants / MALA_SIZE)
    ) {
      triggerMalaOverlay(nextChants);
    } else if (nextChants % MALA_SIZE !== 0) {
      clearMaalaCompletionHold();
    }

    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const syncCursorFromElement = (el: HTMLTextAreaElement) => {
    const maxLen = selectedMantra.targetText.length;
    if (isCoarseTouchPointer()) {
      const endPos = Math.min(el.value.length, maxLen);
      setCursorPos(endPos);
      if (
        !isComposingRef.current &&
        (el.selectionStart !== el.value.length ||
          el.selectionEnd !== el.value.length)
      ) {
        try {
          el.setSelectionRange(el.value.length, el.value.length);
        } catch {
          // Ignore on unsupported browsers
        }
      }
      return;
    }
    const sel = el.selectionStart ?? el.value.length;
    setCursorPos(Math.min(sel, maxLen));
  };

  const processTypedElement = (el: HTMLTextAreaElement, composing: boolean) => {
    if (isScreenFading) return;

    const maxLen = selectedMantra.targetText.length;
    if (!composing && el.value.length > maxLen) {
      el.value = el.value.slice(0, maxLen);
    }

    const nextValue = el.value;
    setTypedRaw(nextValue);
    setConfirmClear(false);
    setStatusMessage(null);
    syncCursorFromElement(el);

    if (composing) return;

    const evalResult = evaluateTypedScreen(nextValue, selectedMantra);
    if (evalResult.completedNaam > maxCountedOnScreenRef.current) {
      const chantDelta = evalResult.completedNaam - maxCountedOnScreenRef.current;
      const naamDelta = chantDelta * activeWeight;
      const newlyCompletedIdx = evalResult.completedNaam - 1;
      maxCountedOnScreenRef.current = evalResult.completedNaam;

      const prevChants = sessionChantCount;
      const nextChants = prevChants + chantDelta;
      const updated = addToSession(naamDelta, 'type', new Date(), chantDelta);
      setSessionCount(updated.count);
      setSessionChantCount(updated.chants);

      if (
        Math.floor(nextChants / MALA_SIZE) > Math.floor(prevChants / MALA_SIZE)
      ) {
        triggerMalaOverlay(nextChants);
      }

      setHighlightRep(newlyCompletedIdx);
      if (repHighlightTimerRef.current) clearTimeout(repHighlightTimerRef.current);
      repHighlightTimerRef.current = setTimeout(() => {
        setHighlightRep(null);
      }, 450);

      window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
    }

    if (evalResult.isScreenComplete && maxLen > 0) {
      setIsScreenFading(true);
      if (screenFadeTimerRef.current) clearTimeout(screenFadeTimerRef.current);
      screenFadeTimerRef.current = setTimeout(() => {
        resetTypingScreen(true);
      }, 500);
    }
  };

  const handleTypeFocus = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    setIsTypeFocused(true);
    syncCursorFromElement(e.currentTarget);
    if (focusScrollTimerRef.current) clearTimeout(focusScrollTimerRef.current);
    focusScrollTimerRef.current = setTimeout(() => {
      displayBoxRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 120);
  };

  const handleTypeBlur = () => {
    setIsTypeFocused(false);
    isComposingRef.current = false;
  };

  const handleTypeBeforeInput = (
    e: React.FormEvent<HTMLTextAreaElement>
  ) => {
    if (isScreenFading) {
      e.preventDefault();
    }
  };

  const handleTypeInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    processTypedElement(e.currentTarget, isComposingRef.current);
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
  };

  const handleCompositionEnd = (
    e: React.CompositionEvent<HTMLTextAreaElement>
  ) => {
    isComposingRef.current = false;
    processTypedElement(e.currentTarget, false);
  };

  const handleTypeSelect = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    syncCursorFromElement(e.currentTarget);
  };

  const handleTypeKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isScreenFading) {
      e.preventDefault();
      return;
    }
    if (
      isCoarseTouchPointer() &&
      (e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'Home' ||
        e.key === 'End')
    ) {
      e.preventDefault();
    }
  };

  const focusTypeInput = () => {
    const el = inputRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    if (isCoarseTouchPointer()) {
      try {
        el.setSelectionRange(el.value.length, el.value.length);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  };

  const handleFinishSession = () => {
    if (mode === 'timer') return;
    clearMaalaCompletionHold();
    const finished = endSession();
    startSession(mode);
    resetTypingScreen(false);
    setSessionCount(0);
    setSessionChantCount(0);
    setConfirmClear(false);

    const progressLine = buildWarmProgressLine(loadTarget(), strings);
    setStatusMessage({
      headline: finished
        ? strings.naamJap.finishedStatus(formatNumber(finished.count))
        : strings.naamJap.emptyFinishStatus,
      progressLine,
    });

    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const handleRequestClear = () => {
    if (sessionCount <= 0) return;
    setConfirmClear(true);
    setStatusMessage(null);
  };

  const handleConfirmClear = () => {
    if (mode === 'timer') return;
    clearMaalaCompletionHold();
    clearSession();
    startSession(mode);
    resetTypingScreen(false);
    setSessionCount(0);
    setSessionChantCount(0);
    setConfirmClear(false);
    setShowMalaOverlay(false);
    setStatusMessage({
      headline: strings.naamJap.clearedStatus,
      progressLine: null,
    });
    window.dispatchEvent(new Event(BHAKTI_DATA_UPDATED_EVENT));
  };

  const keepFocusOnPress = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (mode === 'type' && isTypeFocused) {
      e.preventDefault();
    }
  };

  const stopwatchElapsedMs =
    timerSession && timerSession.mode === 'stopwatch'
      ? elapsedMs(timerSession, timerNowMs)
      : 0;
  const stopwatchClockText = formatClockMs(stopwatchElapsedMs, true);
  const stopwatchStateLabel = !timerSession || timerSession.mode !== 'stopwatch'
    ? strings.naamJap.timer.states.ready
    : timerSession.pausedAt === null
      ? strings.naamJap.timer.states.running
      : strings.naamJap.timer.states.paused;

  const countdownRemainingMs =
    timerSession && timerSession.mode === 'countdown'
      ? remainingMs(timerSession, timerNowMs)
      : 0;
  const isCountdownComplete = Boolean(
    timerSession && timerSession.mode === 'countdown' && countdownRemainingMs <= 0
  );
  const countdownRingProgress =
    timerSession &&
    timerSession.mode === 'countdown' &&
    timerSession.targetMs &&
    timerSession.targetMs > 0
      ? Math.max(0, Math.min(1, countdownRemainingMs / timerSession.targetMs))
      : 0;
  const countdownClockText =
    timerSession && timerSession.mode === 'countdown'
      ? formatCountdownMs(countdownRemainingMs)
      : formatCountdownMs(parsedCountdownMinutes * 60_000);
  const countdownStateLabel = !timerSession || timerSession.mode !== 'countdown'
    ? strings.naamJap.timer.states.ready
    : timerSession.pausedAt !== null
      ? strings.naamJap.timer.states.paused
      : isCountdownComplete
        ? strings.naamJap.timer.extraTimeLabel
        : strings.naamJap.timer.remainingLabel;

  const countdownPresets = useMemo(() => {
    const items: Array<{ minutes: number; isTarget: boolean }> = [];
    const timeTarget =
      target?.unit === 'time' && target.value > 0 ? target.value : null;
    if (timeTarget) {
      items.push({ minutes: timeTarget, isTarget: true });
    }
    for (const preset of COUNTDOWN_PRESETS) {
      if (preset !== timeTarget) {
        items.push({ minutes: preset, isTarget: false });
      }
    }
    return items;
  }, [target]);

  const intoMala = sessionChantCount % MALA_SIZE;
  const completedSessionMaalas = Math.floor(sessionChantCount / MALA_SIZE);
  const isShowingCompletedMaala =
    isCompletingMaala && sessionChantCount > 0 && intoMala === 0;
  const displayedInMaala = isShowingCompletedMaala ? MALA_SIZE : intoMala;
  const malaPercent = Math.min(100, Math.round((intoMala / MALA_SIZE) * 100));
  const toNextMala = MALA_SIZE - intoMala;
  const circleDisplayText = selectedMantra.singleNaamText;

  const modeEntries = useMemo(() => {
    if (mode === 'tap') {
      return entries.filter(
        (entry) => entry.source === 'tap' || entry.category === 'inapp'
      );
    }
    if (mode === 'type') {
      return entries.filter(
        (entry) => entry.source === 'type' || entry.category === 'typing'
      );
    }
    return entries;
  }, [entries, mode]);

  const todayProgress = useMemo(
    () => progressToday(target, modeEntries),
    [target, modeEntries]
  );
  const breakdown = useMemo(() => todayBreakdown(modeEntries), [modeEntries]);

  const progressCardDisplay = useMemo(() => {
    if (!target) return null;
    if (target.unit === 'time') {
      return {
        current: formatDurationHHMM(todayProgress.completedMinutes),
        targetLabel: formatDurationHHMM(target.value),
        percent: todayProgress.percent,
      };
    }
    if (target.unit === 'maala') {
      const unitWord =
        target.value === 1
          ? strings.home.unitNames.maalaSingular
          : strings.home.unitNames.maalaPlural;
      return {
        current: formatNumber(todayProgress.completedMaalas),
        targetLabel: `${formatNumber(target.value)} ${unitWord}`,
        percent: todayProgress.percent,
      };
    }
    return {
      current: formatNumber(todayProgress.completedChants),
      targetLabel: `${formatNumber(target.value)} ${strings.home.unitNames.naam}`,
      percent: todayProgress.percent,
    };
  }, [target, todayProgress, strings]);

  const todayTotalMaalasUnit =
    breakdown.totalMaalas === 1
      ? strings.home.unitNames.maalaSingular
      : strings.home.unitNames.maalaPlural;

  return (
    <MotionConfig reducedMotion={appSettings.alwaysReduceMotion ? 'always' : 'user'}>
    <div
      ref={rootRef}
      className="h-full bg-background flex flex-col relative overflow-hidden"
    >
      {/* Calm 3-second Mala Completion Overlay */}
      <AnimatePresence>
        {showMalaOverlay && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center px-6"
          >
            <div className="rounded-[28px] border border-border-subtle bg-surface/95 backdrop-blur-md px-6 py-5 shadow-card flex flex-col items-center text-center gap-2.5 max-w-[280px]">
              <div className="w-12 h-12 rounded-2xl bg-secondary/20 border border-border-subtle text-accent-text flex items-center justify-center">
                <Award size={24} />
              </div>
              <p className="font-semibold text-lg tracking-tight text-foreground">
                {strings.naamJap.malaCompleteTitle}
              </p>
              <p className="text-xs text-text-muted">
                {strings.naamJap.malaCompleteCount(
                  formatNumber(overlayMaalasCount),
                  overlayMaalasCount === 1
                )}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main single-column scrollable Naam Jap body */}
      <div
        className="flex-1 overflow-y-auto pb-4 flex flex-col [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={
          keyboardInsetPx > 0
            ? { paddingBottom: `${keyboardInsetPx + 16}px` }
            : undefined
        }
      >
        {/* Shared Home Header */}
        {headerSlot}

        <div className="px-6 flex-1 flex flex-col gap-3">
          {/* 1. Mode Switcher: Tap | Type | Timer */}
          <div
            role="tablist"
            aria-label={strings.naamJap.modeSwitcherAria}
            className="flex p-1 rounded-2xl bg-surface-muted gap-1"
          >
            {(['tap', 'type', 'timer'] as NaamJapTabMode[]).map((item) => {
              const isActive = mode === item;
              return (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleModeSwitch(item)}
                  className={`flex-1 min-h-[44px] py-2 rounded-xl text-xs font-semibold relative cursor-pointer transition-[color,opacity] active:opacity-80 tactile-focus ${
                    isActive
                      ? 'text-primary'
                      : 'text-text-muted hover:text-foreground'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId={`naam-jap-mode-pill-${instanceId}`}
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 30,
                      }}
                      className="absolute inset-0 rounded-xl bg-surface shadow-sm"
                    />
                  )}
                  <span className="relative z-10">
                    {strings.naamJap.modes[item]}
                  </span>
                </button>
              );
            })}
          </div>

          {mode !== 'timer' ? (
            <>
              {/* 2. Mantra Selector (shared across Tap & Type modes) */}
              <div className="relative">
            <button
              type="button"
              onClick={() => setIsMantraOpen((prev) => !prev)}
              aria-expanded={isMantraOpen}
              aria-label={strings.naamJap.mantraSelectorAria}
              className="w-full min-h-[52px] rounded-2xl border border-border-subtle bg-surface px-4 py-3 shadow-card flex items-center justify-between gap-3 text-left cursor-pointer hover:border-primary/40 tactile-row tactile-focus"
            >
              <div className="min-w-0 flex flex-col">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  {strings.naamJap.mantraLabel}
                </span>
                <span className="text-sm font-semibold text-foreground truncate">
                  {selectedMantra.id === 'custom' && !selectedMantra.isEmptyCustom
                    ? selectedMantra.singleNaamText
                    : selectedMantra.name}
                </span>
              </div>
              <ChevronDown
                size={18}
                className={`text-text-muted shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                  isMantraOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {isMantraOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  role="listbox"
                  aria-label={strings.naamJap.mantraListAria}
                  className="mt-2 max-h-[300px] overflow-y-auto rounded-2xl border border-border-subtle bg-surface shadow-card p-1.5 flex flex-col gap-1 z-20"
                >
                  {mantras.map((mantra) => {
                    const isSelected = mantra.id === selectedMantraId;
                    const displayLabel =
                      mantra.id === 'custom' && !mantra.isEmptyCustom
                        ? `${mantra.name}: ${mantra.singleNaamText}`
                        : mantra.name;
                    const optionWeight = getEffectiveNaamWeight(
                      mantra,
                      appSettings
                    );
                    const showWeightChip =
                      mantra.prescribedNaamPerCompletion > 1 ||
                      (mantra.id === 'custom' &&
                        !mantra.isEmptyCustom &&
                        optionWeight > 1);
                    return (
                      <button
                        key={mantra.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelectMantra(mantra.id)}
                        className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-sm transition-colors cursor-pointer active:opacity-80 tactile-focus ${
                          isSelected
                            ? 'bg-primary/12 text-primary font-semibold'
                            : 'text-foreground hover:bg-surface-muted/60'
                        }`}
                      >
                        <span className="truncate min-w-0 flex-1">
                          {displayLabel}
                        </span>
                        <span className="flex items-center gap-1.5 shrink-0">
                          {showWeightChip && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface-recessed border border-border-subtle text-text-muted tabular-nums">
                              {strings.naamJap.weightPillBadge(
                                formatNumber(optionWeight)
                              )}
                            </span>
                          )}
                          {isSelected && (
                            <Check size={16} className="text-primary shrink-0" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Per-Preset 1x vs Prescribed Weight Toggle (for the 7 weighted presets) */}
            {selectedMantra.prescribedNaamPerCompletion > 1 && (
              <div className="mt-2 rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 py-2 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-medium text-text-muted">
                  {strings.naamJap.weightPerChantLabel}
                </span>
                <div
                  role="group"
                  aria-label={strings.naamJap.weightChoiceAria}
                  className="flex items-center gap-1.5"
                >
                  {(
                    [
                      { key: '1' as const, value: 1 },
                      {
                        key: 'prescribed' as const,
                        value: selectedMantra.prescribedNaamPerCompletion,
                      },
                    ] as const
                  ).map((opt) => {
                    const isOptionSelected =
                      opt.key === '1' ? activeWeight === 1 : activeWeight > 1;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={isOptionSelected}
                        onClick={() => handleSetPresetWeightMode(opt.key)}
                        className={`min-h-[44px] min-w-[44px] px-3.5 rounded-xl text-xs font-semibold border tabular-nums cursor-pointer tactile-secondary tactile-focus ${
                          isOptionSelected
                            ? 'bg-action-bg text-action-fg border-border-action'
                            : 'bg-surface text-foreground border-border-subtle'
                        }`}
                      >
                        {formatNumber(opt.value)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Custom Naam active weight + edit trigger */}
            {selectedMantra.id === 'custom' && !selectedMantra.isEmptyCustom && (
              <div className="mt-2 rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 py-2 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-text-muted">
                  {strings.naamJap.weightPerChantLabel}:{' '}
                  <span className="font-semibold text-foreground tabular-nums">
                    {strings.naamJap.weightPillBadge(formatNumber(activeWeight))}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsDarkTheme(Boolean(rootRef.current?.closest('.dark')));
                    setIsCustomDialogOpen(true);
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold bg-surface border border-border-subtle text-foreground cursor-pointer tactile-secondary tactile-focus"
                >
                  {strings.naamJap.customEditButton}
                </button>
              </div>
            )}
          </div>

          {/* 3. Main Practice Area */}
          {mode === 'tap' ? (
            <div className="flex flex-col items-center gap-2.5 pt-0.5">
              {/* 108-Bead Maala Ring + Central Tap Circle (Slide button intentionally omitted) */}
              <div className="w-full max-w-[288px] aspect-square relative flex items-center justify-center">
                <MaalaBeadRing litCount={displayedInMaala} />
                <button
                  type="button"
                  onClick={handleTapCircle}
                  aria-label={strings.naamJap.tapCircleAria(circleDisplayText)}
                  className="tactile-tap-circle tactile-focus w-[76%] h-[76%] rounded-full flex flex-col items-center justify-center px-6 py-4 text-center select-none cursor-pointer relative z-10 overflow-hidden"
                >
                  <div
                    aria-hidden="true"
                    className="tactile-tap-circle-ring pointer-events-none absolute inset-3 rounded-full"
                  />
                  {selectedMantra.lines.length > 1 ? (
                    <span
                      className={`relative z-10 flex flex-col items-center gap-1.5 font-semibold tracking-tight text-foreground break-words ${getCircleTextSizeClass(
                        circleDisplayText
                      )}`}
                    >
                      {selectedMantra.lines.map((line, idx) => (
                        <span key={idx} className="block text-balance">
                          {line}
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span
                      className={`relative z-10 font-semibold tracking-tight text-foreground break-words text-balance ${getCircleTextSizeClass(
                        circleDisplayText
                      )}`}
                    >
                      {circleDisplayText}
                    </span>
                  )}
                  <span className="pointer-events-none relative z-10 mt-1.5 text-[11px] leading-tight text-text-muted">
                    {activeWeight > 1
                      ? strings.naamJap.tapWeightedHint(
                          formatNumber(activeWeight)
                        )
                      : strings.naamJap.tapHint}
                  </span>
                </button>
              </div>

              {/* Compact 3-Metric Tap Summary */}
              <div className="@container w-full">
                <div className="w-full rounded-[24px] border border-border-subtle bg-surface shadow-card px-3.5 py-1.5 @[290px]:px-3 @[290px]:py-3 grid grid-cols-1 divide-y divide-border-subtle @[290px]:grid-cols-3 @[290px]:divide-y-0 @[290px]:gap-1.5 @[290px]:text-center">
                  <div className="min-w-0 flex items-center justify-between gap-2 py-2 @[290px]:block @[290px]:py-0">
                    <div className="text-[11px] @[290px]:text-[10px] font-semibold uppercase tracking-[0.04em] text-text-muted leading-tight">
                      {strings.naamJap.summary.sessionLabel}
                    </div>
                    <div className="flex flex-col items-end @[290px]:block">
                      <div className="font-semibold text-[15px] tracking-tight text-foreground @[290px]:mt-1 tabular-nums whitespace-nowrap">
                        {strings.naamJap.summary.naamValue(
                          formatNumber(sessionChantCount)
                        )}
                      </div>
                      {sessionCount > sessionChantCount && (
                        <div className="text-[11px] text-text-muted tabular-nums @[290px]:mt-0.5">
                          {formatNumber(sessionCount)}{' '}
                          {strings.home.unitNames.names}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="min-w-0 flex items-center justify-between gap-2 py-2 @[290px]:block @[290px]:py-0 @[290px]:border-x @[290px]:border-border-subtle @[290px]:px-1.5">
                    <div className="text-[11px] @[290px]:text-[10px] font-semibold uppercase tracking-[0.04em] text-text-muted leading-tight">
                      {strings.naamJap.summary.completedLabel}
                    </div>
                    <div className="font-semibold text-[15px] tracking-tight text-foreground @[290px]:mt-1 tabular-nums whitespace-nowrap">
                      {strings.naamJap.summary.maalaValue(
                        formatNumber(completedSessionMaalas),
                        completedSessionMaalas === 1
                      )}
                    </div>
                  </div>

                  <div className="min-w-0 flex items-center justify-between gap-2 py-2 @[290px]:block @[290px]:py-0">
                    <div className="text-[11px] @[290px]:text-[10px] font-semibold uppercase tracking-[0.04em] text-text-muted leading-tight">
                      {strings.naamJap.summary.currentMaalaLabel}
                    </div>
                    <div className="font-semibold text-[15px] tracking-tight text-foreground @[290px]:mt-1 tabular-nums whitespace-nowrap">
                      {strings.naamJap.malaProgress(
                        formatNumber(displayedInMaala),
                        formatNumber(MALA_SIZE)
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 pt-0.5">
              {/* Type Hint Row */}
              <div className="flex items-start gap-2 text-xs text-text-muted px-1">
                <Keyboard size={15} className="text-accent-text shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  {strings.naamJap.typing.hint}
                  {selectedMantra.screenLines.length > 1
                    ? ` ${strings.naamJap.typing.twoLineHint}`
                    : ''}
                </p>
              </div>

              {/* Type Display Box + Hidden Mobile-Safe Textarea */}
              <div
                ref={displayBoxRef}
                onClick={focusTypeInput}
                className={`relative w-full rounded-[24px] border bg-surface shadow-card p-5 flex flex-col items-center justify-center transition-colors cursor-text ${
                  selectedMantra.screenLines.length > 1
                    ? 'min-h-[164px]'
                    : 'min-h-[140px]'
                } ${
                  isTypeFocused
                    ? 'border-primary/50'
                    : 'border-border-subtle hover:border-primary/35'
                }`}
              >
                <textarea
                  ref={inputRef}
                  rows={1}
                  aria-label={strings.naamJap.typing.inputAria}
                  autoCapitalize="off"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  onFocus={handleTypeFocus}
                  onBlur={handleTypeBlur}
                  onBeforeInput={handleTypeBeforeInput}
                  onInput={handleTypeInput}
                  onSelect={handleTypeSelect}
                  onKeyDown={handleTypeKeyDown}
                  onCompositionStart={handleCompositionStart}
                  onCompositionEnd={handleCompositionEnd}
                  className="absolute inset-0 w-full h-full opacity-0 text-base resize-none caret-transparent cursor-text z-10 selection:bg-transparent"
                />

                {/* Visual Character Layer */}
                {(() => {
                  const isIndicPrompt = hasIndicScript(selectedMantra.targetText);
                  return (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none w-full font-medium text-center flex flex-col items-center justify-center gap-2 transition-opacity duration-500 ${
                    isIndicPrompt ? 'tracking-normal [unicode-bidi:normal]' : ''
                  } ${
                    isScreenFading ? 'opacity-0' : 'opacity-100'
                  } ${getTypeTextSizeClass(selectedMantra.targetText.length)}`}
                >
                  {renderLines.map((segments, lineIdx) => (
                    <div
                      key={lineIdx}
                      className={`flex flex-wrap items-center justify-center w-full ${
                        isIndicPrompt ? 'tracking-normal [unicode-bidi:normal]' : ''
                      }`}
                    >
                      {segments.map((seg, segIdx) => {
                        if (seg.type === 'space') {
                          const state = typedEval.charStates[seg.index] ?? 'untyped';
                          const isCursor =
                            isTypeFocused &&
                            !isScreenFading &&
                            cursorPos === seg.index;

                          let spaceClass = 'text-text-muted/60';
                          if (state === 'correct') {
                            spaceClass = 'text-primary';
                          } else if (state === 'wrong') {
                            spaceClass =
                              'text-typing-mismatch bg-typing-mismatch-bg underline decoration-typing-mismatch/70 underline-offset-4';
                          }

                          return (
                            <span
                              key={`sp-${seg.index}-${segIdx}`}
                              className={`inline-block px-1 min-w-[8px] rounded-[2px] ${spaceClass} ${
                                isCursor
                                  ? 'bg-primary/20 border-l-2 border-primary'
                                  : ''
                              }`}
                            >
                              {seg.isLineBreakSpace ? '\u21B5' : '\u00A0'}
                            </span>
                          );
                        }

                        // Render Indic/Devanagari words as a single unbroken text node so
                        // matras and halant conjuncts shape cleanly without dotted circles.
                        if (isIndicPrompt) {
                          const wordText = seg.chars.map((c) => c.char).join('');
                          const firstIdx = seg.chars[0]?.index ?? 0;
                          const lastIdx =
                            seg.chars[seg.chars.length - 1]?.index ?? firstIdx;
                          const states = seg.chars.map(
                            (c) => typedEval.charStates[c.index] ?? 'untyped'
                          );
                          const hasWrong = states.some((s) => s === 'wrong');
                          const allCorrect =
                            states.length > 0 &&
                            states.every((s) => s === 'correct');
                          const hasTyped = states.some((s) => s !== 'untyped');
                          const isActiveWord =
                            isTypeFocused &&
                            !isScreenFading &&
                            cursorPos >= firstIdx &&
                            cursorPos <= lastIdx;
                          const repUnitStride =
                            selectedMantra.lines.length > 1
                              ? selectedMantra.targetText.length + 1
                              : selectedMantra.lines[0].length + 1;
                          const repIdx = Math.floor(firstIdx / repUnitStride);
                          const isHighlighted =
                            highlightRep !== null && repIdx === highlightRep;

                          let wordClass = 'text-text-muted/60';
                          if (hasWrong) {
                            wordClass =
                              'text-typing-mismatch bg-typing-mismatch-bg underline decoration-typing-mismatch/70 underline-offset-4';
                          } else if (allCorrect) {
                            wordClass = 'text-primary';
                          } else if (hasTyped) {
                            wordClass = 'text-foreground';
                          }

                          return (
                            <span
                              key={`wd-${lineIdx}-${segIdx}`}
                              className={`inline-block whitespace-nowrap rounded-[4px] px-[1px] tracking-normal [unicode-bidi:normal] transition-colors ${wordClass} ${
                                isHighlighted ? 'bg-primary/15' : ''
                              } ${
                                isActiveWord
                                  ? 'bg-primary/10 underline decoration-primary/70 decoration-2 underline-offset-4'
                                  : ''
                              }`}
                            >
                              {wordText}
                            </span>
                          );
                        }

                        return (
                          <span
                            key={`wd-${lineIdx}-${segIdx}`}
                            className="inline-flex flex-nowrap whitespace-nowrap"
                          >
                            {seg.chars.map(({ index, char }) => {
                              const state =
                                typedEval.charStates[index] ?? 'untyped';
                              const isCursor =
                                isTypeFocused &&
                                !isScreenFading &&
                                cursorPos === index;

                              const repUnitStride =
                                selectedMantra.lines.length > 1
                                  ? selectedMantra.targetText.length + 1
                                  : selectedMantra.lines[0].length + 1;
                              const repIdx = Math.floor(index / repUnitStride);
                              const isHighlighted =
                                highlightRep !== null && repIdx === highlightRep;

                              let charClass = 'text-text-muted/60';
                              if (state === 'correct') {
                                charClass = 'text-primary';
                              } else if (state === 'wrong') {
                                charClass =
                                  'text-typing-mismatch bg-typing-mismatch-bg underline decoration-typing-mismatch/70 underline-offset-4';
                              }

                              return (
                                <span
                                  key={index}
                                  className={`rounded-[2px] transition-colors ${charClass} ${
                                    isHighlighted ? 'bg-primary/15' : ''
                                  } ${
                                    isCursor
                                      ? 'bg-primary/20 border-l-2 border-primary'
                                      : ''
                                  }`}
                                >
                                  {char}
                                </span>
                              );
                            })}
                          </span>
                        );
                      })}
                      {lineIdx === renderLines.length - 1 &&
                        isTypeFocused &&
                        !isScreenFading &&
                        cursorPos >= selectedMantra.targetText.length && (
                          <span
                            aria-hidden="true"
                            className="inline-block w-0.5 h-[1.1em] bg-primary/80 ml-0.5 align-middle"
                          />
                        )}
                    </div>
                  ))}
                </div>
                  );
                })()}

                {/* Focus prompt pill (taps fall through to hidden textarea) */}
                {!isTypeFocused && !isScreenFading && (
                  <div className="pointer-events-none mt-3 z-20">
                    <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-surface-recessed border border-border-subtle shadow-sm text-xs font-semibold text-primary">
                      {typedRaw.length > 0
                        ? strings.naamJap.typing.tapToContinue
                        : strings.naamJap.typing.tapToStart}
                    </span>
                  </div>
                )}
              </div>

              {/* Type Session & Character Progress Row */}
              <div className="flex items-center justify-between gap-2 flex-wrap px-1 text-xs text-text-muted">
                <div className="flex items-center gap-2 flex-wrap">
                  <span>
                    {strings.naamJap.sessionCountLabel(
                      formatNumber(sessionChantCount)
                    )}
                  </span>
                  {sessionCount > sessionChantCount && (
                    <span className="text-[11px] text-accent-text font-medium tabular-nums">
                      · {formatNumber(sessionCount)}{' '}
                      {strings.home.unitNames.names}
                    </span>
                  )}
                </div>
                {typedEval.typedCount > 0 && (
                  <span>
                    {strings.naamJap.typing.charCounter(
                      formatNumber(typedEval.typedCount),
                      formatNumber(typedEval.totalChars)
                    )}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons: Finish & Clear this session (shared by Tap & Type) */}
          <div className="w-full flex flex-col gap-2.5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleFinishSession}
                className="flex-1 min-h-[44px] px-5 rounded-full bg-action-bg text-action-fg text-sm font-semibold tactile-primary tactile-focus cursor-pointer"
              >
                {strings.naamJap.finishButton}
              </button>

              <button
                type="button"
                onPointerDown={keepFocusOnPress}
                onClick={handleRequestClear}
                disabled={sessionCount <= 0}
                className={`min-h-[44px] px-4 rounded-full border bg-surface text-xs font-semibold flex items-center justify-center gap-1.5 ${
                  sessionCount > 0
                    ? 'tactile-destructive tactile-focus cursor-pointer'
                    : 'border-border-subtle text-text-muted opacity-45 cursor-not-allowed'
                }`}
              >
                <RotateCcw size={14} />
                <span>{strings.naamJap.clearButton}</span>
              </button>
            </div>

            {/* Clear Confirmation */}
            <AnimatePresence>
              {confirmClear && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="rounded-[24px] border border-border-subtle bg-surface p-4 flex flex-col gap-2.5 shadow-card"
                >
                  <p className="text-xs font-semibold text-foreground">
                    {strings.naamJap.clearConfirmTitle(
                      formatNumber(sessionCount)
                    )}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onPointerDown={keepFocusOnPress}
                      onClick={handleConfirmClear}
                      className="flex-1 min-h-[44px] px-4 rounded-full text-xs font-semibold cursor-pointer tactile-destructive-confirm tactile-focus"
                    >
                      {strings.naamJap.clearConfirmYes}
                    </button>
                    <button
                      type="button"
                      onPointerDown={keepFocusOnPress}
                      onClick={() => setConfirmClear(false)}
                      className="flex-1 min-h-[44px] px-4 rounded-full border border-border-subtle bg-surface-recessed text-foreground text-xs font-semibold cursor-pointer tactile-secondary tactile-focus"
                    >
                      {strings.naamJap.clearConfirmCancel}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quiet Status / Warm Partial Progress Message after Finish or Clear */}
            {statusMessage && (
              <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card px-4 py-3 text-center">
                <p className="text-xs font-semibold text-foreground">
                  {statusMessage.headline}
                </p>
                {statusMessage.progressLine && (
                  <p className="text-xs text-text-muted mt-0.5">
                    {statusMessage.progressLine}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 4. Today Stats Cards (2x2 Grid) */}
          <div
            role="region"
            aria-label={strings.naamJap.stats.gridAria}
            className="grid grid-cols-2 gap-3 pt-1"
          >
            {/* Card 1: Today's progress (opens dashboard's target sheet) */}
            <button
              type="button"
              onClick={onOpenTargetSheet}
              aria-label={strings.home.editTargetAria}
              className="aspect-square min-h-[44px] rounded-[24px] border border-border-subtle bg-surface shadow-card p-4 flex flex-col justify-between text-left hover:border-primary/40 tactile-row tactile-focus cursor-pointer"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted leading-tight">
                {strings.naamJap.stats.todayProgressTitle}
              </span>

              {progressCardDisplay ? (
                <div className="flex flex-col gap-2 w-full">
                  <div>
                    <div className="font-semibold text-2xl tracking-tight text-foreground leading-none truncate">
                      {progressCardDisplay.current}
                    </div>
                    <div className="text-[11px] text-text-muted mt-1 truncate">
                      / {progressCardDisplay.targetLabel}
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-progress-track overflow-hidden">
                    <div
                      className="h-full rounded-full bg-progress-fill transition-all duration-300 motion-reduce:transition-none"
                      style={{ width: `${progressCardDisplay.percent}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  <span className="font-semibold text-base tracking-tight text-foreground">
                    {strings.home.noTargetTitle}
                  </span>
                  <span className="text-xs font-semibold text-accent-text">
                    {strings.home.noTargetAction}
                  </span>
                </div>
              )}
            </button>

            {/* Card 2: Today's total (maalas and naam combined) */}
            <div className="aspect-square rounded-[24px] border border-border-subtle bg-surface shadow-card p-4 flex flex-col justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted leading-tight">
                {strings.naamJap.stats.todayTotalTitle}
              </span>

              <div>
                <div className="flex items-baseline gap-1 flex-wrap">
                  <span className="font-semibold text-2xl tracking-tight text-foreground leading-none">
                    {formatNumber(breakdown.totalMaalas)}
                  </span>
                  <span className="text-xs text-text-muted">
                    {todayTotalMaalasUnit}
                  </span>
                </div>
                <div className="text-xs font-medium text-text-muted mt-1.5 leading-snug">
                  {formatNumber(breakdown.totalChants)}{' '}
                  {strings.home.unitNames.naam}
                </div>
                {breakdown.totalNaam > breakdown.totalChants && (
                  <div className="text-[11px] font-medium text-accent-text mt-0.5 leading-snug tabular-nums">
                    {formatNumber(breakdown.totalNaam)}{' '}
                    {strings.home.unitNames.names}
                  </div>
                )}
              </div>
            </div>

            {/* Card 3 & 4: This session & To next mala (Type mode only; Tap shows compact 3-metric summary above) */}
            {mode === 'type' && (
              <>
                <div className="aspect-square rounded-[24px] border border-border-subtle bg-surface shadow-card p-4 flex flex-col justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted leading-tight">
                    {strings.naamJap.stats.thisSessionTitle}
                  </span>

                  <div>
                    <div className="font-semibold text-2xl tracking-tight text-foreground leading-none">
                      {formatNumber(sessionChantCount)}
                    </div>
                    <div className="text-xs text-text-muted mt-1.5">
                      {strings.home.unitNames.naam}
                    </div>
                    {sessionCount > sessionChantCount && (
                      <div className="text-[11px] text-accent-text mt-0.5 tabular-nums">
                        {formatNumber(sessionCount)}{' '}
                        {strings.home.unitNames.names}
                      </div>
                    )}
                  </div>
                </div>

                <div
                  aria-label={`${strings.naamJap.stats.toNextMalaTitle}: ${strings.naamJap.stats.toGoLabel(
                    formatNumber(toNextMala)
                  )}`}
                  className="aspect-square rounded-[24px] border border-border-subtle bg-surface shadow-card p-4 flex flex-col justify-between"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted leading-tight">
                    {strings.naamJap.stats.toNextMalaTitle}
                  </span>

                  <div>
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="font-semibold text-2xl tracking-tight text-foreground leading-none">
                        {formatNumber(toNextMala)}
                      </span>
                      <span className="text-xs text-text-muted">
                        {strings.naamJap.stats.toGoSuffix}
                      </span>
                    </div>
                    <div className="text-[11px] text-text-muted mt-1.5">
                      {strings.naamJap.malaProgress(
                        formatNumber(intoMala),
                        formatNumber(MALA_SIZE)
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Devotion Caption */}
          <p className="text-xs text-text-muted text-center leading-relaxed pt-1 pb-2">
            {mode === 'tap'
              ? strings.naamJap.caption
              : strings.naamJap.typing.caption}
          </p>
            </>
          ) : (
            <div className="flex flex-col gap-3 pt-0.5">
              {/* Sub-Switch: Stopwatch | Timer */}
              <div
                role="tablist"
                aria-label={strings.naamJap.timer.subModeAria}
                className="flex p-1 rounded-2xl bg-surface-muted gap-1"
              >
                {(['stopwatch', 'countdown'] as TimerMode[]).map((sub) => {
                  const isActive = timerSubMode === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        if (sub === timerSubMode) return;
                        setTimerSubMode(sub);
                        setConfirmTimerClear(false);
                        setTimerNotice(null);
                      }}
                      className={`flex-1 min-h-[44px] py-2 rounded-xl text-xs font-semibold relative cursor-pointer transition-[color,opacity] active:opacity-80 tactile-focus ${
                        isActive
                          ? 'text-primary'
                          : 'text-text-muted hover:text-foreground'
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId={`naam-jap-timer-submode-pill-${instanceId}`}
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 30,
                          }}
                          className="absolute inset-0 rounded-xl bg-surface shadow-sm"
                        />
                      )}
                      <span className="relative z-10">
                        {strings.naamJap.timer.subModes[sub]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {timerSubMode === 'stopwatch' ? (
                <div className="flex flex-col items-center gap-3">
                  {timerSession && timerSession.mode !== 'stopwatch' ? (
                    <div className="w-full rounded-[24px] border border-border-subtle bg-surface shadow-card p-6 text-center flex flex-col items-center gap-3">
                      <p className="text-sm font-medium text-foreground">
                        {strings.naamJap.timer.otherSessionActive(
                          strings.naamJap.timer.subModes[timerSession.mode]
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => setTimerSubMode(timerSession.mode)}
                        className="min-h-[44px] px-5 rounded-full bg-action-bg text-action-fg text-xs font-semibold tactile-primary tactile-focus cursor-pointer"
                      >
                        {strings.naamJap.timer.switchToActiveSession(
                          strings.naamJap.timer.subModes[timerSession.mode]
                        )}
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Calm Circular Stopwatch Display + Quiet Base Track Ring */}
                      <div className="w-[228px] h-[228px] relative flex items-center justify-center">
                        <TimerProgressRing progress={0} />
                        <div className="w-52 h-52 rounded-full border-2 border-primary/20 bg-surface shadow-card flex flex-col items-center justify-center px-5 text-center relative z-10">
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-3 rounded-full border border-border-subtle"
                          />
                          <span
                            className={`relative z-10 text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                              timerSession?.pausedAt === null && timerSession
                                ? 'text-accent-text'
                                : 'text-text-muted'
                            }`}
                          >
                            {stopwatchStateLabel}
                          </span>
                          <div
                            aria-live="off"
                            className="relative z-10 text-[32px] leading-none font-semibold tracking-tight text-foreground tabular-nums"
                          >
                            {stopwatchClockText}
                          </div>
                        </div>
                      </div>

                      {/* Stopwatch Controls */}
                      {!timerSession ? (
                        <div className="w-full flex items-center">
                          <button
                            type="button"
                            onClick={handleStartStopwatch}
                            className="w-full min-h-[48px] px-6 rounded-full bg-action-bg text-action-fg text-sm font-semibold tactile-primary tactile-focus flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Play size={16} />
                            <span>{strings.naamJap.timer.startButton}</span>
                          </button>
                        </div>
                      ) : (
                        <div className="w-full flex flex-col gap-2.5">
                          <div className="flex items-center gap-2.5">
                            {timerSession.pausedAt === null ? (
                              <button
                                key="stopwatch-pause"
                                type="button"
                                onClick={handlePauseTimer}
                                className="flex-1 min-h-[48px] px-5 rounded-full border border-border-subtle bg-surface text-foreground text-sm font-semibold shadow-card hover:border-primary/40 tactile-secondary tactile-focus flex items-center justify-center gap-2 cursor-pointer"
                              >
                                <Pause size={16} />
                                <span>{strings.naamJap.timer.pauseButton}</span>
                              </button>
                            ) : (
                              <button
                                key="stopwatch-resume"
                                type="button"
                                onClick={handleResumeTimer}
                                className="flex-1 min-h-[48px] px-5 rounded-full bg-action-bg text-action-fg text-sm font-semibold tactile-primary tactile-focus flex items-center justify-center gap-2 cursor-pointer"
                              >
                                <Play size={16} />
                                <span>{strings.naamJap.timer.resumeButton}</span>
                              </button>
                            )}

                            <button
                              key={
                                timerSession.pausedAt === null
                                  ? 'stopwatch-finish-primary'
                                  : 'stopwatch-finish-secondary'
                              }
                              type="button"
                              onClick={handleFinishTimer}
                              className={`flex-1 min-h-[48px] px-5 rounded-full text-sm font-semibold tactile-focus flex items-center justify-center cursor-pointer ${
                                timerSession.pausedAt === null
                                  ? 'bg-action-bg text-action-fg tactile-primary'
                                  : 'border border-border-subtle bg-surface text-foreground shadow-card hover:border-primary/40 tactile-secondary'
                              }`}
                            >
                              {strings.naamJap.timer.finishButton}
                            </button>
                          </div>

                          {!confirmTimerClear ? (
                            <div className="flex justify-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmTimerClear(true);
                                  setTimerNotice(null);
                                }}
                                className="min-h-[44px] px-5 rounded-full border bg-surface text-xs font-semibold tactile-destructive tactile-focus flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <RotateCcw size={14} />
                                <span>{strings.naamJap.timer.clearButton}</span>
                              </button>
                            </div>
                          ) : (
                            <motion.div
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="w-full rounded-[24px] border border-border-subtle bg-surface p-3.5 flex flex-col gap-2 shadow-card"
                            >
                              <p className="text-xs font-semibold text-foreground text-center">
                                {strings.naamJap.timer.clearConfirmTitle}
                              </p>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={handleConfirmClearTimer}
                                  className="flex-1 min-h-[44px] px-4 rounded-full text-xs font-semibold cursor-pointer tactile-destructive-confirm tactile-focus"
                                >
                                  {strings.naamJap.timer.clearConfirmYes}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmTimerClear(false)}
                                  className="flex-1 min-h-[44px] px-4 rounded-full border border-border-subtle bg-surface-recessed text-foreground text-xs font-semibold cursor-pointer tactile-secondary tactile-focus"
                                >
                                  {strings.naamJap.timer.clearConfirmCancel}
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </div>
                      )}

                      {/* Quiet Timer Status */}
                      {timerNotice && (
                        <div className="w-full rounded-[24px] border border-border-subtle bg-surface shadow-card px-4 py-3 text-center">
                          <p className="text-xs font-medium text-foreground">
                            {timerNotice}
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  {timerSession && timerSession.mode !== 'countdown' ? (
                    <div className="w-full rounded-[24px] border border-border-subtle bg-surface shadow-card p-6 text-center flex flex-col items-center gap-3">
                      <p className="text-sm font-medium text-foreground">
                        {strings.naamJap.timer.otherSessionActive(
                          strings.naamJap.timer.subModes[timerSession.mode]
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => setTimerSubMode(timerSession.mode)}
                        className="min-h-[44px] px-5 rounded-full bg-action-bg text-action-fg text-xs font-semibold tactile-primary tactile-focus cursor-pointer"
                      >
                        {strings.naamJap.timer.switchToActiveSession(
                          strings.naamJap.timer.subModes[timerSession.mode]
                        )}
                      </button>
                    </div>
                  ) : !timerSession ? (
                    <>
                      {/* Countdown Duration Picker Card */}
                      <div className="w-full rounded-[24px] border border-border-subtle bg-surface shadow-card p-4 flex flex-col gap-3.5">
                        {/* Preset Chips (User's Time Target first when set) */}
                        <div className="flex flex-wrap justify-center gap-2">
                          {countdownPresets.map(({ minutes, isTarget }) => {
                            const isSelected = parsedCountdownMinutes === minutes;
                            const label = isTarget
                              ? strings.naamJap.timer.presetTargetChipLabel(
                                  formatNumber(minutes)
                                )
                              : strings.naamJap.timer.presetChipLabel(
                                  formatNumber(minutes)
                                );
                            return (
                              <button
                                key={`${minutes}-${isTarget ? 't' : 'p'}`}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => {
                                  setCountdownInputStr(String(minutes));
                                  setTimerNotice(null);
                                }}
                                className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border tactile-secondary tactile-focus cursor-pointer ${
                                  isSelected
                                    ? 'bg-action-bg text-action-fg border-border-action shadow-sm'
                                    : 'bg-surface-recessed text-foreground border-border-subtle hover:border-primary/40'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Minus / Number Input / Plus (steps by 5 min) */}
                        <div className="flex items-center justify-center gap-4 pt-1">
                          <button
                            type="button"
                            onClick={() => handleAdjustCountdownMinutes(-5)}
                            aria-label={strings.naamJap.timer.decreaseMinutesAria}
                            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-muted text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer"
                          >
                            <Minus size={18} />
                          </button>

                          <div className="flex flex-col items-center">
                            <div className="flex items-baseline gap-1.5 border-b-2 border-primary pb-1 px-2">
                              <input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                max={720}
                                value={countdownInputStr}
                                onChange={(e) => {
                                  setCountdownInputStr(e.target.value);
                                  setTimerNotice(null);
                                }}
                                aria-label={strings.naamJap.timer.durationFieldLabel}
                                className="w-20 text-center bg-transparent text-3xl font-semibold tracking-tight text-foreground outline-none tabular-nums"
                              />
                              <span className="text-xs font-medium text-text-muted">
                                {strings.naamJap.timer.minutesUnit}
                              </span>
                            </div>
                            {parsedCountdownMinutes >= 60 && (
                              <span className="text-[11px] text-text-muted mt-1 tabular-nums">
                                {formatDurationHHMM(parsedCountdownMinutes)}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAdjustCountdownMinutes(5)}
                            aria-label={strings.naamJap.timer.increaseMinutesAria}
                            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-muted text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer"
                          >
                            <Plus size={18} />
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleStartCountdown}
                        disabled={parsedCountdownMinutes < 1}
                        className={`w-full min-h-[48px] px-6 rounded-full text-sm font-semibold tactile-primary tactile-focus flex items-center justify-center gap-2 ${
                          parsedCountdownMinutes >= 1
                            ? 'bg-action-bg text-action-fg cursor-pointer'
                            : 'bg-surface-muted text-text-muted cursor-not-allowed pointer-events-none'
                        }`}
                      >
                        <Play size={16} />
                        <span>{strings.naamJap.timer.startButton}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      {/* Calm Circular Countdown / Overrun Display + Progress Ring */}
                      <div className="w-[212px] h-[212px] relative flex items-center justify-center">
                        <TimerProgressRing
                          progress={countdownRingProgress}
                          session={timerSession}
                        />
                        <div
                          className={`w-48 h-48 rounded-full border-2 bg-surface shadow-card flex flex-col items-center justify-center px-4 text-center relative z-10 transition-colors motion-reduce:transition-none ${
                            isCountdownComplete
                              ? 'border-accent-text/45'
                              : 'border-primary/20'
                          }`}
                        >
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-3 rounded-full border border-border-subtle"
                          />
                          <span
                            className={`relative z-10 text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                              isCountdownComplete || timerSession.pausedAt === null
                                ? 'text-accent-text'
                                : 'text-text-muted'
                            }`}
                          >
                            {countdownStateLabel}
                          </span>
                          <div
                            aria-live="off"
                            className="relative z-10 text-[32px] leading-none font-semibold tracking-tight text-foreground tabular-nums"
                          >
                            {countdownClockText}
                          </div>
                        </div>
                      </div>

                      {/* Completion Choice Card (at 00:00 until user taps Keep going) */}
                      {isCountdownComplete && !countdownPromptDismissed && (
                        <div className="w-full rounded-[24px] border border-border-subtle bg-surface shadow-card p-3.5 flex flex-col gap-2.5 text-center">
                          <p className="text-sm font-semibold text-foreground">
                            {strings.naamJap.timer.countdownCompleteTitle}
                          </p>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={handleFinishTimer}
                              className="flex-1 min-h-[44px] px-4 rounded-full bg-action-bg text-action-fg text-xs font-semibold tactile-primary tactile-focus cursor-pointer"
                            >
                              {strings.naamJap.timer.finishButton}
                            </button>
                            <button
                              type="button"
                              onClick={() => setCountdownPromptDismissed(true)}
                              className="flex-1 min-h-[44px] px-4 rounded-full border border-border-subtle bg-surface-recessed text-foreground text-xs font-semibold tactile-secondary tactile-focus cursor-pointer"
                            >
                              {strings.naamJap.timer.keepGoingButton}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Standard Pause / Resume / Finish Controls */}
                      {(!isCountdownComplete || countdownPromptDismissed) && (
                        <div className="w-full flex items-center gap-2.5">
                          {timerSession.pausedAt === null ? (
                            <button
                              key="countdown-pause"
                              type="button"
                              onClick={handlePauseTimer}
                              className="flex-1 min-h-[48px] px-5 rounded-full border border-border-subtle bg-surface text-foreground text-sm font-semibold shadow-card hover:border-primary/40 tactile-secondary tactile-focus flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <Pause size={16} />
                              <span>{strings.naamJap.timer.pauseButton}</span>
                            </button>
                          ) : (
                            <button
                              key="countdown-resume"
                              type="button"
                              onClick={handleResumeTimer}
                              className="flex-1 min-h-[48px] px-5 rounded-full bg-action-bg text-action-fg text-sm font-semibold tactile-primary tactile-focus flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <Play size={16} />
                              <span>{strings.naamJap.timer.resumeButton}</span>
                            </button>
                          )}

                          <button
                            key={
                              timerSession.pausedAt === null
                                ? 'countdown-finish-primary'
                                : 'countdown-finish-secondary'
                            }
                            type="button"
                            onClick={handleFinishTimer}
                            className={`flex-1 min-h-[48px] px-5 rounded-full text-sm font-semibold tactile-focus flex items-center justify-center cursor-pointer ${
                              timerSession.pausedAt === null
                                ? 'bg-action-bg text-action-fg tactile-primary'
                                : 'border border-border-subtle bg-surface text-foreground shadow-card hover:border-primary/40 tactile-secondary'
                            }`}
                          >
                            {strings.naamJap.timer.finishButton}
                          </button>
                        </div>
                      )}

                      {/* Clear / Clear Confirmation */}
                      {!confirmTimerClear ? (
                        <div className="flex justify-center">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmTimerClear(true);
                              setTimerNotice(null);
                            }}
                            className="min-h-[44px] px-5 rounded-full border bg-surface text-xs font-semibold tactile-destructive tactile-focus flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <RotateCcw size={14} />
                            <span>{strings.naamJap.timer.clearButton}</span>
                          </button>
                        </div>
                      ) : (
                        <motion.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="w-full rounded-[24px] border border-border-subtle bg-surface p-3.5 flex flex-col gap-2 shadow-card"
                        >
                          <p className="text-xs font-semibold text-foreground text-center">
                            {strings.naamJap.timer.clearConfirmTitle}
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleConfirmClearTimer}
                              className="flex-1 min-h-[44px] px-4 rounded-full text-xs font-semibold cursor-pointer tactile-destructive-confirm tactile-focus"
                            >
                              {strings.naamJap.timer.clearConfirmYes}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmTimerClear(false)}
                              className="flex-1 min-h-[44px] px-4 rounded-full border border-border-subtle bg-surface-recessed text-foreground text-xs font-semibold cursor-pointer tactile-secondary tactile-focus"
                            >
                              {strings.naamJap.timer.clearConfirmCancel}
                            </button>
                          </div>
                        </motion.div>
                      )}

                      {timerNotice && (
                        <div className="w-full rounded-[24px] border border-border-subtle bg-surface shadow-card px-4 py-3 text-center">
                          <p className="text-xs font-medium text-foreground">
                            {timerNotice}
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Optional Screen Wake Lock Setting (default OFF) */}
              <div className="w-full flex flex-col gap-1">
                <button
                  type="button"
                  role="switch"
                  aria-checked={keepScreenOn}
                  disabled={!wakeLockSupported}
                  onClick={() =>
                    setKeepScreenOn((prev) => {
                      const next = !prev;
                      updateAppSettings({ keepScreenOn: next });
                      return next;
                    })
                  }
                  className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl border bg-surface flex items-center justify-between gap-3 text-left transition-colors tactile-focus ${
                    wakeLockSupported
                      ? keepScreenOn
                        ? 'border-primary/40 cursor-pointer tactile-row'
                        : 'border-border-subtle cursor-pointer hover:border-primary/35 tactile-row'
                      : 'border-border-subtle opacity-60 cursor-not-allowed'
                  }`}
                >
                  <span className="text-xs font-medium text-foreground">
                    {strings.naamJap.timer.wakeLockLabel}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`w-10 h-6 rounded-full p-0.5 flex items-center shrink-0 transition-colors ${
                      keepScreenOn && wakeLockSupported
                        ? 'bg-action-bg justify-end'
                        : 'bg-surface-muted justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-surface shadow-sm" />
                  </span>
                </button>
                {!wakeLockSupported && (
                  <p className="text-[11px] text-text-muted px-2">
                    {strings.naamJap.timer.wakeLockUnsupported}
                  </p>
                )}
              </div>

              <p className="text-xs text-text-muted text-center leading-relaxed pt-1 pb-2">
                {strings.naamJap.timer.caption}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Timer Session Completion Modal */}
      <AnimatePresence>
        {timerCompletionPayload && (
          <TimerCompletionModal
            session={timerCompletionPayload}
            naamPerChant={activeWeight}
            onClose={handleSkipTimerCompletion}
            onSave={handleSaveTimerCompletion}
          />
        )}
      </AnimatePresence>

      {/* Non-blocking Timer Save Undo Toast */}
      <AnimatePresence>
        {timerUndoToast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="absolute bottom-4 left-4 right-4 z-40 rounded-2xl bg-foreground text-background px-4 py-3 shadow-xl flex items-center justify-between gap-3"
          >
            <span className="text-xs font-semibold leading-snug">
              {timerUndoToast.headline}
            </span>
            <button
              type="button"
              onClick={handleUndoTimerCompletion}
              className="min-h-[44px] px-3 rounded-xl bg-background/15 text-background text-xs font-bold shrink-0 cursor-pointer tactile-utility tactile-focus"
            >
              {strings.naamJap.timer.completionModal.undoButton}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Mantra Bottom-Sheet Dialog (Portal) */}
      <CustomMantraDialog
        isOpen={isCustomDialogOpen}
        initialValue={customText}
        initialWeight={appSettings.customMantraWeight}
        isDarkTheme={isDarkTheme}
        onClose={() => setIsCustomDialogOpen(false)}
        onSave={handleSaveCustomMantra}
      />
    </div>
    </MotionConfig>
  );
}
