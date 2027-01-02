import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Lock,
  Sprout,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  BHAKTI_BRAHMACHARYA_UPDATED_EVENT,
  BrahmacharyaProgressRange,
  computeBrahmacharyaBestStreak,
  computeBrahmacharyaMilestoneProgress,
  computeBrahmacharyaMilestones,
  computeBrahmacharyaMonthlyCompletions,
  computeBrahmacharyaPeriodTotals,
  computeBrahmacharyaProgressBars,
  computeBrahmacharyaStreak,
  getBrahmacharyaStage,
  loadBrahmacharyaDates,
  toggleBrahmacharyaDate,
} from '../brahmacharya';
import { formatNumber, getLocalDateString } from '../sadhana';
import { WeekStartDay } from '../settings';
import { StringsDictionary, useLocalizedStrings } from '../strings';
import { WakeUpView } from './WakeUpView';

interface LifestyleScreenProps {
  headerSlot: React.ReactNode;
  brahmacharyaEnabled: boolean;
  sleepWakeEnabled: boolean;
  naamJapEnabled: boolean;
  weekStart: WeekStartDay;
  onOpenSettings: () => void;
  onOpenNaamJap: () => void;
}

const CELL_SIZE = 13;
const CELL_GAP = 3;
const COLUMN_STEP = CELL_SIZE + CELL_GAP;

interface HeatmapDay {
  date: string;
  inYear: boolean;
  isToday: boolean;
  isFuture: boolean;
  completed: boolean;
  status: 'spacer' | 'faint' | 'active';
}

function toLocalYMD(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function LotusMark({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 4.5C14.2 7.5 14.8 11 12 15.5C9.2 11 9.8 7.5 12 4.5Z" />
      <path d="M12 15.5C8.5 14 5.8 11.2 5.5 7.8C8.3 8.3 10.6 10.4 12 15.5Z" />
      <path d="M12 15.5C15.5 14 18.2 11.2 18.5 7.8C15.7 8.3 13.4 10.4 12 15.5Z" />
      <path d="M4.5 14.2C7.2 13.8 9.8 14.6 12 17C9.2 17.8 6.2 16.8 4.5 14.2Z" />
      <path d="M19.5 14.2C16.8 13.8 14.2 14.6 12 17C14.8 17.8 17.8 16.8 19.5 14.2Z" />
      <path d="M7.5 19.2H16.5" />
    </svg>
  );
}

function SanyamMilestoneIcon({
  days,
  className = '',
}: {
  days: number;
  className?: string;
}) {
  const shared = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true as const,
  };

  if (days === 1) {
    // Prarambh: rising seedling sprout
    return (
      <svg {...shared}>
        <path d="M12 20V10" />
        <path d="M12 13C8.5 13 6 10.8 6 7.5C9.2 7.5 11.8 9.7 12 13Z" />
        <path d="M12 11C15.5 11 18 8.8 18 5.5C14.8 5.5 12.2 7.7 12 11Z" />
        <path d="M8 20H16" />
      </svg>
    );
  }
  if (days === 7) {
    // Sankalpi: Anjali / folded hands
    return (
      <svg {...shared}>
        <path d="M12 4.5L9.2 13.5L12 15.5L14.8 13.5L12 4.5Z" />
        <path d="M9.2 13.5L6.5 17.5C5.8 18.5 6.4 19.5 7.6 19.5H12" />
        <path d="M14.8 13.5L17.5 17.5C18.2 18.5 17.6 19.5 16.4 19.5H12" />
      </svg>
    );
  }
  if (days === 15) {
    // Nishthavan: delicate leaf branch
    return (
      <svg {...shared}>
        <path d="M5 19C9 15 13 11 18 5" />
        <path d="M11 13C7.8 12.5 6 10.3 6.5 7.5C9.5 8 11 10 11 13Z" />
        <path d="M14.5 9.5C15 12.5 17.2 14.3 20 13.8C19.5 10.8 17.5 9.5 14.5 9.5Z" />
      </svg>
    );
  }
  if (days === 30) {
    // Sanyami: blooming lotus
    return <LotusMark size={18} className={className} />;
  }
  if (days === 60) {
    // Sadhak: haloed meditative emblem
    return (
      <svg {...shared}>
        <circle cx="12" cy="9.5" r="2.2" />
        <path d="M7.5 17.5C7.5 14.8 9.5 13 12 13C14.5 13 16.5 14.8 16.5 17.5" />
        <path d="M5.5 12A6.5 6.5 0 0 1 18.5 12" />
        <path d="M7 18.5H17" />
      </svg>
    );
  }
  if (days === 100) {
    // Dridh Sankalpi: radiant four-point stars
    return (
      <svg {...shared}>
        <path d="M10 4L11.4 8.6L16 10L11.4 11.4L10 16L8.6 11.4L4 10L8.6 8.6L10 4Z" />
        <path d="M17.5 13.5L18.3 16.2L21 17L18.3 17.8L17.5 20.5L16.7 17.8L14 17L16.7 16.2L17.5 13.5Z" />
      </svg>
    );
  }
  if (days === 200) {
    // Sthir Chitta: calm lotus over still ripple
    return (
      <svg {...shared}>
        <path d="M12 5C13.8 7.6 14.2 10.6 12 14C9.8 10.6 10.2 7.6 12 5Z" />
        <path d="M12 14C9 12.8 7 10.5 6.8 7.8C9.2 8.2 11 10 12 14Z" />
        <path d="M12 14C15 12.8 17 10.5 17.2 7.8C14.8 8.2 13 10 12 14Z" />
        <path d="M5.5 17.5H18.5" />
        <path d="M8.5 20H15.5" />
      </svg>
    );
  }
  if (days === 365) {
    // Niyam Nishth: five-petal blossom
    return (
      <svg {...shared}>
        <circle cx="12" cy="12" r="2" />
        <path d="M12 4.5C13.8 4.5 14.5 7.5 12 10C9.5 7.5 10.2 4.5 12 4.5Z" />
        <path d="M19 9.5C19.6 11.2 16.8 12.8 14 11.3C15.5 8.5 18.4 7.8 19 9.5Z" />
        <path d="M16.5 18C15 19.1 12.6 17 13 14C16 14.2 18 16.9 16.5 18Z" />
        <path d="M7.5 18C6 16.9 8 14.2 11 14C11.4 17 9 19.1 7.5 18Z" />
        <path d="M5 9.5C5.6 7.8 8.5 8.5 10 11.3C7.2 12.8 4.4 11.2 5 9.5Z" />
      </svg>
    );
  }
  if (days === 500) {
    // Atma Sanyami: folded hands with halo arc
    return (
      <svg {...shared}>
        <path d="M12 6.5L9.5 14L12 15.8L14.5 14L12 6.5Z" />
        <path d="M9.5 14L7 18H17L14.5 14" />
        <path d="M6.5 10A6 6 0 0 1 17.5 10" />
      </svg>
    );
  }
  // 1000 — Akhand Sadhak: radiant sun-lotus bloom
  return (
    <svg {...shared}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5V6.5M12 17.5V20.5M3.5 12H6.5M17.5 12H20.5M6 6L8.2 8.2M15.8 15.8L18 18M18 6L15.8 8.2M8.2 15.8L6 18" />
    </svg>
  );
}

