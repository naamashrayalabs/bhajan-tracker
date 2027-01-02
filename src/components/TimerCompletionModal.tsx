import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Calculator, Hourglass, Minus, Plus, X } from 'lucide-react';
import { formatNumber, maalaToNaam, naamToMaala } from '../sadhana';
import { useLocalizedStrings } from '../strings';

export type TimerCompletionMethod = 'maala' | 'counter';

export interface TimerCompletionPayload {
  elapsedMs: number;
  minutes: number;
  startDate: string;
}

interface TimerCompletionModalProps {
  session: TimerCompletionPayload;
  naamPerChant?: number;
  onClose: () => void;
  onSave: (method: TimerCompletionMethod, count: number) => void;
}

function LotusGlyph({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 4.5C10.2 7.4 9.5 10 9.5 12.2c0 2.1 1.1 3.8 2.5 4.8 1.4-1 2.5-2.7 2.5-4.8 0-2.2-.7-4.8-2.5-7.7Z" />
      <path d="M9.6 15.8C7.4 15 5.4 12.8 4.8 9.7c2.4.3 4.3 1.4 5.4 3.2" />
      <path d="M14.4 15.8c2.2-.8 4.2-3 4.8-6.1-2.4.3-4.3 1.4-5.4 3.2" />
      <path d="M6.5 17.5c1.8.8 3.6 1 5.5 1s3.7-.2 5.5-1" />
    </svg>
  );
}

function MiniRosaryIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="10" r="6.5" strokeDasharray="2.5 2.5" />
      <path d="M12 16.5v4" />
      <path d="M10.2 20.5h3.6" />
    </svg>
  );
}

export function formatCompletedElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hours > 0) {
    if (mins > 0) return `${hours} hr ${mins} min`;
    return `${hours} hr`;
  }
  if (mins > 0 && secs > 0) return `${mins} min ${secs} sec`;
  if (mins > 0) return `${mins} min`;
  return `${secs} sec`;
}

