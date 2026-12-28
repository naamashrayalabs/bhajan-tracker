import React, { useMemo, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Edit3, Plus, X } from 'lucide-react';
import {
  BhaktiEntry,
  HeatmapLevel,
  PracticeKind,
  SadhanaTarget,
  TargetHistoryItem,
} from '../types';
import {
  formatNumber,
  getHeatmapLevel,
  getLocalDateString,
  getTargetForDate,
  naamEquivalent,
  progressToday,
  todayBreakdown,
} from '../sadhana';
import { formatDurationHHMM, getEntryOriginLabel } from './DurationWheelPicker';
import { WeekStartDay } from '../settings';
import { StringsDictionary, useLocalizedStrings } from '../strings';

interface MonthlyCalendarSheetProps {
  initialYear: number;
  initialMonth: number;
  weekStart?: WeekStartDay;
  variant?: PracticeKind;
  entries: BhaktiEntry[];
  currentTarget: SadhanaTarget | null;
  targetHistory: TargetHistoryItem[];
  onClose: () => void;
  onEditEntry: (entry: BhaktiEntry) => void;
  onLogForDate: (dateStr: string) => void;
  onSelectDate?: (dateStr: string) => void;
}

const CALENDAR_LEVEL_CLASS_MAP: Record<HeatmapLevel, string> = {
  0: 'bg-heatmap-0 border-heatmap-0-border text-text-muted',
  1: 'bg-heatmap-1 border-heatmap-1-border text-foreground',
  2: 'bg-heatmap-2 border-heatmap-2-border text-background',
  3: 'bg-heatmap-3 border-heatmap-3-border text-background',
};

const MANTRA_CALENDAR_LEVEL_CLASS_MAP: Record<HeatmapLevel, string> = {
  0: 'bg-mantra-heatmap-0 border-mantra-heatmap-0-border text-text-muted',
  1: 'bg-mantra-heatmap-1 border-mantra-heatmap-1-border text-foreground',
  2: 'bg-mantra-heatmap-2 border-mantra-heatmap-2-border text-background',
  3: 'bg-mantra-heatmap-3 border-mantra-heatmap-3-border text-background',
};

interface CalendarGridCell {
  key: string;
  dateStr: string;
  dayNumber: number;
  inMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  level: HeatmapLevel;
}

