import React, { useState, useMemo, useId, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Flame,
  Check,
  Star,
} from 'lucide-react';
import {
  BhaktiEntry,
  InsightsCategory,
  PracticeKind,
  SadhanaTarget,
  TargetHistoryItem,
  TargetUnit,
} from '../types';
import {
  barData,
  daysShowedUp,
  formatNumber,
  getLocalDateString,
  InsightsRange,
  isAllCategoriesSelected,
  longestRun,
  NON_TIME_CATEGORIES,
  periodTotals,
  PeriodTotalValue,
  toggleInsightsCategory,
} from '../sadhana';
import { formatDurationHHMM } from './DurationWheelPicker';
import { NaamSadhanaMilestones } from './NaamSadhanaMilestones';
import { StringsDictionary, useLocalizedStrings } from '../strings';

interface InsightsScreenProps {
  entries: BhaktiEntry[];
  target: SadhanaTarget | null;
  targetHistory: TargetHistoryItem[];
  initialPractice?: PracticeKind;
  naamEnabled?: boolean;
  mantraEnabled?: boolean;
  mantraEntries?: BhaktiEntry[];
  mantraTarget?: SadhanaTarget | null;
  mantraTargetHistory?: TargetHistoryItem[];
  onBack: () => void;
}

function ShowingUpCornerWatermark() {
  return (
    <svg
      viewBox="0 0 160 190"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 w-full h-full"
      preserveAspectRatio="xMaxYMid slice"
    >
      {/* Top-right delicate foliage stem */}
      <path
        d="M162 24C144 32 130 46 122 64"
        stroke="var(--secondary)"
        strokeOpacity="0.32"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M138 40C132 34 124 33 120 38C124 44 132 45 138 40Z"
        stroke="var(--secondary)"
        strokeOpacity="0.28"
        strokeWidth="1"
      />
      <path
        d="M148 52C152 44 150 36 144 33C140 39 142 47 148 52Z"
        stroke="var(--secondary)"
        strokeOpacity="0.28"
        strokeWidth="1"
      />
      <path
        d="M128 54C122 50 115 51 112 56C117 61 124 60 128 54Z"
        stroke="var(--secondary)"
        strokeOpacity="0.26"
        strokeWidth="1"
      />

      {/* Bottom-right lotus line-art */}
      <path
        d="M136 186C136 168 144 154 154 146C160 156 158 172 136 186Z"
        stroke="var(--secondary)"
        strokeOpacity="0.28"
        strokeWidth="1.1"
      />
      <path
        d="M136 186C124 176 116 162 118 148C128 154 134 168 136 186Z"
        stroke="var(--secondary)"
        strokeOpacity="0.26"
        strokeWidth="1.1"
      />
      <path
        d="M136 186C116 184 102 176 98 164C110 162 124 170 136 186Z"
        stroke="var(--secondary)"
        strokeOpacity="0.22"
        strokeWidth="1.1"
      />
    </svg>
  );
}

function TrophyWreathIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle flanking laurel arcs */}
      <path d="M5.5 15C4 12.8 4 9.6 5.5 7.5" strokeOpacity="0.7" />
      <path d="M18.5 15C20 12.8 20 9.6 18.5 7.5" strokeOpacity="0.7" />
      {/* Trophy cup */}
      <path d="M8.5 6.5H15.5V10.5C15.5 12.4 13.9 14 12 14C10.1 14 8.5 12.4 8.5 10.5V6.5Z" fill="currentColor" fillOpacity="0.16" />
      <path d="M8.5 8H7C6.2 8 6 8.7 6.3 9.4C6.6 10.2 7.5 10.8 8.5 10.8" />
      <path d="M15.5 8H17C17.8 8 18 8.7 18 9.4C17.7 10.2 16.8 10.8 15.8 10.8" />
      <path d="M12 14V17M9.5 17.5H14.5" />
    </svg>
  );
}