export function TimerCompletionModal({
  session,
  naamPerChant = 1,
  onClose,
  onSave,
}: TimerCompletionModalProps) {
  const safeWeight =
    Number.isFinite(naamPerChant) && naamPerChant > 1
      ? Math.min(108, Math.round(naamPerChant))
      : 1;
  const [method, setMethod] = useState<TimerCompletionMethod>('maala');
  const [maalaStr, setMaalaStr] = useState('1');
  const [counterStr, setCounterStr] = useState('108');

  const currentStr = method === 'maala' ? maalaStr : counterStr;
  const currentNum = Math.max(0, parseInt(currentStr, 10) || 0);
  const stepSize = method === 'maala' ? 1 : 10;

  const setCurrentCount = (nextVal: number) => {
    const clamped = Math.max(0, nextVal);
    if (method === 'maala') {
      setMaalaStr(String(clamped));
    } else {
      setCounterStr(String(clamped));
    }
  };

  const handleStep = (delta: 1 | -1) => {
    setCurrentCount(currentNum + delta * stepSize);
  };

  const { strings } = useLocalizedStrings();
  const copy = strings.naamJap.timer.completionModal;
  const durationDisplay = formatCompletedElapsed(session.elapsedMs);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={copy.title}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ type: 'spring', damping: 28, stiffness: 280 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[340px] rounded-[28px] border border-border-subtle bg-surface shadow-card p-5 flex flex-col gap-4 max-h-[92%] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* A. Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            {copy.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeAria}
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer tactile-utility tactile-focus"
          >
            <X size={20} />
          </button>
        </div>

        {/* B. Completed Duration */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center justify-center gap-2.5 mb-3">
            <div className="flex flex-col gap-1.5 items-end" aria-hidden="true">
              <span className="w-2.5 h-0.5 rounded-full bg-secondary/75 rotate-12" />
              <span className="w-3 h-0.5 rounded-full bg-secondary/75" />
              <span className="w-2.5 h-0.5 rounded-full bg-secondary/75 -rotate-12" />
            </div>

            <div className="w-16 h-16 rounded-full bg-secondary/25 text-foreground flex items-center justify-center shrink-0">
              <Hourglass size={28} strokeWidth={1.9} />
            </div>

            <div className="flex flex-col gap-1.5 items-start" aria-hidden="true">
              <span className="w-2.5 h-0.5 rounded-full bg-secondary/75 -rotate-12" />
              <span className="w-3 h-0.5 rounded-full bg-secondary/75" />
              <span className="w-2.5 h-0.5 rounded-full bg-secondary/75 rotate-12" />
            </div>
          </div>

          <div className="text-[28px] leading-tight font-bold tracking-tight text-foreground tabular-nums">
            {durationDisplay}
          </div>
          <p className="text-sm font-medium text-text-muted mt-0.5">
            {copy.subtitle}
          </p>

          {/* Delicate Divider with Central Lotus */}
          <div className="w-full flex items-center justify-center gap-3 mt-3">
            <span className="h-px flex-1 max-w-[72px] bg-secondary/50" />
            <LotusGlyph className="w-5 h-5 text-secondary shrink-0" />
            <span className="h-px flex-1 max-w-[72px] bg-secondary/50" />
          </div>
        </div>

        {/* C. Naam Completed Panel */}
        <div className="rounded-2xl bg-secondary/15 border border-border-subtle p-3.5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-foreground">
            <LotusGlyph className="w-5 h-5 text-foreground shrink-0" />
            <span className="text-sm font-semibold">{copy.naamCompletedLabel}</span>
          </div>

          {/* Segmented Control: Maala | Counter */}
          <div className="flex p-1 rounded-full bg-surface border border-border-subtle gap-1">
            {(['maala', 'counter'] as TimerCompletionMethod[]).map((tab) => {
              const isSelected = method === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setMethod(tab)}
                  className={`relative flex-1 min-h-[40px] py-1.5 px-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer tactile-focus transition-colors ${
                    isSelected
                      ? 'text-foreground'
                      : 'text-text-muted hover:text-foreground'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="timer-completion-method-pill"
                      transition={{ type: 'spring', damping: 26, stiffness: 320 }}
                      className="absolute inset-0 rounded-full bg-secondary/45"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {tab === 'maala' ? (
                      <MiniRosaryIcon className="w-3.5 h-3.5" />
                    ) : (
                      <Calculator size={14} />
                    )}
                    <span>{tab === 'maala' ? copy.maalaTab : copy.counterTab}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Stepper Row */}
          <div className="rounded-2xl bg-surface border border-border-subtle px-3 py-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              disabled={currentNum <= 0}
              aria-label={copy.decreaseAria}
              className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-secondary/30 text-foreground flex items-center justify-center shrink-0 tactile-focus ${
                currentNum > 0
                  ? 'tactile-stepper cursor-pointer'
                  : 'opacity-40 cursor-not-allowed'
              }`}
            >
              <Minus size={18} />
            </button>

            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={currentStr}
              onChange={(e) => {
                const digits = e.target.value.replace(/[^0-9]/g, '');
                if (method === 'maala') {
                  setMaalaStr(digits);
                } else {
                  setCounterStr(digits);
                }
              }}
              aria-label={copy.naamCompletedLabel}
              className="w-24 text-center bg-transparent text-3xl font-bold tracking-tight text-foreground outline-none tabular-nums"
            />

            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label={copy.increaseAria}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-secondary/30 text-foreground flex items-center justify-center shrink-0 tactile-stepper tactile-focus cursor-pointer"
            >
              <Plus size={18} />
            </button>
          </div>

          <p className="text-center text-xs font-medium text-text-muted -mt-1 tabular-nums">
            {method === 'maala'
              ? safeWeight > 1 && currentNum > 0
                ? strings.onboarding3.conversionWeightedMaala(
                    formatNumber(currentNum),
                    formatNumber(maalaToNaam(currentNum)),
                    formatNumber(safeWeight),
                    formatNumber(maalaToNaam(currentNum) * safeWeight),
                    currentNum === 1,
                    strings.home.unitNames.naam
                  )
                : copy.maalaCaption(formatNumber(maalaToNaam(currentNum)))
              : safeWeight > 1 && currentNum > 0
                ? strings.onboarding3.conversionWeightedCounter(
                    formatNumber(currentNum),
                    formatNumber(safeWeight),
                    formatNumber(currentNum * safeWeight),
                    formatNumber(naamToMaala(currentNum)),
                    naamToMaala(currentNum) === 1,
                    strings.home.unitNames.naam,
                    currentNum === 1
                  )
                : copy.counterCaption}
          </p>
        </div>

        {/* D. Primary & Quiet Skip Actions */}
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => onSave(method, currentNum)}
            className="w-full min-h-[48px] py-3 px-6 rounded-full bg-action-bg text-action-fg text-sm font-semibold tactile-primary tactile-focus cursor-pointer flex items-center justify-center"
          >
            {copy.saveButton}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] py-2 px-4 rounded-full text-xs font-medium text-text-muted hover:text-foreground tactile-utility tactile-focus cursor-pointer flex items-center justify-center"
          >
            {copy.skipButton}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
