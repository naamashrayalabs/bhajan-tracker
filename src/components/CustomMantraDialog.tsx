import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { X } from 'lucide-react';
import { z } from 'zod';
import { resolveMantra } from '../mantras';
import { formatNumber } from '../sadhana';
import { useLocalizedStrings } from '../strings';

const CUSTOM_WEIGHT_QUICK_OPTIONS = [1, 2, 3, 8, 16] as const;

export function CustomMantraDialog({
  isOpen,
  initialValue,
  initialWeight = 1,
  isDarkTheme,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  initialValue: string;
  initialWeight?: number;
  isDarkTheme: boolean;
  onClose: () => void;
  onSave: (normalizedText: string, weight: number) => void;
}) {
  const { locale, strings } = useLocalizedStrings();
  const dialogCopy = strings.naamJap.customDialog;
  const customMantraSchema = useMemo(
    () =>
      z
        .string()
        .trim()
        .min(1, dialogCopy.error)
        .max(200, dialogCopy.error)
        .regex(/^[\p{L}\p{M} ]+$/u, dialogCopy.error),
    [dialogCopy.error]
  );
  const customWeightSchema = useMemo(
    () =>
      z.coerce
        .number()
        .int(dialogCopy.weightError)
        .min(1, dialogCopy.weightError)
        .max(108, dialogCopy.weightError),
    [dialogCopy.weightError]
  );
  const [draft, setDraft] = useState(initialValue);
  const [weightInput, setWeightInput] = useState(String(initialWeight));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [weightError, setWeightError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(initialValue);
    setWeightInput(
      String(Math.min(108, Math.max(1, Math.round(initialWeight || 1))))
    );
    setErrorMessage(null);
    setWeightError(null);
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, initialValue, initialWeight]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const preview = useMemo(
    () => resolveMantra('custom', draft, locale),
    [draft, locale]
  );

  const parsedPreviewWeight = useMemo(() => {
    const res = customWeightSchema.safeParse(weightInput.trim() === '' ? '0' : weightInput);
    return res.success ? res.data : 1;
  }, [weightInput, customWeightSchema]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDraft(e.target.value);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleWeightInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/[^0-9]/g, '');
    setWeightInput(cleaned);
    if (weightError) {
      setWeightError(null);
    }
  };

  const handleSelectQuickWeight = (w: number) => {
    setWeightInput(String(w));
    if (weightError) {
      setWeightError(null);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsedText = customMantraSchema.safeParse(draft);
    const parsedWeight = customWeightSchema.safeParse(
      weightInput.trim() === '' ? '0' : weightInput
    );

    if (!parsedText.success) {
      setErrorMessage(
        parsedText.error.issues[0]?.message ?? dialogCopy.error
      );
    }
    if (!parsedWeight.success) {
      setWeightError(
        parsedWeight.error.issues[0]?.message ?? dialogCopy.weightError
      );
    }
    if (!parsedText.success || !parsedWeight.success) {
      return;
    }

    const normalized = parsedText.data.replace(/\s+/g, ' ');
    onSave(normalized, parsedWeight.data);
  };

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <MotionConfig reducedMotion="user">
    <AnimatePresence>
      {isOpen && (
        <div className={isDarkTheme ? 'dark' : ''}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end justify-center"
          >
            <motion.form
              role="dialog"
              aria-modal="true"
              aria-labelledby="custom-mantra-dialog-title"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmit}
              className="w-full max-w-[375px] max-h-[90dvh] overflow-y-auto bg-surface rounded-t-[28px] border-t border-border-subtle p-6 pb-8 flex flex-col gap-4 shadow-card"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    id="custom-mantra-dialog-title"
                    className="font-semibold text-lg tracking-tight text-foreground leading-snug"
                  >
                    {dialogCopy.title}
                  </h2>
                  <p className="text-xs text-text-muted leading-relaxed mt-1">
                    {dialogCopy.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label={dialogCopy.closeAria}
                  className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 rounded-full text-text-muted hover:text-foreground flex items-center justify-center cursor-pointer shrink-0 tactile-utility tactile-focus"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Input & Counter */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="custom-mantra-input"
                  className="sr-only"
                >
                  {dialogCopy.inputLabel}
                </label>
                <input
                  id="custom-mantra-input"
                  ref={inputRef}
                  type="text"
                  value={draft}
                  onChange={handleChange}
                  maxLength={200}
                  autoFocus
                  placeholder={dialogCopy.inputPlaceholder}
                  className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-surface-recessed border border-border-subtle text-base text-foreground placeholder:text-text-muted outline-none focus:border-primary"
                />

                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="text-[11px] text-text-muted">
                    {dialogCopy.counter(formatNumber(draft.length))}
                  </span>
                </div>

                {errorMessage && (
                  <p
                    role="alert"
                    className="text-xs text-typing-mismatch bg-typing-mismatch-bg px-3 py-2 rounded-xl border border-border-subtle"
                  >
                    {errorMessage}
                  </p>
                )}
              </div>

              {/* Naam per completion (1..108) */}
              <div className="rounded-2xl border border-border-subtle bg-surface-recessed p-3.5 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="custom-mantra-weight-input"
                    className="text-xs font-semibold text-foreground"
                  >
                    {dialogCopy.weightLabel}
                  </label>
                  <input
                    id="custom-mantra-weight-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={3}
                    value={weightInput}
                    onChange={handleWeightInputChange}
                    aria-label={dialogCopy.weightInputAria}
                    className="w-20 min-h-[44px] px-2.5 py-1.5 rounded-xl bg-surface border border-border-subtle text-center text-sm font-semibold text-foreground tabular-nums outline-none focus:border-primary"
                  />
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {CUSTOM_WEIGHT_QUICK_OPTIONS.map((opt) => {
                    const isActive = weightInput === String(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSelectQuickWeight(opt)}
                        className={`min-h-[44px] min-w-[44px] px-3 rounded-xl text-xs font-semibold border tabular-nums cursor-pointer tactile-secondary tactile-focus ${
                          isActive
                            ? 'bg-action-bg text-action-fg border-border-action'
                            : 'bg-surface text-foreground border-border-subtle'
                        }`}
                      >
                        {formatNumber(opt)}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-text-muted leading-snug">
                  {dialogCopy.weightHint}
                </p>

                {weightError && (
                  <p
                    role="alert"
                    className="text-xs text-typing-mismatch bg-typing-mismatch-bg px-3 py-2 rounded-xl border border-border-subtle"
                  >
                    {weightError}
                  </p>
                )}
              </div>

              {/* Live Screen Preview */}
              <div className="rounded-2xl border border-border-subtle bg-surface-recessed p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                    {dialogCopy.previewHeading}
                  </span>
                  {!preview.isEmptyCustom && (
                    <span className="text-[11px] font-semibold text-accent-text">
                      {parsedPreviewWeight > 1
                        ? dialogCopy.previewWeightedWorth(
                            formatNumber(preview.screenRepeat),
                            formatNumber(preview.screenRepeat * parsedPreviewWeight),
                            preview.screenRepeat === 1
                          )
                        : dialogCopy.previewWorth(
                            formatNumber(preview.screenRepeat)
                          )}
                    </span>
                  )}
                </div>

                {preview.isEmptyCustom ? (
                  <p className="text-xs text-text-muted text-center py-2">
                    {dialogCopy.previewEmpty}
                  </p>
                ) : (
                  <p className="font-medium text-sm text-foreground text-center leading-relaxed break-words">
                    {preview.targetText}
                  </p>
                )}
              </div>

              {/* Actions: Cancel & Set Naam */}
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 min-h-[44px] px-4 rounded-full border border-border-subtle bg-surface-recessed text-sm font-semibold text-foreground cursor-pointer tactile-secondary tactile-focus"
                >
                  {dialogCopy.cancelButton}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] px-4 rounded-full bg-action-bg text-action-fg text-sm font-semibold cursor-pointer tactile-primary tactile-focus"
                >
                  {dialogCopy.setButton}
                </button>
              </div>
            </motion.form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
    </MotionConfig>,
    document.body
  );
}
