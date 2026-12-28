import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Moon,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { MonthlyCalendarSheet } from './MonthlyCalendarSheet';
import { formatDuration, getLocalDateString } from '../sadhana';
import { WeekStartDay } from '../settings';
import { StringsDictionary, useLocalizedStrings } from '../strings';
import {
  BHAKTI_WAKEUP_UPDATED_EVENT,
  clearWakeUpSession,
  computeRestMinutes,
  computeWeeklyWakeReflection,
  deleteWakeUpEntry,
  detectEntryClockShift,
  formatTime12h,
  getLocalHHMM,
  getSuggestedBedTimeHHMM,
  getTypicalWakeTimeHHMM,
  getWakeUpChartData,
  hhmmToMinutes,
  isExtremeRestDuration,
  isValidHHMM,
  isWakeUpSessionStale,
  loadWakeUpEntries,
  loadWakeUpSession,
  loadWakeUpWindow,
  NIGHT_VIGIL_CUTOFF_MINUTES,
  resolveNightVigilDate,
  saveWakeUpEntries,
  saveWakeUpSession,
  saveWakeUpWindow,
  shiftDateAndTimeEarlier,
  shiftDateByDays,
  startRestSession,
  stepWakeUpChartAnchor,
  upsertWakeUpEntry,
  WakeUpChartPoint,
  WakeUpChartRange,
  WakeUpEntry,
  WakeUpRestSession,
  WakeUpWindow,
} from '../wakeUp';

interface WakeUpViewProps {
  weekStart: WeekStartDay;
  naamJapEnabled: boolean;
  onOpenNaamJap: () => void;
}