const CHART_BAR_AREA_HEIGHT = 152;
const MIN_NONZERO_BAR_PX = 6;

function getWeekMonday(date: Date): Date {
  const dayOfWeek = date.getDay();
  const offset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
}

function formatPeriodTitle(
  range: InsightsRange,
  anchorDate: Date,
  dateLocale: string,
  rangeSeparator: string
): string {
  if (range === 'year') {
    return String(anchorDate.getFullYear());
  }
  if (range === 'month') {
    return anchorDate.toLocaleDateString(dateLocale, {
      month: 'long',
      year: 'numeric',
    });
  }

  const monday = getWeekMonday(anchorDate);
  const sunday = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + 6
  );
  const monDay = monday.getDate();
  const sunDay = sunday.getDate();
  const monMonth = monday.toLocaleDateString(dateLocale, { month: 'short' });
  const sunMonth = sunday.toLocaleDateString(dateLocale, { month: 'short' });

  if (monday.getFullYear() !== sunday.getFullYear()) {
    return `${monDay} ${monMonth} ${monday.getFullYear()} ${rangeSeparator} ${sunDay} ${sunMonth} ${sunday.getFullYear()}`;
  }
  if (monday.getMonth() === sunday.getMonth()) {
    return `${monDay} ${rangeSeparator} ${sunDay} ${monMonth}`;
  }
  return `${monDay} ${monMonth} ${rangeSeparator} ${sunDay} ${sunMonth}`;
}

function formatTotalValue(
  total: PeriodTotalValue,
  unit: TargetUnit,
  practice: PracticeKind,
  strings: StringsDictionary
): string {
  if (unit === 'time') {
    return formatDurationHHMM(total.value);
  }
  if (unit === 'maala') {
    const word =
      total.value === 1
        ? strings.home.unitNames.maalaSingular
        : strings.home.unitNames.maalaPlural;
    return `${formatNumber(total.value)} ${word}`;
  }
  const countUnit =
    practice === 'mantra'
      ? strings.home.unitNames.mantra
      : strings.home.unitNames.naam;
  return `${formatNumber(total.value)} ${countUnit}`;
}

function getFilterOptions(strings: StringsDictionary): ReadonlyArray<{
  id: InsightsCategory | 'all';
  label: string;
}> {
  return [
    { id: 'maala', label: strings.insights.filters.maala },
    { id: 'counter', label: strings.insights.filters.counter },
    { id: 'inapp', label: strings.insights.filters.inapp },
    { id: 'time', label: strings.insights.filters.time },
    { id: 'typing', label: strings.insights.filters.typing },
    { id: 'all', label: strings.insights.filters.all },
  ];
}

function getFilterSummary(
  selected: InsightsCategory[],
  filterOptions: ReadonlyArray<{ id: InsightsCategory | 'all'; label: string }>,
  strings: StringsDictionary
): string {
  if (isAllCategoriesSelected(selected)) {
    return strings.insights.filters.all;
  }
  if (selected.length === 0) {
    return strings.insights.filters.noneSelected;
  }
  if (selected.length <= 2) {
    return filterOptions
      .filter((opt) => opt.id !== 'all' && selected.includes(opt.id))
      .map((opt) => opt.label)
      .join(', ');
  }
  return strings.insights.filters.countSelected(selected.length);
}

