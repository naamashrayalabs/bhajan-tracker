import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { X } from 'lucide-react';
import { z } from 'zod';
import { resolveMantra } from '../mantras';
import { formatNumber } from '../sadhana';
import { STRINGS } from '../strings';

const customMantraSchema = z
  .string()
  .trim()
  .min(1, STRINGS.naamJap.customDialog.error)
  .max(200, STRINGS.naamJap.customDialog.error)
  .regex(/^[\p{L}\p{M} ]+$/u, STRINGS.naamJap.customDialog.error);

export function CustomMantraDialog({
  isOpen,
  initialValue,
  isDarkTheme,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  initialValue: string;
  isDarkTheme: boolean;
  onClose: () => void;
  onSave: (normalizedText: string) => void;
}) {
  const [draft, setDraft] = useState(initialValue);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(initialValue);
    setErrorMessage(null);
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, initialValue]);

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

  const preview = useMemo(() => resolveMantra('custom', draft), [draft]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDraft(e.target.value);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = customMantraSchema.safeParse(draft);
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? STRINGS.naamJap.customDialog.error
      );
      return;
    }

    const normalized = parsed.data.replace(/\s+/g, ' ');
    onSave(normalized);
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
                    className="font-semibold text-lg tracking-tight text-foreground"
                  >
                    {STRINGS.naamJap.customDialog.title}
                  </h2>
                  <p className="text-xs text-text-muted leading-relaxed mt-1">
                    {STRINGS.naamJap.customDialog.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label={STRINGS.naamJap.customDialog.closeAria}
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
                  {STRINGS.naamJap.customDialog.inputLabel}
                </label>
                <input
                  id="custom-mantra-input"
                  ref={inputRef}
                  type="text"
                  value={draft}
                  onChange={handleChange}
                  maxLength={200}
                  autoFocus
                  placeholder={STRINGS.naamJap.customDialog.inputPlaceholder}
                  className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-surface-recessed border border-border-subtle text-base text-foreground placeholder:text-text-muted outline-none focus:border-primary"
                />

                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="text-[11px] text-text-muted">
                    {STRINGS.naamJap.customDialog.counter(
                      formatNumber(draft.length)
                    )}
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

              {/* Live Screen Preview */}
              <div className="rounded-2xl border border-border-subtle bg-surface-recessed p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                    {STRINGS.naamJap.customDialog.previewHeading}
                  </span>
                  {!preview.isEmptyCustom && (
                    <span className="text-[11px] font-semibold text-accent-text">
                      {STRINGS.naamJap.customDialog.previewWorth(
                        formatNumber(preview.screenRepeat)
                      )}
                    </span>
                  )}
                </div>

                {preview.isEmptyCustom ? (
                  <p className="text-xs text-text-muted text-center py-2">
                    {STRINGS.naamJap.customDialog.previewEmpty}
                  </p>
                ) : (
                  <p className="font-medium text-sm text-foreground text-center leading-relaxed break-words">
                    {preview.targetText}
                  </p>
                )}
              </div>

              {/* Actions: Cancel & Set Mantra */}
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 min-h-[44px] px-4 rounded-full border border-border-subtle bg-surface-recessed text-sm font-semibold text-foreground cursor-pointer tactile-secondary tactile-focus"
                >
                  {STRINGS.naamJap.customDialog.cancelButton}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] px-4 rounded-full bg-action-bg text-action-fg text-sm font-semibold cursor-pointer tactile-primary tactile-focus"
                >
                  {STRINGS.naamJap.customDialog.setButton}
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
