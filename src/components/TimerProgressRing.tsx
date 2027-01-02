import React, { useEffect, useRef } from 'react';
import { TimerSession } from '../types';
import { remainingMs } from '../timer';

const VIEWBOX_SIZE = 200;
const CENTER = VIEWBOX_SIZE / 2;
const RING_RADIUS = 95;
const STROKE_WIDTH = 5;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface TimerProgressRingProps {
  /** Normalized remaining progress in [0, 1]. 0 renders only the quiet base track. */
  progress: number;
  /** Optional active countdown session for continuous 60fps ring draining without React re-renders. */
  session?: TimerSession | null;
}

export const TimerProgressRing = React.memo(function TimerProgressRing({
  progress,
  session,
}: TimerProgressRingProps) {
  const safeProgress = Math.max(0, Math.min(1, progress));
  const initialDashOffset = -CIRCUMFERENCE * (1 - safeProgress);
  const arcRef = useRef<SVGCircleElement | null>(null);

  const isRunningCountdown = Boolean(
    session &&
      session.mode === 'countdown' &&
      session.pausedAt === null &&
      session.targetMs &&
      session.targetMs > 0 &&
      safeProgress > 0
  );

  useEffect(() => {
    const arcEl = arcRef.current;
    if (!arcEl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!isRunningCountdown || !session || !session.targetMs || prefersReducedMotion) {
      arcEl.setAttribute('stroke-dashoffset', String(initialDashOffset));
      arcEl.style.opacity = safeProgress > 0 ? '1' : '0';
      return;
    }
  }, [isRunningCountdown, session, initialDashOffset, safeProgress]);

  useEffect(() => {
    const arcEl = arcRef.current;
    if (!arcEl || !isRunningCountdown || !session || !session.targetMs) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) return;

    const totalMs = session.targetMs;
    let rafId: number | null = null;

    const tick = () => {
      const rem = remainingMs(session, Date.now());
      const frac = Math.max(0, Math.min(1, rem / totalMs));
      const offset = -CIRCUMFERENCE * (1 - frac);
      arcEl.setAttribute('stroke-dashoffset', String(offset));

      if (frac > 0) {
        arcEl.style.opacity = '1';
        rafId = requestAnimationFrame(tick);
      } else {
        arcEl.style.opacity = '0';
        rafId = null;
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isRunningCountdown, session]);

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full select-none"
    >
      {/* Quiet Base Track */}
      <circle
        cx={CENTER}
        cy={CENTER}
        r={RING_RADIUS}
        fill="none"
        stroke="var(--progress-track)"
        strokeWidth={STROKE_WIDTH}
      />

      {/* Active Countdown Arc (drains smoothly clockwise from 12 o'clock) */}
      {safeProgress > 0 && (
        <circle
          ref={arcRef}
          cx={CENTER}
          cy={CENTER}
          r={RING_RADIUS}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={STROKE_WIDTH}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          transform={`rotate(-90 ${CENTER} ${CENTER})`}
          className="motion-reduce:transition-none"
        />
      )}
    </svg>
  );
});