function CategoryFilterDropdown({
  selected,
  onToggle,
  ariaLabel,
}: {
  selected: InsightsCategory[];
  onToggle: (selection: InsightsCategory | 'all') => void;
  ariaLabel: string;
}) {
  const { strings } = useLocalizedStrings();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const allSelected = isAllCategoriesSelected(selected);
  const filterOptions = useMemo(() => getFilterOptions(strings), [strings]);
  const summaryLabel = getFilterSummary(selected, filterOptions, strings);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="true"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`min-h-[44px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 tactile-row tactile-focus cursor-pointer ${
          isOpen
            ? 'bg-primary/10 border-primary text-primary'
            : 'bg-surface border-border-subtle text-foreground hover:border-primary/40'
        }`}
      >
        <span className="max-w-[130px] truncate">{summaryLabel}</span>
        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform duration-150 motion-reduce:transition-none ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            role="group"
            aria-label={ariaLabel}
            className="absolute right-0 top-full mt-1.5 z-40 w-48 rounded-2xl border border-border-subtle bg-surface shadow-card p-1.5 flex flex-col gap-0.5"
          >
            {filterOptions.map((opt) => {
              const isChecked =
                opt.id === 'all' ? allSelected : selected.includes(opt.id);

              return (
                <button
                  key={opt.id}
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => onToggle(opt.id)}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors active:opacity-80 tactile-focus cursor-pointer ${
                    isChecked
                      ? 'bg-primary/10 text-primary'
                      : 'text-foreground hover:bg-surface-muted/60'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      isChecked
                        ? 'bg-action-bg border-action-bg text-action-fg'
                        : 'border-border-subtle bg-surface-recessed text-transparent'
                    }`}
                  >
                    <Check size={11} strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function InsightsScreen({
  entries,
  target,
  targetHistory,
  initialPractice = 'naam',
  naamEnabled = true,
  mantraEnabled = false,
  mantraEntries = [],
  mantraTarget = null,
  mantraTargetHistory = [],
  onBack,
}: InsightsScreenProps) {
  const instanceId = useId();
  const { locale, strings } = useLocalizedStrings();
  const dateLocale = locale === 'hi' ? 'hi-IN' : 'en-US';
  const [insightsPractice, setInsightsPractice] = useState<PracticeKind>(() =>
    !naamEnabled && mantraEnabled
      ? 'mantra'
      : mantraEnabled && initialPractice === 'mantra'
        ? 'mantra'
        : 'naam'
  );
  const [range, setRange] = useState<InsightsRange>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [progressCategories, setProgressCategories] = useState<
    InsightsCategory[]
  >(() => (target?.unit === 'time' ? ['time'] : [...NON_TIME_CATEGORIES]));
  const [totalsCategories, setTotalsCategories] = useState<InsightsCategory[]>(
    () => (target?.unit === 'time' ? ['time'] : [...NON_TIME_CATEGORIES])
  );
  const monthScrollRef = useRef<HTMLDivElement>(null);

  const showPracticeSlider = naamEnabled && mantraEnabled;
  const effectivePractice: PracticeKind =
    !naamEnabled && mantraEnabled
      ? 'mantra'
      : mantraEnabled && naamEnabled
        ? insightsPractice
        : 'naam';
  const activeEntries =
    effectivePractice === 'mantra' ? mantraEntries : entries;
  const activeTarget = effectivePractice === 'mantra' ? mantraTarget : target;
  const activeTargetHistory =
    effectivePractice === 'mantra' ? mantraTargetHistory : targetHistory;
  const activeProgressCategories = useMemo(
    () =>
      effectivePractice === 'mantra'
        ? (['maala', 'counter'] as InsightsCategory[])
        : progressCategories,
    [effectivePractice, progressCategories]
  );
  const activeTotalsCategories = useMemo(
    () =>
      effectivePractice === 'mantra'
        ? (['maala', 'counter'] as InsightsCategory[])
        : totalsCategories,
    [effectivePractice, totalsCategories]
  );

  const showedUpCount = daysShowedUp(activeEntries).length;
  const naamDaysCount = daysShowedUp(entries).length;
  const mantraDaysCount = daysShowedUp(mantraEntries).length;
  const bestRun = longestRun(activeEntries);
  const totals = useMemo(
    () =>
      periodTotals(
        activeEntries,
        activeTarget,
        new Date(),
        activeTotalsCategories
      ),
    [activeEntries, activeTarget, activeTotalsCategories]
  );

  const today = new Date();
  const todayWeekKey = getLocalDateString(getWeekMonday(today));
  const anchorWeekKey = getLocalDateString(getWeekMonday(anchorDate));

  const canGoNext =
    range === 'week'
      ? anchorWeekKey < todayWeekKey
      : range === 'month'
        ? anchorDate.getFullYear() < today.getFullYear() ||
          (anchorDate.getFullYear() === today.getFullYear() &&
            anchorDate.getMonth() < today.getMonth())
        : anchorDate.getFullYear() < today.getFullYear();

  const handleStepPeriod = (direction: -1 | 1) => {
    if (direction === 1 && !canGoNext) return;

    setAnchorDate((prev) => {
      const now = new Date();
      if (range === 'week') {
        const next = new Date(
          prev.getFullYear(),
          prev.getMonth(),
          prev.getDate() + direction * 7
        );
        return getLocalDateString(getWeekMonday(next)) >=
          getLocalDateString(getWeekMonday(now))
          ? now
          : next;
      }
      if (range === 'month') {
        const next = new Date(prev.getFullYear(), prev.getMonth() + direction, 1);
        return next.getFullYear() === now.getFullYear() &&
          next.getMonth() === now.getMonth()
          ? now
          : next;
      }
      const next = new Date(prev.getFullYear() + direction, prev.getMonth(), 1);
      return next.getFullYear() === now.getFullYear() ? now : next;
    });
  };

  const handleSelectRange = (nextRange: InsightsRange) => {
    setRange(nextRange);
    setAnchorDate(new Date());
  };

  const chartData = useMemo(
    () =>
      barData(
        activeEntries,
        activeTarget,
        range,
        anchorDate,
        activeTargetHistory,
        new Date(),
        activeProgressCategories
      ),
    [
      activeEntries,
      activeTarget,
      range,
      anchorDate,
      activeTargetHistory,
      activeProgressCategories,
    ]
  );

  const periodTitle = formatPeriodTitle(
    range,
    anchorDate,
    dateLocale,
    strings.insights.periodRangeSeparator
  );
  const periodKey = `${range}-${periodTitle}`;
  const unitSubtitle =
    effectivePractice === 'mantra' && chartData.unit === 'naam'
      ? strings.insights.progressUnitSubtitles.mantra
      : strings.insights.progressUnitSubtitles[chartData.unit];

  // Scroll month bar chart gently to show today's area when viewing current month
  useEffect(() => {
    if (range !== 'month') return;
    const container = monthScrollRef.current;
    if (!container) return;

    const frame = requestAnimationFrame(() => {
      const isCurrentMonth =
        anchorDate.getFullYear() === today.getFullYear() &&
        anchorDate.getMonth() === today.getMonth();
      if (isCurrentMonth) {
        const dayIndex = today.getDate();
        const slotWidth = 30;
        const desired = Math.max(
          0,
          dayIndex * slotWidth - container.clientWidth + slotWidth * 2
        );
        container.scrollLeft = desired;
      } else {
        container.scrollLeft = 0;
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [range, anchorDate]);

  return (
    <div className="@container absolute inset-0 z-50 bg-background text-foreground flex flex-col h-full">
      {/* Top Bar */}
      <div className="px-4 @[340px]:px-6 pt-4 pb-3 flex items-center justify-between border-b border-divider shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label={strings.insights.backAria}
          className="min-w-[44px] min-h-[44px] -ml-2 rounded-xl text-text-muted hover:text-foreground flex items-center justify-center tactile-utility tactile-focus cursor-pointer"
        >
          <ChevronLeft size={22} />
        </button>

        <h1 className="text-xl font-semibold text-foreground tracking-tight leading-snug py-0.5">
          {strings.insights.title}
        </h1>

        <div className="w-11 h-11" />
      </div>

      {/* Scrollable Body (scrollbars hidden, clear of bottom nav) */}
      <div className="flex-1 overflow-y-auto px-4 @[340px]:px-6 pt-6 pb-20 space-y-10 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {/* Independent Naam / Mantra Practice Slider inside Insights (only when both enabled) */}
        {showPracticeSlider && (
          <div
            role="tablist"
            aria-label={strings.home.practiceSlider.ariaLabel}
            className="flex p-1 rounded-full bg-surface-muted border border-border-subtle gap-1"
          >
            {(['naam', 'mantra'] as PracticeKind[]).map((kind) => {
              const selected = effectivePractice === kind;
              return (
                <button
                  key={kind}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setInsightsPractice(kind)}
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
                      layoutId={`${instanceId}-insights-practice-pill`}
                      transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                      className={`absolute inset-0 rounded-full ${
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
        )}

        {!naamEnabled && !mantraEnabled ? (
          <div className="min-h-[60%] flex items-center justify-center text-center px-4">
            <p className="text-sm text-text-muted">
              {strings.home.allHiddenCard.description}
            </p>
          </div>
        ) : activeEntries.length === 0 ? (
          <div className="min-h-[60%] flex items-center justify-center text-center px-4">
            <p className="text-sm text-text-muted">
              {strings.insights.emptyMessage}
            </p>
          </div>
        ) : (
          <>
            {/* Section 1: Sadhana Consistency • Showing Up */}
            <section aria-labelledby="insights-showing-up-heading">
              <div className="mb-3">
                <h2
                  id="insights-showing-up-heading"
                  className="text-xs font-semibold uppercase tracking-wide text-text-muted"
                >
                  {strings.insights.showingUpHeading}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2.5 @[340px]:gap-3.5">
                {/* Card 1: Days Showed Up */}
                <div className="rounded-3xl border border-secondary/35 bg-surface shadow-card p-3 @[340px]:p-3.5 relative overflow-hidden flex flex-col gap-2.5 min-w-0">
                  <ShowingUpCornerWatermark />

                  {/* Header Badge Row */}
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-1 min-w-0">
                    <div className="w-8 h-8 @[360px]:w-9 @[360px]:h-9 rounded-full bg-secondary/20 ring-2 ring-secondary/45 ring-offset-2 ring-offset-surface flex items-center justify-center shrink-0">
                      <Flame
                        size={16}
                        className="text-accent-text"
                        fill="var(--secondary)"
                      />
                    </div>
                    <span className="px-1.5 @[360px]:px-2 py-0.5 rounded-full bg-brahma-pill-bg text-accent-text text-[8px] @[360px]:text-[9.5px] font-semibold whitespace-nowrap shrink-0">
                      {strings.insights.currentStreakTag}
                    </span>
                  </div>

                  {/* Data & Label */}
                  <div className="relative z-10 flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-baseline gap-1 flex-wrap">
                      <span className="font-extrabold text-2xl @[340px]:text-3xl tracking-tight text-foreground tabular-nums leading-none">
                        {formatNumber(showedUpCount)}
                      </span>
                      <span className="text-xs @[340px]:text-sm font-medium text-foreground/85">
                        {showedUpCount === 1
                          ? strings.insights.daySingular
                          : strings.insights.dayPlural}
                      </span>
                    </div>
                    <p className="text-[11px] @[340px]:text-[13px] font-bold text-foreground leading-tight mt-1">
                      {strings.insights.daysShowedUpLabel}
                    </p>
                    <p className="text-[10px] @[340px]:text-[11px] text-text-muted leading-snug">
                      {strings.insights.daysShowedUpSubtitle}
                    </p>
                  </div>

                  {/* Footer Accent: Status Pill + 7-Dot Sequence */}
                  <div className="relative z-10 mt-auto flex flex-col gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1 px-1.5 @[340px]:px-2 py-0.5 rounded-full bg-brahma-pill-bg text-foreground text-[8.5px] @[340px]:text-[10px] font-semibold self-start whitespace-nowrap">
                      <Check size={9} className="text-accent-text shrink-0" strokeWidth={2.75} />
                      <span>{strings.insights.activeStreakPill}</span>
                    </span>

                    <div
                      aria-hidden="true"
                      className="flex items-center justify-between gap-1 px-0.5"
                    >
                      {Array.from({ length: 7 }, (_, idx) => {
                        const isActiveDot = idx < Math.min(7, showedUpCount);
                        return (
                          <span
                            key={idx}
                            className={`w-1.5 h-1.5 @[340px]:w-2 @[340px]:h-2 rounded-full transition-colors ${
                              isActiveDot ? 'bg-secondary' : 'bg-progress-track'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Card 2: Longest Run */}
                <div className="rounded-3xl border border-secondary/35 bg-surface shadow-card p-3 @[340px]:p-3.5 relative overflow-hidden flex flex-col gap-2.5 min-w-0">
                  <ShowingUpCornerWatermark />

                  {/* Header Badge Row */}
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-1 min-w-0">
                    <div className="w-8 h-8 @[360px]:w-9 @[360px]:h-9 rounded-full bg-saffron/15 ring-2 ring-saffron/45 ring-offset-2 ring-offset-surface flex items-center justify-center shrink-0">
                      <TrophyWreathIcon className="text-saffron" />
                    </div>
                    <span className="px-1.5 @[360px]:px-2 py-0.5 rounded-full bg-saffron/15 text-foreground/85 text-[8px] @[360px]:text-[9.5px] font-semibold whitespace-nowrap shrink-0">
                      {strings.insights.allTimeBestTag}
                    </span>
                  </div>

                  {/* Data & Label */}
                  <div className="relative z-10 flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-baseline gap-1 flex-wrap">
                      <span className="font-extrabold text-2xl @[340px]:text-3xl tracking-tight text-foreground tabular-nums leading-none">
                        {formatNumber(bestRun)}
                      </span>
                      <span className="text-xs @[340px]:text-sm font-medium text-foreground/85">
                        {bestRun === 1
                          ? strings.insights.daySingular
                          : strings.insights.dayPlural}
                      </span>
                    </div>
                    <p className="text-[11px] @[340px]:text-[13px] font-bold text-foreground leading-tight mt-1">
                      {strings.insights.longestRunLabel}
                    </p>
                    <p className="text-[10px] @[340px]:text-[11px] text-text-muted leading-snug">
                      {strings.insights.longestRunSubtitle}
                    </p>
                  </div>

                  {/* Footer Accent: Milestone Met Pill + Sub-label */}
                  <div className="relative z-10 mt-auto flex flex-col gap-1.5 pt-0.5">
                    <span className="inline-flex items-center gap-1 px-1.5 @[340px]:px-2 py-0.5 rounded-full bg-saffron/15 text-foreground text-[8.5px] @[340px]:text-[10px] font-semibold self-start whitespace-nowrap">
                      <Star
                        size={9}
                        className="text-saffron shrink-0"
                        fill="currentColor"
                      />
                      <span>{strings.insights.milestoneMetPill}</span>
                    </span>
                    <span className="text-[9.5px] @[340px]:text-[11px] text-text-muted leading-snug">
                      {strings.insights.bestStreakRecordedLabel}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Progress Bars */}
            <section aria-labelledby="insights-progress-heading">
              <div className="flex items-center justify-between gap-2 @[340px]:gap-3 flex-wrap mb-3">
                <div className="flex items-baseline gap-2 min-w-0">
                  <h2
                    id="insights-progress-heading"
                    className="text-xs font-semibold uppercase tracking-wide text-text-muted"
                  >
                    {strings.insights.progressHeading}
                  </h2>
                  <span className="text-xs text-text-muted">
                    {unitSubtitle}
                  </span>
                </div>

                <CategoryFilterDropdown
                  selected={progressCategories}
                  onToggle={(sel) =>
                    setProgressCategories((prev) =>
                      toggleInsightsCategory(prev, sel)
                    )
                  }
                  ariaLabel={strings.insights.filters.progressGroupAria}
                />
              </div>

              <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card p-3.5 @[340px]:p-5 flex flex-col gap-4">
                {/* Segmented Control: Week | Month | Year */}
                <div className="flex p-1 rounded-2xl bg-surface-muted gap-1">
                  {(['week', 'month', 'year'] as InsightsRange[]).map((r) => {
                    const isActive = range === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleSelectRange(r)}
                        className={`flex-1 min-h-[44px] py-2 rounded-xl text-xs font-semibold relative cursor-pointer transition-[color,opacity] active:opacity-80 tactile-focus ${
                          isActive
                            ? 'text-primary'
                            : 'text-foreground/75 hover:text-foreground'
                        }`}
                      >
                        {isActive && (
                          <motion.div
                            layoutId={`insights-range-pill-${instanceId}`}
                            transition={{
                              type: 'spring',
                              stiffness: 380,
                              damping: 30,
                            }}
                            className="absolute inset-0 rounded-xl bg-surface shadow-sm"
                          />
                        )}
                        <span className="relative z-10">
                          {strings.insights.ranges[r]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Period Header with Step Chevrons */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleStepPeriod(-1)}
                    aria-label={strings.insights.prevPeriodAria}
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle bg-surface-recessed text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <span className="text-sm font-semibold text-foreground text-center">
                    {periodTitle}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleStepPeriod(1)}
                    disabled={!canGoNext}
                    aria-label={strings.insights.nextPeriodAria}
                    className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle flex items-center justify-center tactile-focus ${
                      canGoNext
                        ? 'bg-surface-recessed text-foreground tactile-stepper cursor-pointer'
                        : 'bg-surface-recessed/50 text-text-muted/40 cursor-not-allowed pointer-events-none'
                    }`}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                {/* Animated Bar Chart (~220px tall) */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={periodKey}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    ref={range === 'month' ? monthScrollRef : undefined}
                    className={`h-[220px] flex flex-col justify-end ${
                      range === 'month'
                        ? 'overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'
                        : range === 'year'
                          ? chartData.unit === 'time'
                            ? 'overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'
                            : 'overflow-x-auto @[350px]:overflow-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'
                          : 'overflow-hidden'
                    }`}
                  >
                    <div
                      className={
                        range === 'month'
                          ? 'flex items-end gap-1.5 min-w-max h-full'
                          : range === 'week'
                            ? 'grid grid-cols-7 gap-1 @[340px]:gap-2 items-end h-full w-full'
                            : chartData.unit === 'time'
                              ? 'grid grid-cols-12 gap-1.5 min-w-[390px] items-end h-full w-full'
                              : 'grid grid-cols-12 gap-1.5 @[350px]:gap-1 min-w-[300px] @[350px]:min-w-0 items-end h-full w-full'
                      }
                    >
                      {chartData.bars.map((bar, idx) => {
                        const barHeight =
                          bar.value > 0 && chartData.maxValue > 0
                            ? Math.max(
                                MIN_NONZERO_BAR_PX,
                                Math.round(
                                  (bar.value / chartData.maxValue) *
                                    CHART_BAR_AREA_HEIGHT
                                )
                              )
                            : 0;

                        const valueText =
                          bar.value > 0
                            ? chartData.unit === 'time'
                              ? formatDurationHHMM(bar.value)
                              : formatNumber(bar.value)
                            : strings.insights.zeroDash;

                        const axisLabel =
                          range === 'week'
                            ? (strings.yearHeatmap.weekdays[idx] ?? bar.label)
                            : range === 'year'
                              ? (strings.insights.shortMonths[
                                  bar.label as keyof typeof strings.insights.shortMonths
                                ] ?? bar.label)
                              : bar.label;

                        return (
                          <div
                            key={bar.key}
                            className={`flex flex-col items-center justify-end h-full ${
                              range === 'month'
                                ? chartData.unit === 'time'
                                  ? 'w-8 shrink-0'
                                  : 'w-6 shrink-0'
                                : 'min-w-0'
                            }`}
                          >
                            {/* Bar + Top Value Label */}
                            <div
                              style={{ height: `${CHART_BAR_AREA_HEIGHT + 24}px` }}
                              className="w-full flex flex-col items-center justify-end gap-1"
                            >
                              <span
                                className={`tabular-nums leading-none whitespace-nowrap ${
                                  range === 'year' ? 'text-[9px]' : 'text-[10px]'
                                } ${
                                  bar.value > 0
                                    ? 'font-medium text-foreground'
                                    : 'text-text-muted'
                                }`}
                              >
                                {valueText}
                              </span>

                              {barHeight > 0 ? (
                                <motion.div
                                  initial={{ scaleY: 0 }}
                                  animate={{ scaleY: 1 }}
                                  transition={{
                                    type: 'spring',
                                    stiffness: 220,
                                    damping: 26,
                                    delay: Math.min(idx * 0.015, 0.25),
                                  }}
                                  style={{
                                    height: `${barHeight}px`,
                                    transformOrigin: 'bottom',
                                  }}
                                  className={`rounded-t-sm ${
                                    effectivePractice === 'mantra'
                                      ? 'bg-mantra-heatmap-2'
                                      : 'bg-primary'
                                  } ${
                                    range === 'week'
                                      ? 'w-5'
                                      : range === 'month'
                                        ? 'w-3.5'
                                        : 'w-3'
                                  }`}
                                />
                              ) : (
                                <div className="h-[2px]" />
                              )}
                            </div>

                            {/* Muted Baseline + Axis Label */}
                            <div className="w-full border-t border-divider pt-1.5 text-center">
                              <span
                                className={`block leading-none text-text-muted font-medium ${
                                  range === 'year'
                                    ? 'text-[9px]'
                                    : 'text-[10px]'
                                }`}
                              >
                                {axisLabel}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </section>

            {/* Section 3: Totals */}
            <section aria-labelledby="insights-totals-heading">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h2
                  id="insights-totals-heading"
                  className="text-xs font-semibold uppercase tracking-wide text-text-muted"
                >
                  {strings.insights.totalsHeading}
                </h2>

                <CategoryFilterDropdown
                  selected={totalsCategories}
                  onToggle={(sel) =>
                    setTotalsCategories((prev) =>
                      toggleInsightsCategory(prev, sel)
                    )
                  }
                  ariaLabel={strings.insights.filters.totalsGroupAria}
                />
              </div>

              <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card px-5 divide-y divide-divider">
                {(
                  [
                    {
                      label: strings.insights.totalsRows.thisWeek,
                      val: totals.thisWeek,
                    },
                    {
                      label: strings.insights.totalsRows.thisMonth,
                      val: totals.thisMonth,
                    },
                    {
                      label: strings.insights.totalsRows.thisYear,
                      val: totals.thisYear,
                    },
                    {
                      label: strings.insights.totalsRows.allTime,
                      val: totals.allTime,
                    },
                  ] as const
                ).map((row) => (
                  <div
                    key={row.label}
                    className="py-4 flex items-center justify-between gap-4"
                  >
                    <span className="text-sm text-text-muted">
                      {row.label}
                    </span>
                    <span className="font-semibold text-base tracking-tight text-foreground tabular-nums">
                      {formatTotalValue(row.val, totals.unit, effectivePractice, strings)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 4: Naam Sadhana Milestones */}
            <NaamSadhanaMilestones
              naamDays={naamDaysCount}
              mantraDays={mantraDaysCount}
              activePractice={effectivePractice}
            />
          </>
        )}
      </div>
    </div>
  );
}
