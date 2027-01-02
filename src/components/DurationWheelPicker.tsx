import React, { useEffect, useRef, useState } from 'react';
import { BhaktiEntry, PracticeKind } from '../types';
import { STRINGS, useLocalizedStrings } from '../strings';

const ROW_HEIGHT = 44;

/**
 * Format a duration in minutes in readable form like "45m", "1hr", or "1hr 35m".
 */
export function formatDurationHHMM(minutes: number): string {
  const wholeMinutes = Math.max(0, Math.round(minutes));
  const hours = Math.floor(wholeMinutes / 60);
  const mins = wholeMinutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}hr`;
  return `${hours}hr ${mins}m`;
}

/**
 * Resolve clean user-facing origin label for Tap, Type, and Timer entries,
 * preserving backward compatibility with both `source` and legacy `category` fields.
 */
export function getEntryOriginLabel(
  entry: Pick<BhaktiEntry, 'method' | 'category' | 'source'>,
  practice: PracticeKind = 'naam',
  sourceLabels = STRINGS.logging.sourceLabels
): string | null {
  if (practice === 'mantra') return null;
  if (entry.source === 'tap' || entry.category === 'inapp') {
    return sourceLabels.tap;
  }
  if (entry.source === 'type' || entry.category === 'typing') {
    return sourceLabels.type;
  }
  if (entry.source === 'timer') {
    return sourceLabels.timer;
  }
  return null;
}

interface WheelColumnProps {
  count: number;
  selectedIndex: number;
  unitSuffix: string;
  ariaLabel: string;
  onSelectIndex: (index: number) => void;
}

function WheelColumn({
  count,
  selectedIndex,
  unitSuffix,
  ariaLabel,
  onSelectIndex,
}: WheelColumnProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSyncingRef = useRef(false);
  const tapTargetIndexRef = useRef<number | null>(null);
  const [visualIndex, setVisualIndex] = useState(selectedIndex);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    setVisualIndex(selectedIndex);
    const el = scrollRef.current;
    if (!el || tapTargetIndexRef.current === selectedIndex) return;
    const currentIdx = Math.round(el.scrollTop / ROW_HEIGHT);
    if (currentIdx !== selectedIndex) {
      isSyncingRef.current = true;
      el.scrollTo({
        top: selectedIndex * ROW_HEIGHT,
        behavior: 'auto',
      });
      requestAnimationFrame(() => {
        isSyncingRef.current = false;
      });
    }
  }, [selectedIndex]);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    };
  }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || isSyncingRef.current) return;

    if (tapTargetIndexRef.current !== null) {
      if (
        Math.abs(el.scrollTop - tapTargetIndexRef.current * ROW_HEIGHT) <= 2
      ) {
        tapTargetIndexRef.current = null;
      }
      return;
    }

    const clamped = Math.max(
      0,
      Math.min(count - 1, Math.round(el.scrollTop / ROW_HEIGHT))
    );
    setVisualIndex(clamped);

    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(() => {
      const settled = Math.max(
        0,
        Math.min(count - 1, Math.round(el.scrollTop / ROW_HEIGHT))
      );
      setVisualIndex(settled);
      if (settled !== selectedIndex) {
        onSelectIndex(settled);
      }
    }, 90);
  };

  const handleTapItem = (idx: number) => {
    const el = scrollRef.current;
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    setVisualIndex(idx);
    if (el) {
      tapTargetIndexRef.current = idx;
      el.scrollTo({
        top: idx * ROW_HEIGHT,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
      settleTimerRef.current = setTimeout(() => {
        tapTargetIndexRef.current = null;
        setVisualIndex(idx);
      }, prefersReducedMotion ? 50 : 750);
    }
    if (idx !== selectedIndex) {
      onSelectIndex(idx);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      handleTapItem(Math.min(count - 1, selectedIndex + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      handleTapItem(Math.max(0, selectedIndex - 1));
    }
  };

  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <div className="relative h-[132px] w-[72px] @[340px]:w-[80px] overflow-hidden rounded-2xl border border-border-subtle bg-surface-recessed">
        {/* Center selection highlight band */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-[44px] h-[44px] rounded-xl bg-secondary/20 border-y border-border-subtle"
        />

        {/* Scrollable snap drum */}
        <div
          ref={scrollRef}
          role="listbox"
          tabIndex={0}
          aria-label={ariaLabel}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          style={{ scrollSnapType: 'y mandatory' }}
          className="relative z-10 h-full overflow-y-auto py-[44px] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden tactile-focus outline-none"
        >
          {Array.from({ length: count }, (_, idx) => {
            const isSelected = idx === visualIndex;
            return (
              <button
                key={idx}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleTapItem(idx)}
                style={{ scrollSnapAlign: 'center' }}
                className={`w-full h-[44px] min-h-[44px] flex items-center justify-center tabular-nums cursor-pointer select-none transition-all motion-reduce:transition-none ${
                  isSelected
                    ? 'text-2xl font-bold text-foreground scale-100'
                    : 'text-sm font-medium text-text-muted/65 scale-90 hover:text-foreground/80'
                }`}
              >
                {String(idx).padStart(2, '0')}
              </button>
            );
          })}
        </div>

        {/* Top & bottom soft fade masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-9 bg-gradient-to-b from-surface to-transparent z-20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-9 bg-gradient-to-t from-surface to-transparent z-20"
        />
      </div>

      <span className="text-xs font-semibold text-text-muted select-none">
        {unitSuffix}
      </span>
    </div>
  );
}

interface DurationWheelPickerProps {
  /** Total duration in minutes. */
  valueMinutes: number;
  onChange: (nextMinutes: number) => void;
  maxHours?: number;
  ariaLabel?: string;
}

export function DurationWheelPicker({
  valueMinutes,
  onChange,
  maxHours = 12,
  ariaLabel = 'Select duration',
}: DurationWheelPickerProps) {
  const { strings } = useLocalizedStrings();
  const safeTotal = Math.max(0, Math.min(maxHours * 60 + 59, Math.round(valueMinutes)));
  const hours = Math.floor(safeTotal / 60);
  const mins = safeTotal % 60;

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex flex-col items-center gap-2 py-1"
    >
      <div className="flex items-center justify-center gap-2 @[340px]:gap-3">
        <WheelColumn
          count={maxHours + 1}
          selectedIndex={hours}
          unitSuffix={strings.logging.wheelHoursLabel}
          ariaLabel={`${ariaLabel} hours`}
          onSelectIndex={(nextH) => onChange(nextH * 60 + mins)}
        />

        <span
          aria-hidden="true"
          className="text-2xl font-bold text-foreground pb-0.5 select-none"
        >
          :
        </span>

        <WheelColumn
          count={60}
          selectedIndex={mins}
          unitSuffix={strings.logging.wheelMinutesLabel}
          ariaLabel={`${ariaLabel} minutes`}
          onSelectIndex={(nextM) => onChange(hours * 60 + nextM)}
        />
      </div>

      <span className="text-xs font-semibold text-text-muted tabular-nums">
        {formatDurationHHMM(safeTotal)}
      </span>
    </div>
  );
}