function formatShortDate(dateStr: string, dateLocale: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(dateLocale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatLocalizedWakeUpChartTitle(
  range: WakeUpChartRange,
  anchorDate: Date,
  weekStart: WeekStartDay,
  dateLocale: string
): string {
  if (range === 'week') {
    const dow = anchorDate.getDay();
    const offset = weekStart === 'monday' ? (dow === 0 ? -6 : 1 - dow) : -dow;
    const start = new Date(
      anchorDate.getFullYear(),
      anchorDate.getMonth(),
      anchorDate.getDate() + offset
    );
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    const sDay = start.getDate();
    const eDay = end.getDate();
    const sMonth = start.toLocaleDateString(dateLocale, { month: 'short' });
    const eMonth = end.toLocaleDateString(dateLocale, { month: 'short' });
    if (start.getFullYear() !== end.getFullYear()) {
      return `${sDay} ${sMonth} ${start.getFullYear()} – ${eDay} ${eMonth} ${end.getFullYear()}`;
    }
    return start.getMonth() === end.getMonth()
      ? `${sDay} – ${eDay} ${sMonth}`
      : `${sDay} ${sMonth} – ${eDay} ${eMonth}`;
  }
  if (range === 'month') {
    return anchorDate.toLocaleDateString(dateLocale, {
      month: 'long',
      year: 'numeric',
    });
  }
  const startMonth = new Date(anchorDate.getFullYear(), anchorDate.getMonth() - 2, 1);
  const startLabel = startMonth.toLocaleDateString(dateLocale, { month: 'short' });
  const endLabel = anchorDate.toLocaleDateString(dateLocale, { month: 'short' });
  return startMonth.getFullYear() === anchorDate.getFullYear()
    ? `${startLabel} – ${endLabel} ${anchorDate.getFullYear()}`
    : `${startLabel} ${startMonth.getFullYear()} – ${endLabel} ${anchorDate.getFullYear()}`;
}

function formatLocalizedLastNightSummary(
  entry: WakeUpEntry,
  copy: StringsDictionary['lifestyle']['wakeUp']
): string {
  const wakeLabel = formatTime12h(entry.wakeTime);
  const restMins = computeRestMinutes(entry.wakeTime, entry.bedTime);
  if (entry.isNightVigil) {
    return restMins !== null
      ? copy.lastNightNightVigilRest(wakeLabel, formatDuration(restMins))
      : copy.lastNightNightVigilNoRest(wakeLabel);
  }
  return restMins !== null
    ? copy.lastNightWokeRest(wakeLabel, formatDuration(restMins))
    : copy.lastNightWokeNoRest(wakeLabel);
}

function ThemeTimePicker({
  value,
  onChange,
  ariaLabel,
}: {
  value: string;
  onChange: (nextHHMM: string) => void;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [h24Raw, mRaw] = (isValidHHMM(value) ? value : '05:00')
    .split(':')
    .map(Number);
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
    <div className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-medium flex items-center justify-between gap-2 tactile-row tactile-focus cursor-pointer transition-colors motion-reduce:transition-none ${
          open
            ? 'border-primary bg-surface text-foreground'
            : 'border-border-subtle bg-surface-recessed text-foreground'
        }`}
      >
        <span className="tabular-nums">{formatTime12h(value)}</span>
        <ChevronDown
          size={16}
          className={`text-text-muted shrink-0 transition-transform motion-reduce:transition-none ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="group"
          aria-label={ariaLabel}
          className="mt-1.5 rounded-2xl border border-border-subtle bg-surface shadow-card p-2.5 flex flex-col gap-2"
        >
          <div className="grid grid-cols-3 gap-2">
            {/* Hour 1..12 */}
            <div className="flex flex-col gap-0.5 max-h-36 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((hr) => {
                const active = hr === h12;
                return (
                  <button
                    key={hr}
                    type="button"
                    onClick={() => commit(hr, mRaw, isPM)}
                    className={`min-h-[36px] rounded-xl text-xs font-semibold tabular-nums cursor-pointer tactile-focus transition-colors motion-reduce:transition-none ${
                      active
                        ? 'bg-action-bg text-action-fg'
                        : 'text-foreground hover:bg-surface-muted'
                    }`}
                  >
                    {hr}
                  </button>
                );
              })}
            </div>

            {/* Minute 00..59 */}
            <div className="flex flex-col gap-0.5 max-h-36 overflow-y-auto pr-0.5 [scrollbar-width:thin]">
              {Array.from({ length: 60 }, (_, min) => {
                const active = min === mRaw;
                return (
                  <button
                    key={min}
                    type="button"
                    onClick={() => commit(h12, min, isPM)}
                    className={`min-h-[36px] rounded-xl text-xs font-semibold tabular-nums cursor-pointer tactile-focus transition-colors motion-reduce:transition-none ${
                      active
                        ? 'bg-action-bg text-action-fg'
                        : 'text-foreground hover:bg-surface-muted'
                    }`}
                  >
                    {String(min).padStart(2, '0')}
                  </button>
                );
              })}
            </div>

            {/* AM / PM */}
            <div className="flex flex-col gap-1.5">
              {(['AM', 'PM'] as const).map((period) => {
                const active = period === 'PM' ? isPM : !isPM;
                return (
                  <button
                    key={period}
                    type="button"
                    onClick={() => commit(h12, mRaw, period === 'PM')}
                    className={`flex-1 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer tactile-focus transition-colors motion-reduce:transition-none ${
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
        </div>
      )}
    </div>
  );
}

export function WakeUpView({
  weekStart,
  naamJapEnabled,
  onOpenNaamJap,
}: WakeUpViewProps) {
  const headingId = useId();
  const chartInstanceId = useId();
  const { locale, strings } = useLocalizedStrings();
  const dateLocale = locale === 'hi' ? 'hi-IN' : 'en-US';
  const chartCardRef = useRef<HTMLDivElement>(null);
  const chartScrollRef = useRef<HTMLDivElement>(null);

  const [entries, setEntries] = useState<WakeUpEntry[]>(() => loadWakeUpEntries());
  const [session, setSession] = useState<WakeUpRestSession | null>(() =>
    loadWakeUpSession()
  );
  const [wakeWindow, setWakeWindow] = useState<WakeUpWindow>(() =>
    loadWakeUpWindow()
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const [showNaamJapBridge, setShowNaamJapBridge] = useState(false);
  const [undoToast, setUndoToast] = useState<{
    label: string;
    prevEntries: WakeUpEntry[];
    prevSession: WakeUpRestSession | null;
  } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Chart controls
  const [chartRange, setChartRange] = useState<WakeUpChartRange>('week');
  const [chartAnchorDate, setChartAnchorDate] = useState<Date>(() => new Date());
  const [selectedPointInfo, setSelectedPointInfo] = useState<{
    date: string;
    anchorX: number;
  } | null>(null);

  // Entry modal state (log wake-up, backdate, or edit existing)
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingOriginalDate, setEditingOriginalDate] = useState<string | null>(null);
  const [draftDate, setDraftDate] = useState<string>(() => getLocalDateString());
  const [draftWakeTime, setDraftWakeTime] = useState<string>(() => getLocalHHMM());
  const [draftBedTime, setDraftBedTime] = useState<string>('');
  const [draftNightVigil, setDraftNightVigil] = useState<boolean>(false);
  const [vigilDateNotice, setVigilDateNotice] = useState<string | null>(null);
  const [extremeConfirmPending, setExtremeConfirmPending] = useState<boolean>(false);
  const [datePickerOpen, setDatePickerOpen] = useState<boolean>(false);

  // Optional rest session start-time edit modal
  const [restEditOpen, setRestEditOpen] = useState(false);
  const [draftRestStartDate, setDraftRestStartDate] = useState<string>(() =>
    getLocalDateString()
  );
  const [draftRestStartTime, setDraftRestStartTime] = useState<string>(() =>
    getLocalHHMM()
  );

  // Preferred Wake Window edit modal
  const [windowModalOpen, setWindowModalOpen] = useState(false);
  const [draftWindowStart, setDraftWindowStart] = useState<string>(
    wakeWindow.startHHMM
  );
  const [draftWindowEnd, setDraftWindowEnd] = useState<string>(wakeWindow.endHHMM);

  const copy = strings.lifestyle.wakeUp;
  const todayStr = getLocalDateString();
  const yesterdayStr = shiftDateByDays(todayStr, -1);

  useEffect(() => {
    const sync = () => {
      setEntries(loadWakeUpEntries());
      setSession(loadWakeUpSession());
      setWakeWindow(loadWakeUpWindow());
      setNowMs(Date.now());
    };
    window.addEventListener(BHAKTI_WAKEUP_UPDATED_EVENT, sync);
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      window.removeEventListener(BHAKTI_WAKEUP_UPDATED_EVENT, sync);
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const showUndo = (
    label: string,
    prevEntries: WakeUpEntry[],
    prevSession: WakeUpRestSession | null
  ) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoToast({ label, prevEntries, prevSession });
    undoTimerRef.current = setTimeout(() => {
      setUndoToast(null);
    }, 6000);
  };

  const handleUndo = () => {
    if (!undoToast) return;
    saveWakeUpEntries(undoToast.prevEntries);
    if (undoToast.prevSession) {
      saveWakeUpSession(undoToast.prevSession);
    } else {
      clearWakeUpSession();
    }
    setEntries(undoToast.prevEntries);
    setSession(undoToast.prevSession);
    setShowNaamJapBridge(false);
    setUndoToast(null);
  };

  const staleSession = isWakeUpSessionStale(session, nowMs);
  const todayEntry = useMemo(
    () => entries.find((e) => e.date === todayStr) ?? null,
    [entries, todayStr]
  );
  const latestEntry = entries[0] ?? null;
  const latestHasClockShift = useMemo(
    () => detectEntryClockShift(latestEntry, entries),
    [latestEntry, entries]
  );
  const typicalWakeTime = useMemo(
    () => getTypicalWakeTimeHHMM(entries, todayStr),
    [entries, todayStr]
  );

  const reflection = useMemo(
    () => computeWeeklyWakeReflection(entries, weekStart, new Date()),
    [entries, weekStart]
  );

  const chartModel = useMemo(
    () =>
      getWakeUpChartData(
        entries,
        chartRange,
        weekStart,
        wakeWindow,
        chartAnchorDate,
        new Date()
      ),
    [entries, chartRange, weekStart, wakeWindow, chartAnchorDate]
  );

  // Auto-scroll horizontally to the most recent days in Month / 3 Months views
  useEffect(() => {
    setSelectedPointInfo(null);
    if (chartRange === 'week') return;
    const scroller = chartScrollRef.current;
    if (!scroller) return;
    const raf = requestAnimationFrame(() => {
      const todayIndex = chartModel.points.findIndex((p) => p.isToday);
      if (todayIndex >= 0) {
        const colStep = chartRange === 'month' ? 28 : 18;
        const targetRight = (todayIndex + 3) * colStep;
        scroller.scrollLeft = Math.max(0, targetRight - scroller.clientWidth);
      } else {
        scroller.scrollLeft = scroller.scrollWidth;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [chartRange, chartAnchorDate, chartModel.points.length]);

  const activeTooltipPoint: WakeUpChartPoint | null = useMemo(() => {
    if (!selectedPointInfo) return null;
    return (
      chartModel.points.find(
        (p) => p.date === selectedPointInfo.date && p.entry !== null
      ) ?? null
    );
  }, [selectedPointInfo, chartModel.points]);

  // Helper to commit a single-tap wake-up log
  const commitQuickWakeLog = (
    targetDate: string,
    wakeHHMM: string,
    options?: {
      bedTime?: string;
      clearSessionAfter?: boolean;
      referenceDate?: Date;
    }
  ) => {
    const refDate = options?.referenceDate ?? new Date();
    const prevEntries = entries;
    const prevSession = session;
    const nextEntries = upsertWakeUpEntry(
      {
        date: targetDate,
        wakeTime: wakeHHMM,
        ...(options?.bedTime ? { bedTime: options.bedTime } : {}),
        tzOffsetMinutes: refDate.getTimezoneOffset(),
      },
      refDate
    );

    if (options?.clearSessionAfter && session) {
      clearWakeUpSession();
      setSession(null);
    }

    setEntries(nextEntries);
    if (targetDate === todayStr) {
      setShowNaamJapBridge(true);
    }
    showUndo(
      copy.undoSavedLabel(formatShortDate(targetDate, dateLocale)),
      prevEntries,
      prevSession
    );
  };

  // Primary Single-Tap Action: "I'm awake"
  const handleImAwake = () => {
    const now = new Date();
    const wakeHHMM = getLocalHHMM(now);
    const today = getLocalDateString(now);

    if (session && !staleSession) {
      const restMins = computeRestMinutes(wakeHHMM, session.startTimeHHMM);
      if (isExtremeRestDuration(restMins)) {
        openWakeEntryModal({
          date: today,
          wakeTime: wakeHHMM,
          defaultBedTime: session.startTimeHHMM,
        });
        setExtremeConfirmPending(true);
        return;
      }

      commitQuickWakeLog(today, wakeHHMM, {
        bedTime: session.startTimeHHMM,
        clearSessionAfter: true,
        referenceDate: now,
      });
      return;
    }

    // Wake-first: logs immediately in one tap (clears any forgotten stale >18h rest timer cleanly)
    commitQuickWakeLog(today, wakeHHMM, {
      bedTime: todayEntry?.bedTime,
      clearSessionAfter: Boolean(session && staleSession),
      referenceDate: now,
    });
  };

  // Quick Adjustment Chips directly beneath "I'm awake"
  const handleQuickShiftEarlier = (minusMins: number) => {
    const now = new Date();
    const baseDate = todayEntry?.date ?? getLocalDateString(now);
    const baseTime = todayEntry?.wakeTime ?? getLocalHHMM(now);
    const shifted = shiftDateAndTimeEarlier(baseDate, baseTime, minusMins);

    const attachedBed =
      session && !staleSession
        ? session.startTimeHHMM
        : todayEntry?.bedTime;

    commitQuickWakeLog(shifted.date, shifted.timeHHMM, {
      bedTime: attachedBed,
      clearSessionAfter: Boolean(session && !staleSession),
      referenceDate: now,
    });
  };

  const handleSameAsUsual = () => {
    if (!typicalWakeTime) return;
    const now = new Date();
    const today = getLocalDateString(now);
    const attachedBed =
      session && !staleSession
        ? session.startTimeHHMM
        : todayEntry?.bedTime;

    commitQuickWakeLog(today, typicalWakeTime, {
      bedTime: attachedBed,
      clearSessionAfter: Boolean(session && !staleSession),
      referenceDate: now,
    });
  };

  const handleGoingToRest = () => {
    const next = startRestSession(new Date());
    setSession(next);
  };

  const openWakeEntryModal = (opts?: {
    existing?: WakeUpEntry;
    defaultBedTime?: string;
    date?: string;
    wakeTime?: string;
  }) => {
    const existing = opts?.existing;
    const baseDate = opts?.date ?? existing?.date ?? getLocalDateString();
    const baseWake = opts?.wakeTime ?? existing?.wakeTime ?? getLocalHHMM();
    setEditingOriginalDate(existing ? existing.date : null);
    setDraftDate(baseDate);
    setDraftWakeTime(baseWake);
    setDraftBedTime(existing?.bedTime ?? opts?.defaultBedTime ?? '');
    setDraftNightVigil(Boolean(existing?.isNightVigil));
    setVigilDateNotice(null);
    setExtremeConfirmPending(false);
    setEntryModalOpen(true);
  };

  const handleSaveEntryModal = (bypassExtremeCheck = false) => {
    if (!draftDate || draftDate > todayStr || !isValidHHMM(draftWakeTime)) return;
    const cleanBed = isValidHHMM(draftBedTime) ? draftBedTime : undefined;
    const restMins = computeRestMinutes(draftWakeTime, cleanBed);

    if (!bypassExtremeCheck && isExtremeRestDuration(restMins)) {
      setExtremeConfirmPending(true);
      return;
    }

    const now = new Date();
    const prevEntries = entries;
    const prevSession = session;

    let updatedList = entries;
    if (editingOriginalDate && editingOriginalDate !== draftDate) {
      updatedList = entries.filter((e) => e.date !== editingOriginalDate);
      saveWakeUpEntries(updatedList);
    }

    const nextEntries = upsertWakeUpEntry(
      {
        date: draftDate,
        wakeTime: draftWakeTime,
        ...(cleanBed ? { bedTime: cleanBed } : {}),
        ...(draftNightVigil ? { isNightVigil: true } : {}),
        tzOffsetMinutes: now.getTimezoneOffset(),
      },
      now
    );

    if (session && draftDate === todayStr) {
      clearWakeUpSession();
      setSession(null);
    }

    setEntries(nextEntries);
    setEntryModalOpen(false);
    setExtremeConfirmPending(false);
    if (draftDate === todayStr) {
      setShowNaamJapBridge(true);
    }
    showUndo(
      copy.undoSavedLabel(formatShortDate(draftDate, dateLocale)),
      prevEntries,
      prevSession
    );
  };

  const handleDeleteEntry = () => {
    if (!editingOriginalDate) return;
    const prevEntries = entries;
    const prevSession = session;
    const nextEntries = deleteWakeUpEntry(editingOriginalDate);
    setEntries(nextEntries);
    setEntryModalOpen(false);
    showUndo(
      copy.undoSavedLabel(formatShortDate(editingOriginalDate, dateLocale)),
      prevEntries,
      prevSession
    );
  };

  const handleShiftModalWakeEarlier = (mins: number) => {
    const shifted = shiftDateAndTimeEarlier(draftDate, draftWakeTime, mins);
    setDraftDate(shifted.date);
    setDraftWakeTime(shifted.timeHHMM);
    setVigilDateNotice(null);
    setExtremeConfirmPending(false);
  };

  const handleToggleNightVigil = () => {
    const nextVigil = !draftNightVigil;
    setDraftNightVigil(nextVigil);
    if (
      nextVigil &&
      !editingOriginalDate &&
      draftDate === todayStr &&
      hhmmToMinutes(draftWakeTime) < NIGHT_VIGIL_CUTOFF_MINUTES
    ) {
      const vigilNightDate = resolveNightVigilDate(draftDate, draftWakeTime);
      setDraftDate(vigilNightDate);
      setVigilDateNotice(
        copy.vigilNightAppliedNote(formatShortDate(vigilNightDate, dateLocale))
      );
    } else {
      setVigilDateNotice(null);
    }
  };

  const handleShiftRestStartEarlier = (mins: number) => {
    const shifted = shiftDateAndTimeEarlier(
      draftRestStartDate,
      draftRestStartTime,
      mins
    );
    setDraftRestStartDate(shifted.date);
    setDraftRestStartTime(shifted.timeHHMM);
  };

  const handleSaveRestStartEdit = () => {
    if (!isValidHHMM(draftRestStartTime) || draftRestStartDate > todayStr) return;
    const [y, mo, d] = draftRestStartDate.split('-').map(Number);
    const [h, mi] = draftRestStartTime.split(':').map(Number);
    const nextMs = new Date(
      y,
      (mo || 1) - 1,
      d || 1,
      h || 0,
      mi || 0
    ).getTime();
    const saved = saveWakeUpSession({
      startedAtMs: nextMs,
      startDate: draftRestStartDate,
      startTimeHHMM: draftRestStartTime,
    });
    setSession(saved);
    setRestEditOpen(false);
  };

  const handleSaveWindow = () => {
    if (
      !isValidHHMM(draftWindowStart) ||
      !isValidHHMM(draftWindowEnd) ||
      hhmmToMinutes(draftWindowEnd) <= hhmmToMinutes(draftWindowStart)
    ) {
      return;
    }
    const saved = saveWakeUpWindow({
      startHHMM: draftWindowStart,
      endHHMM: draftWindowEnd,
    });
    setWakeWindow(saved);
    setWindowModalOpen(false);
  };

  const handleSelectChartRange = (nextRange: WakeUpChartRange) => {
    setChartRange(nextRange);
    setChartAnchorDate(new Date());
    setSelectedPointInfo(null);
  };

  const handleStepChartPeriod = (direction: -1 | 1) => {
    setChartAnchorDate((prev) =>
      stepWakeUpChartAnchor(chartRange, prev, direction, weekStart, new Date())
    );
    setSelectedPointInfo(null);
  };

  const handleSelectChartPoint = (
    date: string,
    targetEl: SVGElement | HTMLElement
  ) => {
    if (selectedPointInfo?.date === date) {
      setSelectedPointInfo(null);
      return;
    }
    const cardEl = chartCardRef.current;
    if (!cardEl) {
      setSelectedPointInfo({ date, anchorX: 140 });
      return;
    }
    const cardRect = cardEl.getBoundingClientRect();
    const pointRect = targetEl.getBoundingClientRect();
    const anchorX = pointRect.left - cardRect.left + pointRect.width / 2;
    setSelectedPointInfo({ date, anchorX });
  };

  // Chart geometry constants
  const winStartMin = hhmmToMinutes(wakeWindow.startHHMM);
  const winEndMin = hhmmToMinutes(wakeWindow.endHHMM);
  const svgHeight = 148;
  const plotTop = 14;
  const plotBottom = 116;
  const vigilLaneY = 134;
  const axisSpan = Math.max(60, chartModel.axisMax - chartModel.axisMin);
  const toPlotY = (minute: number) =>
    plotTop +
    ((minute - chartModel.axisMin) / axisSpan) * (plotBottom - plotTop);

  const bandTopY = Math.max(plotTop, Math.min(plotBottom, toPlotY(winStartMin)));
  const bandBottomY = Math.max(
    bandTopY + 6,
    Math.min(plotBottom, toPlotY(winEndMin))
  );

  const isScrollableRange = chartRange !== 'week';
  const colStep =
    chartRange === 'week' ? 38 : chartRange === 'month' ? 28 : 18;
  const chartSvgWidth =
    chartRange === 'week'
      ? 266
      : Math.max(266, chartModel.points.length * colStep);

  const hasNightVigilInChart = chartModel.points.some((p) => p.isNightVigil);
  const cardWidth = chartCardRef.current?.clientWidth ?? 327;
  const tooltipWidth = 216;
  const clampedTooltipLeft = selectedPointInfo
    ? Math.max(
        12,
        Math.min(
          cardWidth - tooltipWidth - 12,
          selectedPointInfo.anchorX - tooltipWidth / 2
        )
      )
    : 12;

  const modalRestMins = computeRestMinutes(
    draftWakeTime,
    isValidHHMM(draftBedTime) ? draftBedTime : undefined
  );
  const suggestedBed = getSuggestedBedTimeHHMM(draftWakeTime);
  const isWindowValid =
    isValidHHMM(draftWindowStart) &&
    isValidHHMM(draftWindowEnd) &&
    hhmmToMinutes(draftWindowEnd) > hhmmToMinutes(draftWindowStart);

  return (
    <div className="flex flex-col gap-3.5 pb-4">
      {/* 1. Header + On-Device Privacy Note */}
      <div className="mx-4 @[340px]:mx-5 px-1 flex flex-col gap-1">
        <h2
          id={headingId}
          className="text-lg font-semibold text-foreground tracking-tight"
        >
          {copy.title}
        </h2>
        <p className="text-xs text-text-muted leading-relaxed">{copy.subtitle}</p>
        <p className="text-[11px] text-text-muted/85">{copy.privacyNote}</p>
      </div>

      {/* 2. Wake-First Single-Tap Card */}
      <div className="mx-4 @[340px]:mx-5 p-4 @[340px]:p-5 rounded-[24px] border border-border-subtle bg-surface shadow-card flex flex-col gap-3">
        {/* Status Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full bg-secondary/25 text-foreground flex items-center justify-center shrink-0">
              {session && !staleSession ? <Moon size={17} /> : <Sun size={17} />}
            </span>
            <div className="min-w-0">
              <span className="block text-[13px] @[340px]:text-sm font-semibold text-foreground leading-snug">
                {todayEntry
                  ? copy.statusLoggedToday(formatTime12h(todayEntry.wakeTime))
                  : session && !staleSession
                    ? copy.statusRestingSince(formatTime12h(session.startTimeHHMM))
                    : copy.statusAwake}
              </span>
              {todayEntry && session && !staleSession && (
                <span className="block text-[11px] text-text-muted leading-snug">
                  {copy.statusRestingSince(formatTime12h(session.startTimeHHMM))}
                </span>
              )}
            </div>
          </div>

          {session && !staleSession && (
            <button
              type="button"
              onClick={() => {
                setDraftRestStartDate(session.startDate);
                setDraftRestStartTime(session.startTimeHHMM);
                setRestEditOpen(true);
              }}
              className="min-h-[44px] px-2.5 rounded-xl text-xs font-medium text-accent-text tactile-utility tactile-focus cursor-pointer shrink-0"
            >
              {copy.adjustTimeButton}
            </button>
          )}
        </div>

        {/* Non-blocking note if an open rest timer is > 18h */}
        {staleSession && session && (
          <div className="p-3 rounded-2xl bg-surface-recessed border border-border-subtle flex items-center justify-between gap-2 flex-wrap">
            <p className="text-[11px] text-text-muted leading-snug flex-1 min-w-[180px]">
              {copy.staleSessionPrompt}
            </p>
            <button
              type="button"
              onClick={() => {
                clearWakeUpSession();
                setSession(null);
              }}
              className="min-h-[44px] px-3 rounded-xl bg-surface border border-border-subtle text-xs font-medium text-foreground tactile-stepper tactile-focus cursor-pointer shrink-0"
            >
              {copy.cancelRestButton}
            </button>
          </div>
        )}

        {/* Single Main Action Button: "I'm awake" */}
        <button
          type="button"
          onClick={handleImAwake}
          className="w-full min-h-[52px] py-3 px-6 rounded-full bg-action-bg text-action-fg text-sm font-semibold tactile-primary tactile-focus cursor-pointer flex items-center justify-center gap-2"
        >
          <span>{copy.primaryImAwake}</span>
        </button>

        {/* Quick Adjustments beneath "I'm awake" */}
        <div className="flex flex-col gap-2 pt-0.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            {copy.adjustTimeHeading}
          </span>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { mins: 15, label: copy.chips.m15 },
                { mins: 30, label: copy.chips.m30 },
                { mins: 60, label: copy.chips.m60 },
              ] as const
            ).map((chip) => (
              <button
                key={chip.mins}
                type="button"
                onClick={() => handleQuickShiftEarlier(chip.mins)}
                className="min-h-[44px] px-1.5 py-1 rounded-xl border border-border-subtle bg-surface-recessed text-[10.5px] @[350px]:text-[11px] leading-tight @[350px]:whitespace-nowrap font-semibold text-foreground tactile-stepper tactile-focus cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {typicalWakeTime && (
              <button
                type="button"
                onClick={handleSameAsUsual}
                className="flex-1 min-w-[140px] min-h-[44px] px-3 rounded-xl border border-border-subtle bg-surface-recessed text-xs font-semibold text-foreground tactile-stepper tactile-focus cursor-pointer"
              >
                {copy.sameAsUsualLabel(formatTime12h(typicalWakeTime))}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                openWakeEntryModal({
                  existing: todayEntry ?? undefined,
                  date: todayStr,
                  wakeTime: todayEntry?.wakeTime ?? getLocalHHMM(),
                })
              }
              className="flex-1 min-w-[112px] min-h-[44px] px-3 rounded-xl border border-border-subtle bg-surface-recessed text-xs font-semibold text-foreground tactile-secondary tactile-focus cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Clock size={14} className="text-accent-text shrink-0" />
              <span>{copy.customTimeButton}</span>
            </button>
          </div>
        </div>

        {/* Optional Secondary Actions (never required, never block "I'm awake") */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-divider">
          {!session ? (
            <button
              type="button"
              onClick={handleGoingToRest}
              className="min-h-[44px] px-2.5 -ml-1.5 rounded-xl text-xs font-medium text-text-muted hover:text-foreground inline-flex items-center gap-1.5 tactile-utility tactile-focus cursor-pointer"
            >
              <Moon size={13} />
              <span>{copy.goingToRestSecondary}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                clearWakeUpSession();
                setSession(null);
              }}
              className="min-h-[44px] px-2.5 -ml-1.5 rounded-xl text-xs font-medium text-text-muted hover:text-foreground inline-flex items-center gap-1.5 tactile-utility tactile-focus cursor-pointer"
            >
              <Moon size={13} />
              <span>{copy.cancelRestButton}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              openWakeEntryModal({
                existing:
                  entries.find((e) => e.date === yesterdayStr) ?? undefined,
                date: yesterdayStr,
                wakeTime:
                  entries.find((e) => e.date === yesterdayStr)?.wakeTime ??
                  typicalWakeTime ??
                  wakeWindow.startHHMM,
              })
            }
            className="min-h-[44px] px-2.5 -mr-1.5 rounded-xl text-xs font-medium text-accent-text inline-flex items-center gap-1 tactile-utility tactile-focus cursor-pointer"
          >
            <Calendar size={13} />
            <span>{copy.secondaryLogPast}</span>
          </button>
        </div>

        {/* Naam Jap Bridge (hidden cleanly if naamJapEnabled is off in Settings) */}
        {showNaamJapBridge && naamJapEnabled && (
          <div className="p-3 rounded-2xl bg-secondary/15 border border-secondary/35 flex flex-col @[340px]:flex-row @[340px]:items-center justify-between gap-2.5">
            <span className="text-xs font-medium text-foreground leading-snug">
              {copy.naamJapBridgePrompt}
            </span>
            <button
              type="button"
              onClick={onOpenNaamJap}
              className="w-full @[340px]:w-auto min-h-[44px] px-3.5 rounded-xl bg-action-bg text-action-fg text-xs font-semibold whitespace-nowrap tactile-primary tactile-focus cursor-pointer shrink-0 flex items-center justify-center gap-1"
            >
              <span>{copy.naamJapBridgeButton}</span>
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>

      {/* 3. Last Night Summary */}
      <div className="mx-4 @[340px]:mx-5 p-4 rounded-[20px] border border-border-subtle bg-surface shadow-card flex flex-col gap-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
          {copy.lastNightHeading}
        </span>
        <p className="text-sm font-medium text-foreground leading-snug">
          {latestEntry
            ? formatLocalizedLastNightSummary(latestEntry, copy)
            : copy.lastNightEmpty}
        </p>
        {latestHasClockShift && (
          <p className="text-[11px] text-text-muted mt-0.5 leading-snug">
            {copy.timezoneHint}
          </p>
        )}
      </div>

      {/* 4. "Wake-up times" Chart Card */}
      <div
        ref={chartCardRef}
        className="mx-4 @[340px]:mx-5 p-4 rounded-[24px] border border-border-subtle bg-surface shadow-card flex flex-col gap-3 relative"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              {copy.chartTitle}
            </h3>
            <p className="text-[11px] text-text-muted mt-0.5 tabular-nums">
              {copy.preferredWindowLabel(
                formatTime12h(wakeWindow.startHHMM),
                formatTime12h(wakeWindow.endHHMM)
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setDraftWindowStart(wakeWindow.startHHMM);
              setDraftWindowEnd(wakeWindow.endHHMM);
              setWindowModalOpen(true);
            }}
            className="min-h-[44px] px-3 rounded-xl border border-border-subtle bg-surface-recessed text-xs font-semibold text-foreground tactile-stepper tactile-focus cursor-pointer shrink-0"
          >
            {copy.editWindowButton}
          </button>
        </div>

        {/* Segmented Control: Week | Month | 3 Months (matching Insights) */}
        <div className="flex p-1 rounded-2xl bg-surface-muted gap-1">
          {(['week', 'month', '3months'] as WakeUpChartRange[]).map((r) => {
            const isActive = chartRange === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => handleSelectChartRange(r)}
                className={`flex-1 min-h-[44px] py-2 px-1 rounded-xl text-[11px] @[340px]:text-xs font-semibold whitespace-nowrap relative cursor-pointer transition-[color,opacity] active:opacity-80 tactile-focus ${
                  isActive
                    ? 'text-primary'
                    : 'text-foreground/75 hover:text-foreground'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId={`wakeup-range-pill-${chartInstanceId}`}
                    transition={{
                      type: 'spring',
                      stiffness: 380,
                      damping: 30,
                    }}
                    className="absolute inset-0 rounded-xl bg-surface shadow-sm"
                  />
                )}
                <span className="relative z-10">{copy.chartRanges[r]}</span>
              </button>
            );
          })}
        </div>

        {/* Period Header with Step Chevrons */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleStepChartPeriod(-1)}
            aria-label={copy.chartPrevPeriodAria}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle bg-surface-recessed text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>

          <span className="text-sm font-semibold text-foreground text-center">
            {formatLocalizedWakeUpChartTitle(
              chartRange,
              chartAnchorDate,
              weekStart,
              dateLocale
            )}
          </span>

          <button
            type="button"
            onClick={() => handleStepChartPeriod(1)}
            disabled={!chartModel.canGoNext}
            aria-label={copy.chartNextPeriodAria}
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle flex items-center justify-center tactile-focus ${
              chartModel.canGoNext
                ? 'bg-surface-recessed text-foreground tactile-stepper cursor-pointer'
                : 'bg-surface-recessed/50 text-text-muted/40 cursor-not-allowed pointer-events-none'
            }`}
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Dot Inspection Tooltip (matches heatmap tooltip pattern) */}
        {selectedPointInfo && activeTooltipPoint?.entry && (
          <div
            role="status"
            style={{
              left: `${clampedTooltipLeft}px`,
              width: `${tooltipWidth}px`,
            }}
            className="absolute top-[132px] z-20 rounded-xl bg-foreground text-background px-3 py-2 shadow-lg pointer-events-none"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold">
                {formatShortDate(activeTooltipPoint.date, dateLocale)}
              </span>
              {activeTooltipPoint.isNightVigil && (
                <span className="text-[10px] font-semibold opacity-85">
                  {copy.nightVigilBadge}
                </span>
              )}
            </div>
            <p className="text-[11px] opacity-95 mt-0.5 tabular-nums">
              {(() => {
                const e = activeTooltipPoint.entry!;
                const rest = computeRestMinutes(e.wakeTime, e.bedTime);
                const wakeStr = formatTime12h(e.wakeTime);
                return rest !== null
                  ? `${wakeStr} · ${formatDuration(rest)}`
                  : wakeStr;
              })()}
            </p>
            {activeTooltipPoint.tzShifted && (
              <p className="text-[10px] opacity-80 mt-0.5 leading-snug">
                {copy.timezoneHint}
              </p>
            )}
          </div>
        )}

        {/* Early / Empty State vs Chart */}
        {entries.length < 2 ? (
          <div className="rounded-2xl border border-border-subtle bg-surface-recessed px-4 py-6 text-center flex flex-col items-center gap-1.5">
            <span className="text-xs font-semibold text-foreground">
              {copy.chartNeedsMoreDaysTitle}
            </span>
            <p className="text-[11px] text-text-muted max-w-[230px] leading-relaxed">
              {copy.chartNeedsMoreDaysBody}
            </p>
          </div>
        ) : chartModel.loggedCountInRange === 0 ? (
          <div className="rounded-2xl border border-border-subtle bg-surface-recessed px-4 py-6 text-center">
            <p className="text-xs text-text-muted">{copy.chartNoEntriesInPeriod}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex items-start gap-1.5 select-none">
              {/* Pinned Left Y-Axis (Earlier times at top) */}
              <div
                className="relative w-10 shrink-0"
                style={{ height: `${svgHeight}px` }}
                aria-hidden="true"
              >
                {chartModel.yTicks.map((tick) => {
                  const y = toPlotY(tick.minute);
                  return (
                    <span
                      key={tick.minute}
                      style={{ top: `${y}px` }}
                      className="absolute right-0 -translate-y-1/2 text-[9px] font-medium text-text-muted tabular-nums whitespace-nowrap"
                    >
                      {tick.label}
                    </span>
                  );
                })}
              </div>

              {/* Scrollable Plot Area for Month & 3 Months (no pinch-zoom) */}
              <div
                ref={chartScrollRef}
                onClick={() => setSelectedPointInfo(null)}
                className={`flex-1 min-w-0 ${
                  isScrollableRange
                    ? 'overflow-x-auto pb-1 [scrollbar-width:thin]'
                    : 'overflow-hidden'
                }`}
              >
                <div
                  style={
                    isScrollableRange
                      ? { width: `${chartSvgWidth}px` }
                      : { width: '100%' }
                  }
                >
                  <div
                    className="relative w-full"
                    style={{ height: `${svgHeight}px` }}
                    role="img"
                    aria-label={copy.chartTitle}
                  >
                    <svg
                      viewBox={`0 0 ${chartSvgWidth} ${svgHeight}`}
                      preserveAspectRatio="none"
                      className="w-full h-full block pointer-events-none"
                      aria-hidden="true"
                    >
                      {/* Shaded Preferred Wake Window Band */}
                      <rect
                        x="0"
                        y={bandTopY}
                        width={chartSvgWidth}
                        height={bandBottomY - bandTopY}
                        fill="var(--secondary)"
                        fillOpacity="0.22"
                      />
                      <line
                        x1="0"
                        y1={bandTopY}
                        x2={chartSvgWidth}
                        y2={bandTopY}
                        stroke="var(--accent-text)"
                        strokeOpacity="0.28"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                        vectorEffect="non-scaling-stroke"
                      />
                      <line
                        x1="0"
                        y1={bandBottomY}
                        x2={chartSvgWidth}
                        y2={bandBottomY}
                        stroke="var(--accent-text)"
                        strokeOpacity="0.28"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                        vectorEffect="non-scaling-stroke"
                      />

                      {/* Horizontal Y-Tick Guide Lines */}
                      {chartModel.yTicks.map((tick) => {
                        const y = toPlotY(tick.minute);
                        return (
                          <line
                            key={tick.minute}
                            x1="0"
                            y1={y}
                            x2={chartSvgWidth}
                            y2={y}
                            stroke="var(--divider)"
                            strokeWidth="1"
                            vectorEffect="non-scaling-stroke"
                          />
                        );
                      })}

                      {/* Month boundary dividers for 3 Months view */}
                      {chartRange === '3months' &&
                        chartModel.points.map((pt, idx) =>
                          pt.isMonthStart && idx > 0 ? (
                            <line
                              key={`div-${pt.date}`}
                              x1={(idx / chartModel.points.length) * chartSvgWidth}
                              y1={plotTop}
                              x2={(idx / chartModel.points.length) * chartSvgWidth}
                              y2={plotBottom}
                              stroke="var(--divider)"
                              strokeWidth="1"
                              strokeDasharray="2 3"
                              vectorEffect="non-scaling-stroke"
                            />
                          ) : null
                        )}

                      {/* Night Vigil quiet lane baseline */}
                      {hasNightVigilInChart && (
                        <line
                          x1="0"
                          y1={vigilLaneY - 10}
                          x2={chartSvgWidth}
                          y2={vigilLaneY - 10}
                          stroke="var(--divider)"
                          strokeWidth="1"
                          strokeDasharray="2 2"
                          vectorEffect="non-scaling-stroke"
                        />
                      )}

                      {/* Connecting lines ONLY between consecutive non-vigil logged days */}
                      {chartModel.points.map((pt, idx) => {
                        if (
                          idx === 0 ||
                          !pt.isConsecutivePrev ||
                          pt.wakeMinutes === null
                        ) {
                          return null;
                        }
                        const prevPt = chartModel.points[idx - 1];
                        if (prevPt.wakeMinutes === null) return null;
                        const x1 =
                          ((idx - 0.5) / chartModel.points.length) *
                          chartSvgWidth;
                        const x2 =
                          ((idx + 0.5) / chartModel.points.length) *
                          chartSvgWidth;
                        return (
                          <line
                            key={`seg-${pt.date}`}
                            x1={x1}
                            y1={toPlotY(prevPt.wakeMinutes)}
                            x2={x2}
                            y2={toPlotY(pt.wakeMinutes)}
                            stroke="var(--primary)"
                            strokeOpacity="0.45"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            vectorEffect="non-scaling-stroke"
                          />
                        );
                      })}
                    </svg>

                    {/* Crisp Interactive Dots & Night Vigil Markers */}
                    {chartModel.points.map((pt, idx) => {
                      if (!pt.entry) return null;
                      const leftPct =
                        ((idx + 0.5) / chartModel.points.length) * 100;
                      const isSelected = selectedPointInfo?.date === pt.date;

                      if (pt.isNightVigil) {
                        return (
                          <button
                            key={`pt-${pt.date}`}
                            type="button"
                            style={{
                              left: `${leftPct}%`,
                              top: `${vigilLaneY}px`,
                            }}
                            aria-label={`${formatShortDate(pt.date, dateLocale)} · ${copy.nightVigilBadge} · ${formatTime12h(pt.entry.wakeTime)}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectChartPoint(pt.date, e.currentTarget);
                            }}
                            className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center cursor-pointer rounded-full tactile-focus"
                          >
                            {isSelected && (
                              <span
                                aria-hidden="true"
                                className="absolute w-5 h-5 rounded-full bg-secondary/40"
                              />
                            )}
                            <span
                              aria-hidden="true"
                              className="relative w-3 h-3 rotate-45 rounded-[2px] border-[1.5px] border-accent-text bg-brahma-pill-bg flex items-center justify-center"
                            >
                              <span className="w-1 h-1 rounded-full bg-accent-text" />
                            </span>
                          </button>
                        );
                      }

                      if (pt.wakeMinutes === null) return null;
                      const cy = toPlotY(pt.wakeMinutes);

                      return (
                        <button
                          key={`pt-${pt.date}`}
                          type="button"
                          style={{
                            left: `${leftPct}%`,
                            top: `${cy}px`,
                          }}
                          aria-label={`${formatShortDate(pt.date, dateLocale)} · ${formatTime12h(pt.entry.wakeTime)}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectChartPoint(pt.date, e.currentTarget);
                          }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-11 flex items-center justify-center cursor-pointer rounded-full tactile-focus"
                        >
                          {isSelected && (
                            <span
                              aria-hidden="true"
                              className="absolute w-5 h-5 rounded-full bg-secondary/40"
                            />
                          )}
                          <span
                            aria-hidden="true"
                            className={`relative rounded-full bg-primary border-2 border-surface transition-transform motion-reduce:transition-none ${
                              isSelected ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  {/* X-Axis Labels aligned below columns */}
                  <div
                    className="relative h-4 mt-0.5 select-none"
                    style={{ width: '100%' }}
                  >
                    {chartModel.points.map((pt, idx) => {
                      if (!pt.showAxisLabel) return null;
                      const leftPct = ((idx + 0.5) / chartModel.points.length) * 100;
                      const localizedAxisLabel =
                        chartRange === 'week'
                          ? (strings.insights.shortWeekdays[
                              pt.axisLabel as keyof typeof strings.insights.shortWeekdays
                            ] ?? pt.axisLabel)
                          : chartRange === '3months' && pt.isMonthStart
                            ? (strings.insights.shortMonths[
                                pt.axisLabel as keyof typeof strings.insights.shortMonths
                              ] ?? pt.axisLabel)
                            : pt.axisLabel;
                      return (
                        <span
                          key={`lbl-${pt.date}`}
                          style={{ left: `${leftPct}%` }}
                          className={`absolute top-0 -translate-x-1/2 text-[9.5px] whitespace-nowrap tabular-nums ${
                            pt.isToday
                              ? 'text-foreground font-semibold'
                              : pt.isMonthStart && chartRange === '3months'
                                ? 'text-foreground/85 font-semibold'
                                : 'text-text-muted font-medium'
                          }`}
                        >
                          {localizedAxisLabel}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Subtle Chart Legend / Hint Row */}
            <div className="flex items-center justify-between gap-2 flex-wrap text-[10.5px] text-text-muted pt-0.5">
              <span>{copy.chartTapDotHint}</span>
              {hasNightVigilInChart && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rotate-45 inline-block border border-accent-text bg-brahma-pill-bg"
                  />
                  <span>{copy.chartVigilLegend}</span>
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 5. One-Line Weekly Reflection */}
      {(reflection ||
        chartModel.points.some((d) => d.entry !== null)) && (
        <div className="mx-4 @[340px]:mx-5 px-4 py-3 rounded-2xl border border-border-subtle bg-surface-recessed">
          <p className="text-xs text-text-muted leading-snug">
            {reflection
              ? reflection.spreadMinutes === 0
                ? copy.reflectionSteadySame
                : copy.reflectionWithSpread(
                    formatDuration(reflection.spreadMinutes)
                  )
              : copy.reflectionSingleDay}
          </p>
        </div>
      )}

      {/* 6. Recent Nights List (Tappable for Edit/Delete) */}
      <div className="mx-4 @[340px]:mx-5 flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            {copy.recentHeading}
          </h3>
        </div>

        <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card divide-y divide-divider overflow-hidden">
          {entries.length === 0 ? (
            <p className="p-4 text-xs text-text-muted leading-relaxed">
              {copy.recentEmpty}
            </p>
          ) : (
            entries.slice(0, 7).map((entry) => {
              const restMins = computeRestMinutes(entry.wakeTime, entry.bedTime);
              const clockShift = detectEntryClockShift(entry, entries);
              return (
                <button
                  key={entry.date}
                  type="button"
                  onClick={() => openWakeEntryModal({ existing: entry })}
                  className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 text-left tactile-row tactile-focus cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-foreground">
                        {formatShortDate(entry.date, dateLocale)}
                      </span>
                      {entry.isNightVigil && (
                        <span className="px-2 py-0.5 rounded-full bg-brahma-pill-bg text-accent-text text-[10px] font-semibold inline-flex items-center gap-1">
                          <Sparkles size={10} />
                          <span>{copy.nightVigilBadge}</span>
                        </span>
                      )}
                    </div>
                    <span className="block text-[11px] text-text-muted mt-0.5 tabular-nums">
                      {restMins !== null
                        ? copy.restArrowSummary(
                            formatTime12h(entry.bedTime!),
                            formatTime12h(entry.wakeTime),
                            formatDuration(restMins)
                          )
                        : `${formatTime12h(entry.wakeTime)} · ${copy.wakeOnlyLabel}`}
                    </span>
                    {clockShift && (
                      <span className="block text-[10px] text-text-muted/85 mt-0.5">
                        {copy.timezoneHint}
                      </span>
                    )}
                  </div>
                  <ChevronRight size={15} className="text-text-muted shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Undo Toast (sticky above bottom bar so always immediately visible) */}
      <AnimatePresence>
        {undoToast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="sticky bottom-2 z-30 mx-4 @[340px]:mx-5 rounded-2xl bg-foreground text-background px-4 py-2.5 shadow-lg flex items-center justify-between gap-3"
          >
            <span className="text-xs font-semibold">{undoToast.label}</span>
            <button
              type="button"
              onClick={handleUndo}
              className="min-h-[44px] px-3 rounded-xl bg-background/15 text-background text-xs font-bold tactile-utility tactile-focus cursor-pointer shrink-0"
            >
              {copy.undoButton}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 1: Log / Edit Morning Entry */}
      <AnimatePresence>
        {entryModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setEntryModalOpen(false)}
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex flex-col justify-end"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={
                editingOriginalDate ? copy.sheet.editTitle : copy.sheet.logTitle
              }
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-surface rounded-t-[28px] border-t border-border-subtle flex flex-col max-h-[94%] overflow-hidden shadow-card"
            >
              {/* Sheet Header */}
              <div className="px-5 pt-4 pb-2 flex items-center justify-between gap-2 shrink-0">
                <h3 className="text-base font-semibold text-foreground">
                  {editingOriginalDate ? copy.sheet.editTitle : copy.sheet.logTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setEntryModalOpen(false)}
                  aria-label={copy.sheet.cancelButton}
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-text-muted hover:text-foreground tactile-utility tactile-focus cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scrollable Sheet Body */}
              <div className="px-5 py-2 flex-1 overflow-y-auto flex flex-col gap-3.5 [scrollbar-width:thin]">
                {/* Date Chips: Today | Yesterday + Full Calendar Date Button */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-text-muted">
                    {copy.sheet.dateLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDraftDate(todayStr);
                        setVigilDateNotice(null);
                        setExtremeConfirmPending(false);
                      }}
                      className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-semibold tactile-stepper tactile-focus cursor-pointer ${
                        draftDate === todayStr
                          ? 'border-primary bg-action-bg text-action-fg'
                          : 'border-border-subtle bg-surface-recessed text-foreground'
                      }`}
                    >
                      {copy.sheet.todayChip}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftDate(yesterdayStr);
                        setVigilDateNotice(null);
                        setExtremeConfirmPending(false);
                      }}
                      className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-semibold tactile-stepper tactile-focus cursor-pointer ${
                        draftDate === yesterdayStr
                          ? 'border-primary bg-action-bg text-action-fg'
                          : 'border-border-subtle bg-surface-recessed text-foreground'
                      }`}
                    >
                      {copy.sheet.yesterdayChip}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDatePickerOpen(true)}
                    aria-label={copy.sheet.dateLabel}
                    className={`w-full min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 tactile-row tactile-focus cursor-pointer ${
                      draftDate !== todayStr && draftDate !== yesterdayStr
                        ? 'border-primary bg-action-bg text-action-fg'
                        : 'border-border-subtle bg-surface-recessed text-foreground'
                    }`}
                  >
                    <span>{formatShortDate(draftDate, dateLocale)}</span>
                    <Calendar size={15} className="shrink-0" />
                  </button>
                </div>

                {/* Wake-up Time (Theme-Compatible Dropdown) + Quick Chips */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-text-muted">
                    {copy.sheet.wakeTimeLabel}
                  </label>
                  <ThemeTimePicker
                    value={draftWakeTime}
                    ariaLabel={copy.sheet.wakeTimeLabel}
                    onChange={(nextHHMM) => {
                      setDraftWakeTime(nextHHMM);
                      setExtremeConfirmPending(false);
                    }}
                  />
                  <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                    {(
                      [
                        { mins: 15, label: copy.chips.m15 },
                        { mins: 30, label: copy.chips.m30 },
                        { mins: 60, label: copy.chips.m60 },
                      ] as const
                    ).map((chip) => (
                      <button
                        key={chip.mins}
                        type="button"
                        onClick={() => handleShiftModalWakeEarlier(chip.mins)}
                        className="min-h-[44px] px-1.5 py-1 rounded-xl border border-border-subtle bg-surface-recessed text-[10.5px] @[350px]:text-[11px] leading-tight @[350px]:whitespace-nowrap font-semibold text-foreground tactile-stepper tactile-focus cursor-pointer"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                  {typicalWakeTime && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftWakeTime(typicalWakeTime);
                        setExtremeConfirmPending(false);
                      }}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-border-subtle bg-surface-recessed text-xs font-semibold text-foreground tactile-stepper tactile-focus cursor-pointer"
                    >
                      {copy.sameAsUsualLabel(formatTime12h(typicalWakeTime))}
                    </button>
                  )}
                </div>

                {/* Optional Bedtime + Suggest / Skip (Theme-Compatible) */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="text-xs font-medium text-text-muted">
                      {copy.sheet.bedTimeLabel}
                    </label>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!draftBedTime ? (
                        <button
                          type="button"
                          onClick={() => {
                            setDraftBedTime(suggestedBed);
                            setExtremeConfirmPending(false);
                          }}
                          className="min-h-[36px] px-2.5 rounded-lg bg-brahma-pill-bg text-accent-text text-[11px] font-semibold whitespace-nowrap tactile-utility tactile-focus cursor-pointer"
                        >
                          {copy.sheet.useSuggestedBedTime(formatTime12h(suggestedBed))}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setDraftBedTime('');
                            setExtremeConfirmPending(false);
                          }}
                          className="min-h-[36px] px-2.5 rounded-lg bg-surface-muted text-text-muted text-[11px] font-semibold whitespace-nowrap tactile-utility tactile-focus cursor-pointer"
                        >
                          {copy.sheet.clearBedTime}
                        </button>
                      )}
                    </div>
                  </div>

                  {draftBedTime ? (
                    <ThemeTimePicker
                      value={draftBedTime}
                      ariaLabel={copy.sheet.bedTimeLabel}
                      onChange={(nextHHMM) => {
                        setDraftBedTime(nextHHMM);
                        setExtremeConfirmPending(false);
                      }}
                    />
                  ) : (
                    <p className="text-[11px] text-text-muted">
                      {copy.sheet.bedTimeSkipHint}
                    </p>
                  )}
                </div>

                {/* Night Vigil Toggle */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={draftNightVigil}
                  onClick={handleToggleNightVigil}
                  className={`w-full min-h-[48px] shrink-0 px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left tactile-row tactile-focus cursor-pointer ${
                    draftNightVigil
                      ? 'border-secondary bg-secondary/15'
                      : 'border-border-subtle bg-surface-recessed'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-foreground">
                      {copy.nightVigilLabel}
                    </span>
                    <span className="block text-[11px] text-text-muted leading-snug">
                      {copy.nightVigilHint}
                    </span>
                    {vigilDateNotice && (
                      <span className="block text-[11px] text-accent-text font-medium mt-1">
                        {vigilDateNotice}
                      </span>
                    )}
                  </div>
                  <span
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors motion-reduce:transition-none shrink-0 ${
                      draftNightVigil ? 'bg-action-bg' : 'bg-surface-muted'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-surface transition-transform motion-reduce:transition-none ${
                        draftNightVigil ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>

                {/* Calm Extreme Duration Confirmation (< 1h or > 16h) */}
                {extremeConfirmPending && modalRestMins !== null && (
                  <div className="p-3 rounded-2xl bg-secondary/15 border border-secondary/45 flex flex-col gap-2">
                    <p className="text-xs font-semibold text-foreground">
                      {copy.sheet.extremeDurationTitle}
                    </p>
                    <p className="text-[11px] text-text-muted leading-snug">
                      {copy.sheet.extremeDurationBody(formatDuration(modalRestMins))}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSaveEntryModal(true)}
                      className="min-h-[44px] px-4 rounded-xl bg-action-bg text-action-fg text-xs font-semibold tactile-primary tactile-focus cursor-pointer"
                    >
                      {copy.sheet.extremeConfirmSave}
                    </button>
                  </div>
                )}
              </div>

              {/* Sticky Footer: Primary Save + Optional Delete */}
              <div className="px-5 pt-2.5 pb-5 border-t border-divider bg-surface flex flex-col gap-2 shrink-0">
                {!extremeConfirmPending && (
                  <button
                    type="button"
                    onClick={() => handleSaveEntryModal(false)}
                    className="w-full min-h-[48px] px-6 rounded-full bg-action-bg text-action-fg text-sm font-semibold tactile-primary tactile-focus cursor-pointer"
                  >
                    {copy.sheet.saveButton}
                  </button>
                )}

                {editingOriginalDate && (
                  <button
                    type="button"
                    onClick={handleDeleteEntry}
                    className="w-full min-h-[44px] px-4 rounded-full border border-border-subtle text-xs font-semibold text-text-muted hover:text-foreground flex items-center justify-center gap-1.5 tactile-utility tactile-focus cursor-pointer"
                  >
                    <Trash2 size={14} />
                    <span>{copy.sheet.deleteButton}</span>
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 2: Adjust Optional Open Rest Session Time */}
      <AnimatePresence>
        {restEditOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRestEditOpen(false)}
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex flex-col justify-end"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={copy.adjustTimeButton}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-surface rounded-t-[28px] border-t border-border-subtle p-5 pb-6 flex flex-col gap-3.5 max-h-[88%] overflow-y-auto shadow-card"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-accent-text" />
                  <h3 className="text-base font-semibold text-foreground">
                    {copy.adjustTimeButton}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setRestEditOpen(false)}
                  aria-label={copy.sheet.cancelButton}
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-text-muted hover:text-foreground tactile-utility tactile-focus cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <ThemeTimePicker
                value={draftRestStartTime}
                ariaLabel={copy.sheet.bedTimeLabel}
                onChange={setDraftRestStartTime}
              />

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { mins: 15, label: copy.chips.m15 },
                    { mins: 30, label: copy.chips.m30 },
                    { mins: 60, label: copy.chips.m60 },
                  ] as const
                ).map((chip) => (
                  <button
                    key={chip.mins}
                    type="button"
                    onClick={() => handleShiftRestStartEarlier(chip.mins)}
                    className="min-h-[44px] px-1.5 py-1 rounded-xl border border-border-subtle bg-surface-recessed text-[10.5px] @[350px]:text-[11px] leading-tight @[350px]:whitespace-nowrap font-semibold text-foreground tactile-stepper tactile-focus cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleSaveRestStartEdit}
                className="w-full min-h-[48px] px-6 rounded-full bg-action-bg text-action-fg text-sm font-semibold tactile-primary tactile-focus cursor-pointer"
              >
                {copy.sheet.saveButton}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 3: Preferred Wake Window */}
      <AnimatePresence>
        {windowModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setWindowModalOpen(false)}
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex flex-col justify-end"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={copy.sheet.windowTitle}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-surface rounded-t-[28px] border-t border-border-subtle p-5 pb-6 flex flex-col gap-3.5 max-h-[88%] overflow-y-auto shadow-card"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-foreground">
                  {copy.sheet.windowTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setWindowModalOpen(false)}
                  aria-label={copy.sheet.cancelButton}
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-text-muted hover:text-foreground tactile-utility tactile-focus cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <p className="text-xs text-text-muted">{copy.sheet.windowHint}</p>

              <div className="grid grid-cols-1 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-text-muted">
                    {copy.sheet.windowStartLabel}
                  </label>
                  <ThemeTimePicker
                    value={draftWindowStart}
                    ariaLabel={copy.sheet.windowStartLabel}
                    onChange={setDraftWindowStart}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-text-muted">
                    {copy.sheet.windowEndLabel}
                  </label>
                  <ThemeTimePicker
                    value={draftWindowEnd}
                    ariaLabel={copy.sheet.windowEndLabel}
                    onChange={setDraftWindowEnd}
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={!isWindowValid}
                onClick={handleSaveWindow}
                className={`w-full min-h-[48px] px-6 rounded-full text-sm font-semibold tactile-focus ${
                  isWindowValid
                    ? 'bg-action-bg text-action-fg tactile-primary cursor-pointer'
                    : 'bg-surface-muted text-text-muted cursor-not-allowed'
                }`}
              >
                {copy.sheet.windowSaveButton}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reused MonthlyCalendarSheet for Wake Up Date selection */}
      <AnimatePresence>
        {datePickerOpen &&
          (() => {
            const [y, m] = draftDate.split('-').map(Number);
            return (
              <div className="absolute inset-0 z-[60]">
                <MonthlyCalendarSheet
                  initialYear={y || new Date().getFullYear()}
                  initialMonth={(m || 1) - 1}
                  weekStart={weekStart}
                  entries={[]}
                  currentTarget={null}
                  targetHistory={[]}
                  onClose={() => setDatePickerOpen(false)}
                  onEditEntry={() => {}}
                  onLogForDate={() => {}}
                  onSelectDate={(selectedDateStr) => {
                    setDraftDate(selectedDateStr);
                    setVigilDateNotice(null);
                    setExtremeConfirmPending(false);
                    setDatePickerOpen(false);
                  }}
                />
              </div>
            );
          })()}
      </AnimatePresence>
    </div>
  );
}