function formatDisplayDate(dateStr: string, dateLocale: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(dateLocale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatBrahmacharyaPeriodTitle(
  range: BrahmacharyaProgressRange,
  anchorDate: Date,
  bars: ReadonlyArray<{ label: string }>,
  dateLocale: string,
  strings: StringsDictionary
): string {
  if (range === 'year') {
    if (bars.length >= 2) {
      return strings.lifestyle.brahmacharya.progressYearRangeLabel(
        Number(bars[0].label),
        Number(bars[bars.length - 1].label)
      );
    }
    return String(anchorDate.getFullYear());
  }
  if (range === 'month') {
    return String(anchorDate.getFullYear());
  }
  return anchorDate.toLocaleDateString(dateLocale, {
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Build a smooth cubic-bezier SVG path through points, clamping control point Y
 * coordinates so the curve never overshoots below `baselineY` or above `topY`.
 */
function buildSmoothLinePath(
  points: ReadonlyArray<{ x: number; y: number }>,
  topY: number,
  baselineY: number
): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  const clampY = (y: number) => Math.max(topY, Math.min(baselineY, y));
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clampY(p1.y + (p2.y - p0.y) / 6);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clampY(p2.y - (p3.y - p1.y) / 6);

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  return d;
}

const MONTH_SHORT_KEYS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function buildTwoShadeYearGrid(
  year: number,
  completedSet: Set<string>,
  todayDate: Date,
  shortMonths: StringsDictionary['insights']['shortMonths']
) {
  const todayStr = getLocalDateString(todayDate);
  const jan1 = new Date(year, 0, 1);
  const dec31 = new Date(year, 11, 31);
  const jan1Dow = jan1.getDay();
  const offsetToMon = jan1Dow === 0 ? -6 : 1 - jan1Dow;
  const gridStart = new Date(year, 0, 1 + offsetToMon);

  const dec31Dow = dec31.getDay();
  const offsetToSun = dec31Dow === 0 ? 0 : 7 - dec31Dow;
  const gridEnd = new Date(year, 11, 31 + offsetToSun);

  const weeks: HeatmapDay[][] = [];
  const monthHeaders: Array<{ monthIndex: number; label: string; weekIndex: number }> = [];
  const seenMonths = new Set<number>();
  let currentWeekIndex = 0;

  let cursor = new Date(gridStart);
  while (cursor <= gridEnd) {
    const weekCells: HeatmapDay[] = [];
    for (let i = 0; i < 7; i++) {
      const cellDate = new Date(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate() + i
      );
      const dateStr = getLocalDateString(cellDate);
      const inYear = cellDate.getFullYear() === year;

      if (!inYear) {
        weekCells.push({
          date: dateStr,
          inYear: false,
          isToday: false,
          isFuture: false,
          completed: false,
          status: 'spacer',
        });
      } else {
        const mIdx = cellDate.getMonth();
        if (cellDate.getDate() <= 7 && !seenMonths.has(mIdx)) {
          seenMonths.add(mIdx);
          const monthKey = MONTH_SHORT_KEYS[mIdx];
          monthHeaders.push({
            monthIndex: mIdx,
            label: monthKey ? shortMonths[monthKey] : cellDate.toLocaleDateString('en-US', { month: 'short' }),
            weekIndex: weeks.length,
          });
        }
        const isToday = dateStr === todayStr;
        const isFuture = dateStr > todayStr;
        if (isToday) currentWeekIndex = weeks.length;

        weekCells.push({
          date: dateStr,
          inYear: true,
          isToday,
          isFuture,
          completed: !isFuture && completedSet.has(dateStr),
          status: isFuture ? 'faint' : 'active',
        });
      }
    }
    weeks.push(weekCells);
    cursor = new Date(
      cursor.getFullYear(),
      cursor.getMonth(),
      cursor.getDate() + 7
    );
  }

  return {
    weeks,
    monthHeaders,
    currentWeekIndex:
      year === todayDate.getFullYear() ? currentWeekIndex : Math.max(0, weeks.length - 1),
  };
}

export function LifestyleScreen({
  headerSlot,
  brahmacharyaEnabled,
  sleepWakeEnabled,
  naamJapEnabled,
  weekStart,
  onOpenSettings,
  onOpenNaamJap,
}: LifestyleScreenProps) {
  const instanceId = useId();
  const { locale, strings } = useLocalizedStrings();
  const dateLocale = locale === 'hi' ? 'hi-IN' : 'en-US';
  const [completedDates, setCompletedDates] = useState<string[]>(() =>
    loadBrahmacharyaDates()
  );
  const today = useMemo(() => new Date(), []);
  const todayStr = getLocalDateString(today);
  const [selectedYear, setSelectedYear] = useState<number>(() => today.getFullYear());
  const [hoveredCell, setHoveredCell] = useState<{
    date: string;
    anchorX: number;
    pinned: boolean;
  } | null>(null);

  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [pinnedMonthIdx, setPinnedMonthIdx] = useState<number | null>(null);

  const [progressRange, setProgressRange] =
    useState<BrahmacharyaProgressRange>('week');
  const [progressAnchor, setProgressAnchor] = useState<Date>(() => new Date());

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());

  const cardRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => setCompletedDates(loadBrahmacharyaDates());
    window.addEventListener(BHAKTI_BRAHMACHARYA_UPDATED_EVENT, sync);
    return () => {
      window.removeEventListener(BHAKTI_BRAHMACHARYA_UPDATED_EVENT, sync);
    };
  }, []);

  const completedSet = useMemo(() => new Set(completedDates), [completedDates]);
  const isTodayLogged = completedSet.has(todayStr);
  const streak = useMemo(
    () => computeBrahmacharyaStreak(completedDates, today),
    [completedDates, today]
  );
  const bestStreak = useMemo(
    () => computeBrahmacharyaBestStreak(completedDates, today),
    [completedDates, today]
  );
  const periodTotals = useMemo(
    () => computeBrahmacharyaPeriodTotals(completedDates, weekStart, today),
    [completedDates, weekStart, today]
  );
  const monthlyCompletions = useMemo(
    () => computeBrahmacharyaMonthlyCompletions(completedDates, selectedYear, today),
    [completedDates, selectedYear, today]
  );
  const progressData = useMemo(
    () =>
      computeBrahmacharyaProgressBars(
        completedDates,
        progressRange,
        progressAnchor,
        weekStart,
        today
      ),
    [completedDates, progressRange, progressAnchor, weekStart, today]
  );
  const milestones = useMemo(
    () => computeBrahmacharyaMilestones(bestStreak),
    [bestStreak]
  );
  const stage = getBrahmacharyaStage(streak);
  const milestoneProgress = useMemo(
    () => computeBrahmacharyaMilestoneProgress(streak),
    [streak]
  );

  const canGoNextProgress = useMemo(() => {
    if (progressRange === 'year') {
      return false;
    }
    if (progressRange === 'month') {
      return progressAnchor.getFullYear() < today.getFullYear();
    }
    return (
      progressAnchor.getFullYear() < today.getFullYear() ||
      (progressAnchor.getFullYear() === today.getFullYear() &&
        progressAnchor.getMonth() < today.getMonth())
    );
  }, [progressRange, progressAnchor, today]);

  const handleStepProgress = (dir: -1 | 1) => {
    if (progressRange === 'year') return;
    if (dir === 1 && !canGoNextProgress) return;
    setProgressAnchor((prev) => {
      if (progressRange === 'month') {
        return new Date(prev.getFullYear() + dir, prev.getMonth(), 1);
      }
      return new Date(prev.getFullYear(), prev.getMonth() + dir, 1);
    });
  };

  const activeMonthIdx = pinnedMonthIdx ?? hoveredMonthIdx;
  const activeMonthData =
    activeMonthIdx !== null ? monthlyCompletions[activeMonthIdx] ?? null : null;

  const heatmap = useMemo(
    () =>
      buildTwoShadeYearGrid(
        selectedYear,
        completedSet,
        today,
        strings.insights.shortMonths
      ),
    [selectedYear, completedSet, today, strings.insights.shortMonths]
  );

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const frame = requestAnimationFrame(() => {
      const targetWeekRight = (heatmap.currentWeekIndex + 2) * COLUMN_STEP;
      container.scrollLeft = Math.max(0, targetWeekRight - container.clientWidth);
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedYear, heatmap.currentWeekIndex, brahmacharyaEnabled]);

  const handleToggleToday = () => {
    setCompletedDates(toggleBrahmacharyaDate(todayStr, today));
  };

  const handleToggleCalendarDate = (dateStr: string) => {
    setCompletedDates(toggleBrahmacharyaDate(dateStr, today));
  };

  const activeTooltipCell = useMemo(() => {
    if (!hoveredCell) return null;
    for (const week of heatmap.weeks) {
      for (const c of week) {
        if (c.inYear && c.date === hoveredCell.date) return c;
      }
    }
    return null;
  }, [hoveredCell, heatmap]);

  const gridWidthPx =
    heatmap.weeks.length * COLUMN_STEP - (heatmap.weeks.length > 0 ? CELL_GAP : 0);
  const cardWidth = cardRef.current?.clientWidth ?? 327;
  const tooltipWidth = 216;
  const clampedTooltipLeft = hoveredCell
    ? Math.max(
        12,
        Math.min(cardWidth - tooltipWidth - 12, hoveredCell.anchorX - tooltipWidth / 2)
      )
    : 12;

  // Monthly calendar backdating calculations
  const maxYear = today.getFullYear();
  const maxMonth = today.getMonth();
  const canGoNextMonth =
    calYear < maxYear || (calYear === maxYear && calMonth < maxMonth);

  const calCells = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1);
    const rawDow = firstDay.getDay();
    const startWeekday =
      weekStart === 'monday' ? (rawDow === 0 ? 6 : rawDow - 1) : rawDow;
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const prevY = calMonth === 0 ? calYear - 1 : calYear;
    const prevM = calMonth === 0 ? 11 : calMonth - 1;
    const daysInPrev = new Date(prevY, prevM + 1, 0).getDate();
    const nextY = calMonth === 11 ? calYear + 1 : calYear;
    const nextM = calMonth === 11 ? 0 : calMonth + 1;
    const slots = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

    return Array.from({ length: slots }, (_, slot) => {
      if (slot < startWeekday) {
        const d = daysInPrev - (startWeekday - 1 - slot);
        return {
          key: `p-${prevY}-${prevM}-${d}`,
          dateStr: toLocalYMD(prevY, prevM, d),
          day: d,
          inMonth: false,
          isToday: false,
          isFuture: false,
          completed: false,
        };
      }
      if (slot < startWeekday + daysInMonth) {
        const d = slot - startWeekday + 1;
        const dateStr = toLocalYMD(calYear, calMonth, d);
        const isFuture = dateStr > todayStr;
        return {
          key: dateStr,
          dateStr,
          day: d,
          inMonth: true,
          isToday: dateStr === todayStr,
          isFuture,
          completed: !isFuture && completedSet.has(dateStr),
        };
      }
      const d = slot - (startWeekday + daysInMonth) + 1;
      return {
        key: `n-${nextY}-${nextM}-${d}`,
        dateStr: toLocalYMD(nextY, nextM, d),
        day: d,
        inMonth: false,
        isToday: false,
        isFuture: true,
        completed: false,
      };
    });
  }, [calYear, calMonth, weekStart, todayStr, completedSet]);

  const weekdayLabels = useMemo(
    () =>
      weekStart === 'monday'
        ? [...strings.monthlyCalendar.weekdays.slice(1), strings.monthlyCalendar.weekdays[0]]
        : strings.monthlyCalendar.weekdays,
    [weekStart, strings]
  );

  const [activeLifestyleTab, setActiveLifestyleTab] = useState<'brahmacharya' | 'wake_up'>(() =>
    brahmacharyaEnabled ? 'brahmacharya' : 'wake_up'
  );

  useEffect(() => {
    if (activeLifestyleTab === 'brahmacharya' && !brahmacharyaEnabled && sleepWakeEnabled) {
      setActiveLifestyleTab('wake_up');
    } else if (activeLifestyleTab === 'wake_up' && !sleepWakeEnabled && brahmacharyaEnabled) {
      setActiveLifestyleTab('brahmacharya');
    }
  }, [activeLifestyleTab, brahmacharyaEnabled, sleepWakeEnabled]);

  const copy = strings.lifestyle;
  const localizedTierName =
    milestoneProgress.currentTierDays === 0
      ? copy.brahmacharya.freshStartTierName
      : (copy.brahmacharya.tiers[
          milestoneProgress.currentTierDays as keyof typeof copy.brahmacharya.tiers
        ]?.title ?? milestoneProgress.currentTierName);
  const localizedNextTierName =
    copy.brahmacharya.tiers[
      milestoneProgress.nextTierDays as keyof typeof copy.brahmacharya.tiers
    ]?.title ?? milestoneProgress.nextTierName;
  const localizedProgressLeft =
    milestoneProgress.daysRemaining === 0
      ? copy.brahmacharya.milestoneAttained(localizedTierName)
      : copy.brahmacharya.milestoneDaysToTier(
          formatNumber(milestoneProgress.daysRemaining),
          milestoneProgress.daysRemaining === 1,
          localizedNextTierName
        );
  const localizedProgressRight =
    milestoneProgress.daysRemaining === 0
      ? copy.brahmacharya.milestoneMaxRight(formatNumber(streak))
      : copy.brahmacharya.milestoneFractionRight(
          formatNumber(streak),
          formatNumber(milestoneProgress.nextTierDays)
        );

  return (
    <div className="h-full bg-background flex flex-col relative overflow-hidden">
      <div className="flex-1 overflow-y-auto pb-6 flex flex-col [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {headerSlot}

        {/* Lifestyle Module Switcher (shown when at least one Lifestyle module is enabled) */}
        {(brahmacharyaEnabled || sleepWakeEnabled) && (
          <div className="px-5 pb-3 shrink-0">
            <div
              role="tablist"
              aria-label={copy.sliderAria}
              className="flex p-1 rounded-full bg-surface-muted border border-border-subtle gap-1"
            >
              {brahmacharyaEnabled && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeLifestyleTab === 'brahmacharya'}
                  onClick={() => setActiveLifestyleTab('brahmacharya')}
                  className={`flex-1 min-h-[40px] py-1.5 rounded-full text-xs font-semibold cursor-pointer tactile-focus transition-colors ${
                    activeLifestyleTab === 'brahmacharya'
                      ? 'bg-action-bg text-action-fg'
                      : 'text-text-muted hover:text-foreground'
                  }`}
                >
                  {copy.tabs.brahmacharya}
                </button>
              )}
              {sleepWakeEnabled && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeLifestyleTab === 'wake_up'}
                  onClick={() => setActiveLifestyleTab('wake_up')}
                  className={`flex-1 min-h-[40px] py-1.5 rounded-full text-xs font-semibold cursor-pointer tactile-focus transition-colors ${
                    activeLifestyleTab === 'wake_up'
                      ? 'bg-action-bg text-action-fg'
                      : 'text-text-muted hover:text-foreground'
                  }`}
                >
                  {copy.tabs.wakeUp}
                </button>
              )}
            </div>
          </div>
        )}

        {!brahmacharyaEnabled && !sleepWakeEnabled ? (
          /* Calm Empty-State Card linking directly to Settings */
          <div className="mx-5 mt-2 p-6 rounded-[28px] border border-border-subtle bg-surface shadow-card flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-full bg-secondary/20 text-foreground flex items-center justify-center">
              <Sprout size={26} />
            </div>
            <div className="flex flex-col gap-1.5">
              <h2 className="text-lg font-semibold text-foreground tracking-tight">
                {copy.gatedCard.title}
              </h2>
              <p className="text-xs text-text-muted leading-relaxed">
                {copy.gatedCard.description}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full min-h-[48px] px-6 rounded-full bg-action-bg text-action-fg text-sm font-semibold tactile-primary tactile-focus cursor-pointer"
            >
              {copy.gatedCard.openSettingsButton}
            </button>
            <p className="text-[11px] text-text-muted">
              {copy.gatedCard.settingsHint}
            </p>
          </div>
        ) : activeLifestyleTab === 'wake_up' && sleepWakeEnabled ? (
          <WakeUpView
            weekStart={weekStart}
            naamJapEnabled={naamJapEnabled}
            onOpenNaamJap={onOpenNaamJap}
          />
        ) : (
          <div className="flex flex-col gap-3.5">
            {/* Brahmacharya Hero Card (Balanced Artwork Weight, Compact Rhythm & Dynamic Milestone Bar) */}
            <div className="px-4 @[340px]:px-5">
              <div className="w-full max-w-[440px] mx-auto p-3.5 @[340px]:p-4 rounded-3xl border border-border-subtle bg-surface shadow-card flex flex-col gap-2 min-w-0 relative overflow-hidden">
                {/* Header Row: Title | Best Streak Pill */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 min-w-0">
                  <span className="text-[15px] @[340px]:text-base font-bold tracking-tight text-foreground whitespace-nowrap">
                    {copy.brahmacharya.heroKicker}
                  </span>

                  <span className="px-2.5 py-0.5 rounded-full bg-brahma-pill-bg border border-border-subtle text-foreground text-[11px] font-semibold inline-flex items-center gap-1 tabular-nums shrink-0">
                    <Trophy size={11} className="text-accent-text shrink-0" />
                    <span>
                      {copy.brahmacharya.bestStreakLabel(
                        formatNumber(bestStreak),
                        bestStreak === 1
                      )}
                    </span>
                  </span>
                </div>

                {/* Split Hero Grid: Left Tier Pill + Numeral | Right Scaled Transparent PNG (~1.35x) */}
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                    {/* Stage Pill: <Tier Name> */}
                    <div className="flex">
                      <span className="px-2.5 py-0.5 rounded-full bg-brahma-pill-bg text-foreground text-[11px] font-semibold whitespace-nowrap">
                        {localizedTierName}
                      </span>
                    </div>

                    {/* Oversized numeral + days strong */}
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="text-[36px] @[340px]:text-[42px] font-bold tracking-tight text-foreground tabular-nums leading-none">
                        {formatNumber(streak)}
                      </span>
                      <span className="text-[14px] @[340px]:text-[17px] font-semibold text-foreground leading-tight">
                        {streak === 1
                          ? copy.brahmacharya.daySingular
                          : copy.brahmacharya.dayPlural}
                      </span>
                    </div>
                  </div>

                  {/* Right column: ~1.35x enlarged fixed-ratio transparent PNG illustration */}
                  <div className="w-[104px] @[340px]:w-[144px] aspect-[4/3] shrink-0 flex items-center justify-center overflow-hidden -my-1">
                    <img
                      src="/logos/brahmacharya-card-light.png"
                      alt={copy.brahmacharya.heroAlt}
                      className="brand-logo-light w-full h-full object-contain object-center select-none pointer-events-none"
                      draggable={false}
                    />
                    <img
                      src="/logos/brahmacharya-card-dark.png"
                      alt={copy.brahmacharya.heroAlt}
                      className="brand-logo-dark w-full h-full object-contain object-center select-none pointer-events-none"
                      style={{
                        WebkitMaskImage:
                          'radial-gradient(circle at 95% 83%, transparent 0%, transparent 7%, black 9%)',
                        maskImage:
                          'radial-gradient(circle at 95% 83%, transparent 0%, transparent 7%, black 9%)',
                      }}
                      draggable={false}
                    />
                  </div>
                </div>

                {/* Single-line Milestone Meta + Anchored Progress Track */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-[10.5px] @[340px]:text-xs min-w-0">
                    <span className="font-medium text-text-muted truncate">
                      {localizedProgressLeft}
                    </span>
                    <span className="font-semibold text-foreground tabular-nums whitespace-nowrap shrink-0">
                      {localizedProgressRight}
                    </span>
                  </div>

                  {(() => {
                    const pct = Math.round(milestoneProgress.fraction * 100);
                    return (
                      <div
                        className="h-2 w-full rounded-full bg-progress-track relative"
                        role="progressbar"
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${localizedProgressLeft} (${localizedProgressRight})`}
                      >
                        <div
                          className="h-full rounded-full bg-secondary transition-all duration-500 motion-reduce:transition-none"
                          style={{ width: `${pct}%` }}
                        />
                        <span
                          aria-hidden="true"
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-secondary ring-2 ring-surface transition-all duration-500 motion-reduce:transition-none"
                          style={{
                            left: `clamp(5px, ${pct}%, calc(100% - 5px))`,
                          }}
                        />
                      </div>
                    );
                  })()}
                </div>

                {/* Bottom Status Strip */}
                <div className="w-full px-2.5 @[340px]:px-3 py-1.5 rounded-2xl bg-surface-recessed border border-border-subtle flex items-center gap-2">
                  <p className="text-[10px] @[340px]:text-[10.5px] tracking-tight font-medium text-foreground/90 leading-snug flex-1 min-w-0">
                    {streak === 0
                      ? copy.brahmacharya.zeroCopy
                      : isTodayLogged
                        ? copy.brahmacharya.loggedTodayCopy
                        : copy.brahmacharya.ongoingCopy}
                  </p>
                  <span className="w-px h-4 bg-divider shrink-0" aria-hidden="true" />
                  <LotusMark size={15} className="text-accent-text/75 shrink-0" />
                </div>
              </div>
            </div>

            {/* Prominent Log Today Button directly below Hero Card */}
            <div className="mx-5">
              <button
                type="button"
                onClick={handleToggleToday}
                className={`w-full min-h-[52px] py-3 px-6 rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer tactile-focus ${
                  isTodayLogged
                    ? 'bg-surface border border-border-subtle text-foreground shadow-card tactile-secondary'
                    : 'bg-action-bg text-action-fg tactile-primary'
                }`}
              >
                {isTodayLogged ? (
                  <>
                    <Check size={17} className="text-accent-text" />
                    <span>{copy.brahmacharya.loggedTodayButton}</span>
                  </>
                ) : (
                  <span>{copy.brahmacharya.logTodayButton}</span>
                )}
              </button>
            </div>

            {/* 2-Shade Yearly Heatmap Card + Calendar Backdating Trigger */}
            <div
              ref={cardRef}
              onMouseLeave={() =>
                setHoveredCell((prev) => (prev?.pinned ? prev : null))
              }
              className="mx-5 p-4 rounded-[20px] border border-border-subtle bg-surface shadow-card relative"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  {copy.brahmacharya.heatmapTitle}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedYear((y) => y - 1)}
                    aria-label={strings.yearHeatmap.prevYearAria}
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle bg-surface-recessed text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="min-w-[48px] text-center text-sm font-semibold text-foreground tabular-nums">
                    {selectedYear}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedYear((y) => y + 1)}
                    aria-label={strings.yearHeatmap.nextYearAria}
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle bg-surface-recessed text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {hoveredCell && activeTooltipCell && (
                <div
                  role="status"
                  style={{ left: `${clampedTooltipLeft}px`, width: `${tooltipWidth}px` }}
                  className="absolute top-14 z-20 rounded-xl bg-foreground text-background px-3 py-2 shadow-lg pointer-events-none"
                >
                  <p className="text-[11px] font-semibold">
                    {formatDisplayDate(activeTooltipCell.date, dateLocale)}
                  </p>
                  <p className="text-[11px] opacity-90 mt-0.5">
                    {activeTooltipCell.isFuture
                      ? copy.brahmacharya.upcomingLabel
                      : activeTooltipCell.completed
                        ? copy.brahmacharya.completedLabel
                        : copy.brahmacharya.notCompletedLabel}
                  </p>
                </div>
              )}

              <div className="flex items-start gap-2">
                <div className="pt-[20px] flex flex-col gap-[3px] shrink-0 select-none">
                  {strings.yearHeatmap.weekdays.map((dayChar, idx) => (
                    <span
                      key={idx}
                      style={{ height: `${CELL_SIZE}px` }}
                      className="text-[9.5px] leading-none font-medium text-text-muted text-right min-w-[18px] pr-0.5 flex items-center justify-end"
                    >
                      {dayChar}
                    </span>
                  ))}
                </div>

                <div
                  ref={scrollRef}
                  className="flex-1 overflow-x-auto pb-2"
                  style={{ scrollbarWidth: 'thin' }}
                >
                  <div style={{ width: `${gridWidthPx}px` }}>
                    <div className="relative h-4 mb-1 select-none">
                      {heatmap.monthHeaders.map((month) => (
                        <span
                          key={month.monthIndex}
                          style={{ left: `${month.weekIndex * COLUMN_STEP}px` }}
                          className="absolute top-0 text-[10px] font-medium uppercase tracking-wider text-text-muted whitespace-nowrap"
                        >
                          {month.label}
                        </span>
                      ))}
                    </div>

                    <div className="flex gap-[3px]">
                      {heatmap.weeks.map((week, weekIdx) => (
                        <div key={weekIdx} className="flex flex-col gap-[3px] shrink-0">
                          {week.map((cell) => {
                            if (cell.status === 'spacer') {
                              return (
                                <div
                                  key={cell.date}
                                  style={{
                                    width: `${CELL_SIZE}px`,
                                    height: `${CELL_SIZE}px`,
                                  }}
                                  className="border border-transparent"
                                  aria-hidden="true"
                                />
                              );
                            }

                            const shadeClass = cell.isFuture
                              ? 'bg-heatmap-faint border-heatmap-faint-border'
                              : cell.completed
                                ? 'bg-heatmap-3 border-heatmap-3-border'
                                : 'bg-heatmap-0 border-heatmap-0-border';

                            const todayRing = cell.isToday
                              ? 'ring-1 ring-primary ring-offset-1 ring-offset-surface'
                              : '';

                            return (
                              <button
                                key={cell.date}
                                type="button"
                                aria-label={`${formatDisplayDate(cell.date, dateLocale)} — ${
                                  cell.isFuture
                                    ? copy.brahmacharya.upcomingLabel
                                    : cell.completed
                                      ? copy.brahmacharya.completedLabel
                                      : copy.brahmacharya.notCompletedLabel
                                }`}
                                onClick={(e) => {
                                  const cardEl = cardRef.current;
                                  if (!cardEl) return;
                                  const cardRect = cardEl.getBoundingClientRect();
                                  const cellRect =
                                    e.currentTarget.getBoundingClientRect();
                                  const anchorX =
                                    cellRect.left -
                                    cardRect.left +
                                    cellRect.width / 2;
                                  setHoveredCell((prev) =>
                                    prev?.pinned && prev.date === cell.date
                                      ? null
                                      : { date: cell.date, anchorX, pinned: true }
                                  );
                                }}
                                style={{
                                  width: `${CELL_SIZE}px`,
                                  height: `${CELL_SIZE}px`,
                                }}
                                className={`rounded-[3px] border transition-colors cursor-pointer shrink-0 tactile-focus ${shadeClass} ${todayRing}`}
                              />
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Strictly 2-Shade Legend + Backdating Calendar Trigger */}
              <div className="mt-3 pt-2.5 border-t border-border-subtle flex items-end justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[3px] border inline-block shrink-0 bg-heatmap-0 border-heatmap-0-border" />
                    <span className="text-[10px] font-medium text-text-muted">
                      {copy.brahmacharya.legendNotCompleted}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[3px] border inline-block shrink-0 bg-heatmap-3 border-heatmap-3-border" />
                    <span className="text-[10px] font-medium text-text-muted">
                      {copy.brahmacharya.legendCompleted}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const initialY =
                      selectedYear > maxYear ? maxYear : selectedYear;
                    const initialM = initialY === maxYear ? maxMonth : 0;
                    setCalYear(initialY);
                    setCalMonth(initialM);
                    setCalendarOpen(true);
                  }}
                  aria-label={copy.brahmacharya.openCalendarAria}
                  className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle bg-surface-recessed text-foreground flex items-center justify-center shrink-0 tactile-stepper tactile-focus cursor-pointer"
                >
                  <Calendar size={18} />
                </button>
              </div>
            </div>

            {/* Interactive Completions / Month Smooth Line & Area Graph */}
            {(() => {
              const svgW = 300;
              const svgH = 128;
              const padL = 10;
              const padR = 10;
              const topY = 16;
              const baseY = 112;
              const maxMonthCount = Math.max(
                1,
                ...monthlyCompletions.map((m) => m.count)
              );
              const points = monthlyCompletions.map((m, idx) => ({
                x: padL + (idx / 11) * (svgW - padL - padR),
                y: baseY - (m.count / maxMonthCount) * (baseY - topY),
              }));
              const linePath = buildSmoothLinePath(points, topY, baseY);
              const areaPath =
                points.length > 0
                  ? `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${baseY.toFixed(2)} L ${points[0].x.toFixed(2)} ${baseY.toFixed(2)} Z`
                  : '';
              const gradId = `brahma-area-${instanceId}`;
              const activePt =
                activeMonthIdx !== null ? points[activeMonthIdx] ?? null : null;

              return (
                <div className="mx-5 p-4 rounded-[20px] border border-border-subtle bg-surface shadow-card flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                        {copy.brahmacharya.monthlyChartTitle}
                      </h2>
                      <p className="text-xs font-medium text-foreground mt-0.5 tabular-nums">
                        {selectedYear}
                      </p>
                    </div>
                    <div
                      aria-hidden="true"
                      className="w-9 h-9 rounded-xl bg-secondary/25 text-accent-text flex items-center justify-center shrink-0"
                    >
                      <TrendingUp size={17} />
                    </div>
                  </div>

                  {/* Accessible Readout / Tooltip Bar */}
                  <div
                    role="status"
                    aria-live="polite"
                    className="min-h-[28px] px-3 py-1 rounded-xl bg-surface-recessed border border-border-subtle flex items-center justify-between gap-2 text-[11px]"
                  >
                    {activeMonthData ? (
                      <>
                        <span className="font-semibold text-foreground">
                          {copy.brahmacharya.monthlyChartTooltip(
                            new Date(
                              selectedYear,
                              activeMonthData.monthIndex,
                              1
                            ).toLocaleDateString(dateLocale, {
                              month: 'long',
                              year: 'numeric',
                            }),
                            formatNumber(activeMonthData.count),
                            activeMonthData.count === 1
                          )}
                        </span>
                        {pinnedMonthIdx !== null && (
                          <button
                            type="button"
                            onClick={() => setPinnedMonthIdx(null)}
                            aria-label={strings.monthlyCalendar.closeAria}
                            className="text-text-muted hover:text-foreground cursor-pointer p-0.5"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="text-text-muted">
                        {copy.brahmacharya.monthlyChartHint}
                      </span>
                    )}
                  </div>

                  {/* Smooth Line + Area SVG with 12 Interactive Month Columns */}
                  <div
                    className="relative w-full select-none"
                    onMouseLeave={() => setHoveredMonthIdx(null)}
                  >
                    <svg
                      viewBox={`0 0 ${svgW} ${svgH}`}
                      className="w-full h-[132px] overflow-visible block"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                          <stop
                            offset="0%"
                            stopColor="var(--secondary)"
                            stopOpacity="0.42"
                          />
                          <stop
                            offset="100%"
                            stopColor="var(--secondary)"
                            stopOpacity="0.02"
                          />
                        </linearGradient>
                      </defs>

                      {/* Subtle horizontal dashed grid lines */}
                      {[0.25, 0.5, 0.75, 1].map((frac) => {
                        const gy = baseY - frac * (baseY - topY);
                        return (
                          <line
                            key={frac}
                            x1={padL}
                            y1={gy}
                            x2={svgW - padR}
                            y2={gy}
                            stroke="var(--divider)"
                            strokeWidth="1"
                            strokeDasharray="3 4"
                          />
                        );
                      })}

                      {/* Baseline */}
                      <line
                        x1={padL}
                        y1={baseY}
                        x2={svgW - padR}
                        y2={baseY}
                        stroke="var(--divider)"
                        strokeWidth="1"
                      />

                      {/* Soft area fill */}
                      {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}

                      {/* Smooth line */}
                      {linePath && (
                        <path
                          d={linePath}
                          fill="none"
                          stroke="var(--accent-text)"
                          strokeWidth="2.25"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {/* Active vertical guide & highlighted dot */}
                      {activePt && (
                        <>
                          <line
                            x1={activePt.x}
                            y1={topY}
                            x2={activePt.x}
                            y2={baseY}
                            stroke="var(--accent-text)"
                            strokeOpacity="0.35"
                            strokeWidth="1"
                            strokeDasharray="2 3"
                          />
                          <circle
                            cx={activePt.x}
                            cy={activePt.y}
                            r="4.5"
                            fill="var(--accent-text)"
                            stroke="var(--surface)"
                            strokeWidth="2"
                          />
                        </>
                      )}

                      {/* Subtle resting dots on non-zero months */}
                      {points.map((pt, idx) => {
                        const item = monthlyCompletions[idx];
                        if (!item || item.count === 0 || idx === activeMonthIdx) {
                          return null;
                        }
                        return (
                          <circle
                            key={item.monthIndex}
                            cx={pt.x}
                            cy={pt.y}
                            r="2.2"
                            fill="var(--accent-text)"
                            opacity="0.75"
                          />
                        );
                      })}
                    </svg>

                    {/* 12 Accessible Hit Columns (touch/click/hover/focus) */}
                    <div className="absolute inset-0 grid grid-cols-12">
                      {monthlyCompletions.map((m, idx) => {
                        const isSelected = activeMonthIdx === idx;
                        const monthYearLabel = new Date(
                          selectedYear,
                          m.monthIndex,
                          1
                        ).toLocaleDateString(dateLocale, {
                          month: 'long',
                          year: 'numeric',
                        });
                        return (
                          <button
                            key={m.monthIndex}
                            type="button"
                            aria-label={copy.brahmacharya.monthlyChartTooltip(
                              monthYearLabel,
                              formatNumber(m.count),
                              m.count === 1
                            )}
                            aria-pressed={pinnedMonthIdx === idx}
                            onMouseEnter={() => setHoveredMonthIdx(idx)}
                            onFocus={() => setHoveredMonthIdx(idx)}
                            onBlur={() =>
                              setHoveredMonthIdx((prev) =>
                                prev === idx ? null : prev
                              )
                            }
                            onClick={() =>
                              setPinnedMonthIdx((prev) =>
                                prev === idx ? null : idx
                              )
                            }
                            className={`h-full w-full cursor-pointer tactile-focus rounded-lg transition-colors ${
                              isSelected ? 'bg-secondary/10' : 'hover:bg-secondary/5'
                            }`}
                          />
                        );
                      })}
                    </div>

                    {/* Horizontal Short Month Labels (Jan, Feb, Mar, ...) */}
                    <div className="grid grid-cols-12 pt-1 text-center select-none">
                      {monthlyCompletions.map((m, idx) => (
                        <span
                          key={m.monthIndex}
                          className={`text-[7.5px] @[360px]:text-[9px] tracking-tighter @[360px]:tracking-normal font-medium leading-none ${
                            activeMonthIdx === idx
                              ? 'text-foreground font-semibold'
                              : 'text-text-muted'
                          }`}
                        >
                          {strings.insights.shortMonths[
                            m.shortLabel as keyof typeof strings.insights.shortMonths
                          ] ?? m.shortLabel}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Progress (Multi-View: Week 1-4 | Month comparison | Year comparison) */}
            <section
              aria-labelledby="brahmacharya-progress-heading"
              className="mx-5 flex flex-col gap-2.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  id="brahmacharya-progress-heading"
                  className="text-[11px] font-semibold uppercase tracking-wider text-text-muted"
                >
                  {copy.brahmacharya.progressHeading}
                </h2>
                <span className="text-xs font-semibold text-foreground tabular-nums">
                  {formatNumber(progressData.totalCompleted)}{' '}
                  {progressData.totalCompleted === 1
                    ? copy.brahmacharya.dayUnitSingular
                    : copy.brahmacharya.dayUnitPlural}
                </span>
              </div>

              <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card p-3.5 @[340px]:p-4 flex flex-col gap-3.5">
                <div className="flex p-1 rounded-2xl bg-surface-muted gap-1">
                  {(['week', 'month', 'year'] as BrahmacharyaProgressRange[]).map(
                    (r) => {
                      const isActive = progressRange === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            setProgressRange(r);
                            setProgressAnchor(new Date());
                          }}
                          className={`flex-1 min-h-[44px] py-2 rounded-xl text-xs font-semibold relative cursor-pointer transition-[color,opacity] active:opacity-80 tactile-focus ${
                            isActive
                              ? 'text-primary'
                              : 'text-foreground/75 hover:text-foreground'
                          }`}
                        >
                          {isActive && (
                            <motion.div
                              layoutId={`brahma-range-pill-${instanceId}`}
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
                    }
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  {progressRange !== 'year' ? (
                    <button
                      type="button"
                      onClick={() => handleStepProgress(-1)}
                      aria-label={strings.insights.prevPeriodAria}
                      className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle bg-surface-recessed text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer"
                    >
                      <ChevronLeft size={16} />
                    </button>
                  ) : (
                    <div className="w-11 h-11 shrink-0" aria-hidden="true" />
                  )}

                  <span className="text-xs @[340px]:text-sm font-semibold text-foreground text-center whitespace-nowrap">
                    {formatBrahmacharyaPeriodTitle(
                      progressRange,
                      progressAnchor,
                      progressData.bars,
                      dateLocale,
                      strings
                    )}
                  </span>

                  {progressRange !== 'year' ? (
                    <button
                      type="button"
                      onClick={() => handleStepProgress(1)}
                      disabled={!canGoNextProgress}
                      aria-label={strings.insights.nextPeriodAria}
                      className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle flex items-center justify-center tactile-focus ${
                        canGoNextProgress
                          ? 'bg-surface-recessed text-foreground tactile-stepper cursor-pointer'
                          : 'bg-surface-recessed/50 text-text-muted/40 cursor-not-allowed pointer-events-none'
                      }`}
                    >
                      <ChevronRight size={16} />
                    </button>
                  ) : (
                    <div className="w-11 h-11 shrink-0" aria-hidden="true" />
                  )}
                </div>

                <div className="h-[144px] flex flex-col justify-end overflow-hidden">
                  <div
                    className={
                      progressRange === 'week'
                        ? 'grid grid-cols-4 gap-1.5 @[340px]:gap-3 items-end h-full w-full'
                        : progressRange === 'month'
                          ? 'grid grid-cols-12 gap-0.5 @[340px]:gap-1 items-end h-full w-full'
                          : 'grid grid-flow-col auto-cols-fr gap-1.5 @[340px]:gap-3 items-end h-full w-full'
                    }
                  >
                    {progressData.bars.map((bar) => {
                      const areaPx = 92;
                      const barHeight =
                        bar.value > 0 && progressData.maxValue > 0
                          ? Math.max(
                              10,
                              Math.round(
                                (bar.value / progressData.maxValue) * areaPx
                              )
                            )
                          : 0;

                      return (
                        <div
                          key={bar.key}
                          className="flex flex-col items-center justify-end h-full min-w-0"
                        >
                          <div
                            style={{ height: `${areaPx + 20}px` }}
                            className="w-full flex flex-col items-center justify-end gap-1"
                          >
                            <span
                              className={`tabular-nums leading-none ${
                                progressRange === 'month'
                                  ? 'text-[8.5px] @[360px]:text-[9px]'
                                  : 'text-[10px]'
                              } ${
                                bar.value > 0
                                  ? 'font-medium text-foreground'
                                  : 'text-text-muted'
                              }`}
                            >
                              {bar.value > 0
                                ? formatNumber(bar.value)
                                : strings.insights.zeroDash}
                            </span>
                            {barHeight > 0 ? (
                              <div
                                style={{ height: `${barHeight}px` }}
                                className={`rounded-t-sm bg-primary ${
                                  progressRange === 'month'
                                    ? 'w-2.5'
                                    : progressRange === 'week'
                                      ? 'w-7'
                                      : 'w-6'
                                }`}
                              />
                            ) : (
                              <div className="h-[2px] w-2.5 rounded-full bg-surface-muted" />
                            )}
                          </div>
                          <div className="w-full border-t border-divider pt-1.5 text-center">
                            <span
                              className={`block leading-none text-text-muted font-medium whitespace-nowrap ${
                                progressRange === 'month'
                                  ? 'text-[7px] @[360px]:text-[9px] tracking-tighter @[360px]:tracking-normal'
                                  : 'text-[9.5px] @[340px]:text-[10px]'
                              }`}
                            >
                              {progressRange === 'week'
                                ? (copy.brahmacharya.weekBucketLabels[
                                    bar.label as keyof typeof copy.brahmacharya.weekBucketLabels
                                  ] ?? bar.label)
                                : progressRange === 'month'
                                  ? (strings.insights.shortMonths[
                                      bar.label as keyof typeof strings.insights.shortMonths
                                    ] ?? bar.label)
                                  : bar.label}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Totals (Strictly This Week & All) */}
            <section
              aria-labelledby="brahmacharya-totals-heading"
              className="mx-5 flex flex-col gap-2.5"
            >
              <h2
                id="brahmacharya-totals-heading"
                className="text-[11px] font-semibold uppercase tracking-wider text-text-muted"
              >
                {copy.brahmacharya.totalsHeading}
              </h2>

              <div className="rounded-[24px] border border-border-subtle bg-surface shadow-card px-5 divide-y divide-divider">
                {(
                  [
                    {
                      label: copy.brahmacharya.totalsThisWeek,
                      value: periodTotals.thisWeek,
                    },
                    {
                      label: copy.brahmacharya.totalsAll,
                      value: periodTotals.allTime,
                    },
                  ] as const
                ).map((row) => (
                  <div
                    key={row.label}
                    className="py-4 flex items-center justify-between gap-4"
                  >
                    <span className="text-sm text-text-muted">{row.label}</span>
                    <span className="font-semibold text-base tracking-tight text-foreground tabular-nums">
                      {formatNumber(row.value)}{' '}
                      {row.value === 1
                        ? copy.brahmacharya.dayUnitSingular
                        : copy.brahmacharya.dayUnitPlural}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Milestones — The Path of Sanyam (10-tier warm badge grid) */}
            <section
              aria-labelledby="brahmacharya-milestones-heading"
              className="mx-4 @[340px]:mx-5 flex flex-col gap-1"
            >
              <h2
                id="brahmacharya-milestones-heading"
                className="text-[11px] font-semibold uppercase tracking-wider text-text-muted text-center"
              >
                {copy.brahmacharya.milestonesHeading}
              </h2>
              <p className="text-xs text-text-muted text-center mb-3">
                {copy.brahmacharya.milestonesSubtitle}
              </p>

              <div className="grid grid-cols-2 gap-2.5 @[340px]:gap-3">
                {milestones.map((m) => {
                  const dayUnit =
                    m.days === 1
                      ? copy.brahmacharya.badgeDaySingular
                      : copy.brahmacharya.badgeDayPlural;
                  const isReached = m.status === 'reached';
                  const isNext = m.status === 'next';
                  const activePct = isNext
                    ? Math.max(0, Math.min(100, Math.round((bestStreak / m.days) * 100)))
                    : 0;
                  const tierCopy =
                    copy.brahmacharya.tiers[
                      m.days as keyof typeof copy.brahmacharya.tiers
                    ];
                  const mTitle = tierCopy?.title ?? m.title;
                  const mDesc = tierCopy?.supportingLine ?? m.supportingLine;

                  return (
                    <div
                      key={m.days}
                      className={`rounded-3xl border p-3 @[340px]:p-3.5 min-w-0 flex flex-col justify-between gap-2.5 relative overflow-hidden transition-colors ${
                        isReached
                          ? 'border-secondary/45 bg-secondary/15'
                          : isNext
                            ? 'border-secondary bg-surface shadow-card ring-1 ring-secondary/35'
                            : 'border-border-subtle bg-surface/65 opacity-80'
                      }`}
                    >
                      {isNext && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-secondary/5"
                        />
                      )}

                      {/* Top: Achievement Number + DAYS */}
                      <div className="flex items-baseline gap-1 relative z-10 min-w-0">
                        <span
                          className={`text-lg @[340px]:text-xl font-bold tracking-tight tabular-nums leading-none ${
                            isReached || isNext
                              ? 'text-foreground'
                              : 'text-text-muted'
                          }`}
                        >
                          {formatNumber(m.days)}
                        </span>
                        <span className="text-[9px] font-semibold tracking-wider text-text-muted">
                          {dayUnit}
                        </span>
                      </div>

                      {/* Middle: Devotional Line-Art Icon + Title + Supporting Line */}
                      <div className="flex flex-col gap-1.5 relative z-10 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`w-5 h-5 @[340px]:w-6 @[340px]:h-6 rounded-full flex items-center justify-center shrink-0 ${
                              isReached
                                ? 'bg-brahma-lotus-disc text-brahma-ink'
                                : isNext
                                  ? 'bg-brahma-pill-bg text-accent-text'
                                  : 'bg-surface-muted text-text-muted'
                            }`}
                          >
                            <SanyamMilestoneIcon days={m.days} />
                          </span>
                          <span
                            className={`text-[11px] @[340px]:text-sm font-semibold tracking-tight leading-tight min-w-0 ${
                              isReached || isNext
                                ? 'text-foreground'
                                : 'text-text-muted'
                            }`}
                          >
                            {mTitle}
                          </span>
                        </div>

                        <p className="text-[11px] leading-snug text-text-muted">
                          {mDesc}
                        </p>
                      </div>

                      {/* Active Next Milestone Mini Progress Bar */}
                      {isNext && (
                        <div
                          className="h-1.5 w-full rounded-full bg-progress-track relative z-10"
                          role="progressbar"
                          aria-valuenow={activePct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${mTitle} (${activePct}%)`}
                        >
                          <div
                            className="h-full rounded-full bg-secondary transition-all duration-500 motion-reduce:transition-none"
                            style={{ width: `${activePct}%` }}
                          />
                          <span
                            aria-hidden="true"
                            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-secondary ring-2 ring-surface"
                            style={{
                              left: `clamp(5px, ${activePct}%, calc(100% - 5px))`,
                            }}
                          />
                        </div>
                      )}

                      {/* Bottom: Achieved / Remaining / Locked Pill */}
                      <div
                        className={`pt-2 border-t flex items-center relative z-10 ${
                          isReached ? 'border-secondary/25' : 'border-divider/60'
                        }`}
                      >
                        {isReached ? (
                          <span
                            aria-label={copy.brahmacharya.badgeAchieved}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brahma-pill-bg text-foreground text-[10px] font-semibold"
                          >
                            <CheckCircle2
                              size={11}
                              className="text-accent-text shrink-0"
                            />
                            <span>{copy.brahmacharya.badgeAchieved}</span>
                          </span>
                        ) : isNext ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brahma-pill-bg text-accent-text text-[10px] font-semibold tabular-nums">
                            <Flame size={11} className="shrink-0" />
                            <span>
                              {strings.insights.milestoneToGo(
                                formatNumber(m.remainingDays)
                              )}
                            </span>
                          </span>
                        ) : (
                          <span
                            aria-label={copy.brahmacharya.badgeLocked}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-muted text-text-muted text-[10px] font-medium"
                          >
                            <Lock size={10} className="shrink-0" />
                            <span>{copy.brahmacharya.badgeLocked}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Backdating Calendar Sheet */}
      <AnimatePresence>
        {calendarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCalendarOpen(false)}
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex flex-col justify-end"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={copy.brahmacharya.calendarTitle}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface rounded-t-[28px] border-t border-border-subtle p-4 @[340px]:p-5 pb-6 flex flex-col gap-3.5 max-h-[92%] overflow-y-auto shadow-card"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      const ny = calMonth === 0 ? calYear - 1 : calYear;
                      const nm = calMonth === 0 ? 11 : calMonth - 1;
                      setCalYear(ny);
                      setCalMonth(nm);
                    }}
                    aria-label={strings.monthlyCalendar.prevMonthAria}
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle bg-surface-recessed text-foreground flex items-center justify-center tactile-stepper tactile-focus cursor-pointer shrink-0"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <h2 className="px-1.5 text-sm @[340px]:text-base font-semibold tracking-tight text-foreground truncate">
                    {new Date(calYear, calMonth, 1).toLocaleDateString(dateLocale, {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </h2>

                  <button
                    type="button"
                    disabled={!canGoNextMonth}
                    onClick={() => {
                      if (!canGoNextMonth) return;
                      const ny = calMonth === 11 ? calYear + 1 : calYear;
                      const nm = calMonth === 11 ? 0 : calMonth + 1;
                      setCalYear(ny);
                      setCalMonth(nm);
                    }}
                    aria-label={strings.monthlyCalendar.nextMonthAria}
                    className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-border-subtle bg-surface-recessed text-foreground flex items-center justify-center shrink-0 tactile-focus ${
                      canGoNextMonth
                        ? 'tactile-stepper cursor-pointer'
                        : 'opacity-40 cursor-not-allowed'
                    }`}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setCalendarOpen(false)}
                  aria-label={strings.monthlyCalendar.closeAria}
                  className="min-w-[44px] min-h-[44px] -mr-1 rounded-full flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer tactile-utility tactile-focus shrink-0"
                >
                  <X size={20} />
                </button>
              </div>

              <p className="text-xs text-text-muted">{copy.brahmacharya.calendarHint}</p>

              <div className="grid grid-cols-7 gap-1 @[340px]:gap-1.5 text-center select-none">
                {weekdayLabels.map((lbl) => (
                  <span
                    key={lbl}
                    className="text-[10px] @[340px]:text-[11px] font-medium text-text-muted uppercase tracking-wider"
                  >
                    {lbl}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 @[340px]:gap-1.5">
                {calCells.map((cell) => {
                  if (!cell.inMonth) {
                    return (
                      <div
                        key={cell.key}
                        aria-hidden="true"
                        className="w-full aspect-square max-h-[42px] rounded-xl flex items-center justify-center text-[11px] font-medium text-text-muted/40 bg-surface-recessed/40 select-none"
                      >
                        {cell.day}
                      </div>
                    );
                  }

                  const shadeClass = cell.completed
                    ? 'bg-heatmap-3 border-heatmap-3-border text-background'
                    : 'bg-heatmap-0 border-heatmap-0-border text-text-muted';

                  const todayRing = cell.isToday
                    ? 'ring-2 ring-primary ring-offset-1 ring-offset-surface'
                    : '';

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      disabled={cell.isFuture}
                      aria-pressed={cell.completed}
                      aria-label={`${formatDisplayDate(cell.dateStr, dateLocale)} — ${
                        cell.isFuture
                          ? copy.brahmacharya.upcomingLabel
                          : cell.completed
                            ? copy.brahmacharya.completedLabel
                            : copy.brahmacharya.notCompletedLabel
                      }`}
                      onClick={() => handleToggleCalendarDate(cell.dateStr)}
                      className={`w-full aspect-square max-h-[42px] rounded-xl border flex items-center justify-center text-xs font-semibold tabular-nums transition-colors tactile-focus ${shadeClass} ${
                        cell.isFuture
                          ? 'opacity-45 cursor-not-allowed'
                          : 'cursor-pointer'
                      } ${todayRing}`}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