function toLocalDateStr(year: number, monthIndex: number, day: number): string {
  const yyyy = String(year);
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatMonthTitle(
  year: number,
  monthIndex: number,
  dateLocale: string
): string {
  return new Date(year, monthIndex, 1).toLocaleDateString(dateLocale, {
    month: 'long',
    year: 'numeric',
  });
}

function formatSelectedDateHeading(dateStr: string, dateLocale: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(dateLocale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatEntrySummaryLine(
  entry: BhaktiEntry,
  variant: PracticeKind,
  strings: StringsDictionary
): string {
  if (entry.method === 'maala') {
    const unit =
      entry.value === 1
        ? strings.home.unitNames.maalaSingular
        : strings.home.unitNames.maalaPlural;
    return `${formatNumber(entry.value)} ${unit}`;
  }
  if (entry.method === 'counter') {
    const countUnit =
      variant === 'mantra'
        ? strings.home.unitNames.mantra
        : strings.home.unitNames.naam;
    return `${formatNumber(entry.value)} ${countUnit}`;
  }
  return formatDurationHHMM(entry.value);
}

function formatDateTargetSummary(
  target: SadhanaTarget | null,
  completedNaam: number,
  completedMaalas: number,
  completedMinutes: number,
  rawPercent: number,
  variant: PracticeKind,
  strings: StringsDictionary
): string {
  if (!target) {
    return strings.yearHeatmap.noTargetSet;
  }
  if (target.unit === 'time') {
    return `${strings.yearHeatmap.targetLabel}: ${formatDurationHHMM(completedMinutes)} / ${formatDurationHHMM(target.value)} (${rawPercent}%)`;
  }
  if (target.unit === 'maala') {
    const unitWord =
      target.value === 1
        ? strings.home.unitNames.maalaSingular
        : strings.home.unitNames.maalaPlural;
    return `${strings.yearHeatmap.targetLabel}: ${formatNumber(completedMaalas)} / ${formatNumber(target.value)} ${unitWord} (${rawPercent}%)`;
  }
  const countUnit =
    variant === 'mantra'
      ? strings.home.unitNames.mantra
      : strings.home.unitNames.naam;
  return `${strings.yearHeatmap.targetLabel}: ${formatNumber(completedNaam)} / ${formatNumber(target.value)} ${countUnit} (${rawPercent}%)`;
}

export function MonthlyCalendarSheet({
  initialYear,
  initialMonth,
  weekStart = 'sunday',
  variant = 'naam',
  entries,
  currentTarget,
  targetHistory,
  onClose,
  onEditEntry,
  onLogForDate,
  onSelectDate,
}: MonthlyCalendarSheetProps) {
  const { locale, strings } = useLocalizedStrings();
  const dateLocale = locale === 'hi' ? 'hi-IN' : 'en-US';
  const activeLevelMap =
    variant === 'mantra'
      ? MANTRA_CALENDAR_LEVEL_CLASS_MAP
      : CALENDAR_LEVEL_CLASS_MAP;
  const countUnitWord =
    variant === 'mantra'
      ? strings.home.unitNames.mantra
      : strings.home.unitNames.naam;
  const methodLabels =
    variant === 'mantra'
      ? strings.logging.mantraMethods
      : strings.logging.methods;
  const today = useMemo(() => new Date(), []);
  const todayStr = getLocalDateString(today);
  const maxYear = today.getFullYear();
  const maxMonth = today.getMonth();

  const clampToMaxMonth = (y: number, m: number): { year: number; month: number } => {
    if (y > maxYear || (y === maxYear && m > maxMonth)) {
      return { year: maxYear, month: maxMonth };
    }
    return { year: y, month: m };
  };

  const initialClamped = clampToMaxMonth(initialYear, initialMonth);
  const [viewYear, setViewYear] = useState(initialClamped.year);
  const [viewMonth, setViewMonth] = useState(initialClamped.month);

  const defaultSelectedForMonth = (y: number, m: number) =>
    y === maxYear && m === maxMonth ? todayStr : toLocalDateStr(y, m, 1);

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    defaultSelectedForMonth(initialClamped.year, initialClamped.month)
  );

  useEffect(() => {
    const clamped = clampToMaxMonth(initialYear, initialMonth);
    setViewYear(clamped.year);
    setViewMonth(clamped.month);
    setSelectedDate(defaultSelectedForMonth(clamped.year, clamped.month));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialYear, initialMonth]);

  const firstEntryDate = useMemo(
    () =>
      entries.length > 0
        ? entries.reduce(
            (min, entry) => (entry.date < min ? entry.date : min),
            entries[0].date
          )
        : null,
    [entries]
  );

  const canGoNext =
    viewYear < maxYear || (viewYear === maxYear && viewMonth < maxMonth);

  const handlePrevMonth = () => {
    const nextYear = viewMonth === 0 ? viewYear - 1 : viewYear;
    const nextMonth = viewMonth === 0 ? 11 : viewMonth - 1;
    setViewYear(nextYear);
    setViewMonth(nextMonth);
    setSelectedDate(defaultSelectedForMonth(nextYear, nextMonth));
  };

  const handleNextMonth = () => {
    if (!canGoNext) return;
    const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
    const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
    const clamped = clampToMaxMonth(nextYear, nextMonth);
    setViewYear(clamped.year);
    setViewMonth(clamped.month);
    setSelectedDate(defaultSelectedForMonth(clamped.year, clamped.month));
  };

  const gridCells = useMemo<CalendarGridCell[]>(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const rawDow = firstDayOfMonth.getDay(); // 0 = Sun
    const startWeekday =
      weekStart === 'monday' ? (rawDow === 0 ? 6 : rawDow - 1) : rawDow;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthYear = viewMonth === 0 ? viewYear - 1 : viewYear;
    const prevMonthIdx = viewMonth === 0 ? 11 : viewMonth - 1;
    const daysInPrevMonth = new Date(prevMonthYear, prevMonthIdx + 1, 0).getDate();
    const nextMonthYear = viewMonth === 11 ? viewYear + 1 : viewYear;
    const nextMonthIdx = viewMonth === 11 ? 0 : viewMonth + 1;

    const totalGridSlots = Math.ceil((startWeekday + daysInMonth) / 7) * 7;
    const cells: CalendarGridCell[] = [];

    for (let slot = 0; slot < totalGridSlots; slot++) {
      if (slot < startWeekday) {
        const dayNum = daysInPrevMonth - (startWeekday - 1 - slot);
        const dateStr = toLocalDateStr(prevMonthYear, prevMonthIdx, dayNum);
        cells.push({
          key: `prev-${dateStr}`,
          dateStr,
          dayNumber: dayNum,
          inMonth: false,
          isToday: false,
          isFuture: dateStr > todayStr,
          level: 0,
        });
      } else if (slot < startWeekday + daysInMonth) {
        const dayNum = slot - startWeekday + 1;
        const dateStr = toLocalDateStr(viewYear, viewMonth, dayNum);
        const isFuture = dateStr > todayStr;
        let level: HeatmapLevel = 0;
        if (!isFuture) {
          const dayTarget = getTargetForDate(
            dateStr,
            currentTarget,
            targetHistory,
            firstEntryDate,
            todayStr
          );
          const dayProgress = progressToday(dayTarget, entries, dateStr);
          level = getHeatmapLevel(dayProgress, dayTarget);
        }
        cells.push({
          key: dateStr,
          dateStr,
          dayNumber: dayNum,
          inMonth: true,
          isToday: dateStr === todayStr,
          isFuture,
          level,
        });
      } else {
        const dayNum = slot - (startWeekday + daysInMonth) + 1;
        const dateStr = toLocalDateStr(nextMonthYear, nextMonthIdx, dayNum);
        cells.push({
          key: `next-${dateStr}`,
          dateStr,
          dayNumber: dayNum,
          inMonth: false,
          isToday: false,
          isFuture: dateStr > todayStr,
          level: 0,
        });
      }
    }

    return cells;
  }, [viewYear, viewMonth, weekStart, todayStr, currentTarget, targetHistory, firstEntryDate, entries]);

  const weekdayLabels = useMemo(
    () =>
      weekStart === 'monday'
        ? [...strings.monthlyCalendar.weekdays.slice(1), strings.monthlyCalendar.weekdays[0]]
        : strings.monthlyCalendar.weekdays,
    [weekStart, strings]
  );

  const selectedIsFuture = selectedDate > todayStr;
  const selectedDayTarget = useMemo(
    () =>
      selectedIsFuture
        ? null
        : getTargetForDate(
            selectedDate,
            currentTarget,
            targetHistory,
            firstEntryDate,
            todayStr
          ),
    [selectedIsFuture, selectedDate, currentTarget, targetHistory, firstEntryDate, todayStr]
  );

  const selectedDayProgress = useMemo(
    () =>
      selectedIsFuture
        ? null
        : progressToday(selectedDayTarget, entries, selectedDate),
    [selectedIsFuture, selectedDayTarget, entries, selectedDate]
  );

  const selectedBreakdown = useMemo(
    () => todayBreakdown(entries, selectedDate),
    [entries, selectedDate]
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="absolute inset-0 z-[45] bg-black/50 backdrop-blur-xs flex flex-col justify-end"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={strings.monthlyCalendar.title}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 260 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-surface rounded-t-[28px] border-t border-border-subtle p-4 @[340px]:p-5 pb-6 flex flex-col gap-3.5 max-h-[92%] overflow-y-auto shadow-card [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* Sheet Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label={strings.monthlyCalendar.prevMonthAria}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle bg-surface-recessed text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer shrink-0"
            >
              <ChevronLeft size={18} />
            </button>

            <h2 className="px-1.5 text-sm @[340px]:text-base font-semibold tracking-tight text-foreground truncate text-center">
              {formatMonthTitle(viewYear, viewMonth, dateLocale)}
            </h2>

            <button
              type="button"
              onClick={handleNextMonth}
              disabled={!canGoNext}
              aria-label={strings.monthlyCalendar.nextMonthAria}
              className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle bg-surface-recessed text-foreground flex items-center justify-center shrink-0 tactile-focus ${
                canGoNext
                  ? 'tactile-stepper cursor-pointer'
                  : 'opacity-40 cursor-not-allowed'
              }`}
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={strings.monthlyCalendar.closeAria}
            className="min-w-[44px] min-h-[44px] -mr-1 rounded-full flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer tactile-utility tactile-focus shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 @[340px]:gap-1.5 text-center select-none">
          {weekdayLabels.map((dayLabel) => (
            <span
              key={dayLabel}
              className="text-[10px] @[340px]:text-[11px] font-medium text-text-muted uppercase tracking-wider"
            >
              {dayLabel}
            </span>
          ))}
        </div>

        {/* 7-Column Date Grid */}
        <div className="grid grid-cols-7 gap-1 @[340px]:gap-1.5">
          {gridCells.map((cell) => {
            if (!cell.inMonth) {
              return (
                <div
                  key={cell.key}
                  aria-hidden="true"
                  className="w-full aspect-square max-h-[42px] rounded-xl flex items-center justify-center text-[11px] font-medium text-text-muted/40 bg-surface-recessed/40 select-none"
                >
                  {cell.dayNumber}
                </div>
              );
            }

            const isSelected = cell.dateStr === selectedDate;
            const ringClass = isSelected
              ? 'ring-2 ring-primary ring-offset-1 ring-offset-surface'
              : cell.isToday
                ? 'ring-1 ring-primary ring-offset-1 ring-offset-surface'
                : '';

            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => {
                  if (onSelectDate) {
                    if (!cell.isFuture) {
                      onSelectDate(cell.dateStr);
                    }
                    return;
                  }
                  setSelectedDate(cell.dateStr);
                }}
                aria-label={`${formatSelectedDateHeading(cell.dateStr, dateLocale)} — ${
                  cell.isFuture
                    ? strings.yearHeatmap.upcomingLabel
                    : strings.yearHeatmap.levels[cell.level]
                }`}
                aria-pressed={isSelected}
                className={`w-full aspect-square max-h-[42px] rounded-xl border flex items-center justify-center text-xs font-semibold tabular-nums transition-colors cursor-pointer tactile-focus ${
                  activeLevelMap[cell.level]
                } ${cell.isFuture ? 'opacity-60' : ''} ${ringClass}`}
              >
                {cell.dayNumber}
              </button>
            );
          })}
        </div>

        {/* Per-Date Detail & Entry List */}
        <div className="rounded-[20px] border border-border-subtle bg-surface-recessed p-3.5 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-foreground">
                {formatSelectedDateHeading(selectedDate, dateLocale)}
              </h3>
              <p className="text-xs text-text-muted mt-0.5">
                {selectedIsFuture
                  ? strings.monthlyCalendar.futureLabel
                  : selectedDayProgress
                    ? formatDateTargetSummary(
                        selectedDayTarget,
                        selectedDayProgress.completedNaam,
                        selectedDayProgress.completedMaalas,
                        selectedDayProgress.completedMinutes,
                        selectedDayProgress.rawPercent,
                        variant,
                        strings
                      )
                    : strings.yearHeatmap.noTargetSet}
              </p>
            </div>

            {!selectedIsFuture && (
              <button
                type="button"
                onClick={() => onLogForDate(selectedDate)}
                className="min-h-[44px] px-3.5 py-2 rounded-full bg-action-bg text-action-fg text-xs font-semibold flex items-center gap-1.5 tactile-primary tactile-focus cursor-pointer shrink-0"
              >
                <Plus size={14} />
                <span>{strings.monthlyCalendar.addEntryForDate}</span>
              </button>
            )}
          </div>

          {!selectedIsFuture && selectedBreakdown.groups.length === 0 ? (
            <p className="text-xs text-text-muted">
              {strings.monthlyCalendar.noEntriesLabel}
            </p>
          ) : (
            !selectedIsFuture && (
              <div className="flex flex-col gap-2.5">
                {selectedBreakdown.groups.map((group) => {
                  const groupHeading =
                    variant === 'naam' && group.method === 'counter'
                      ? (() => {
                          const labels = Array.from(
                            new Set(
                              group.entries.map(
                                (e) =>
                                  getEntryOriginLabel(
                                    e,
                                    variant,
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

                  return (
                    <div key={group.method} className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                        {groupHeading}
                      </span>
                      {group.entries.map((entry) => {
                        const originLabel = getEntryOriginLabel(
                          entry,
                          variant,
                          strings.logging.sourceLabels
                        );
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => onEditEntry(entry)}
                            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface border border-border-subtle flex items-center justify-between gap-2 text-left hover:border-accent-text/50 tactile-row tactile-focus cursor-pointer"
                          >
                            <span className="text-xs font-semibold text-foreground">
                              {formatEntrySummaryLine(entry, variant, strings)}
                            </span>
                            <span className="flex items-center gap-2 text-xs text-text-muted shrink-0">
                              {originLabel && (
                                <span className="px-2 py-0.5 rounded-full bg-surface-recessed border border-border-subtle text-[10px] font-semibold text-text-muted">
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
                  );
                })}

                <div className="pt-2 border-t border-divider flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                    {strings.monthlyCalendar.totalLabel}
                  </span>
                  <span className="text-xs font-semibold text-foreground text-right">
                    {formatNumber(selectedBreakdown.totalMaalas)}{' '}
                    {selectedBreakdown.totalMaalas === 1
                      ? strings.home.unitNames.maalaSingular
                      : strings.home.unitNames.maalaPlural}
                    {selectedBreakdown.totalChants !== selectedBreakdown.totalNaam
                      ? ` (${strings.logging.chantsLabel(
                          formatNumber(selectedBreakdown.totalChants),
                          selectedBreakdown.totalChants === 1
                        )})`
                      : ''}{' '}
                    · {formatNumber(selectedBreakdown.totalNaam)}{' '}
                    {countUnitWord}
                    {selectedBreakdown.totalMinutes > 0
                      ? ` · ${formatDurationHHMM(selectedBreakdown.totalMinutes)}`
                      : ''}
                  </span>
                </div>
              </div>
            )
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
