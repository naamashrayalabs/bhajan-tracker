import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import {
  getAllMantras,
  getEffectiveNaamWeight,
  resolveMantra,
} from '../mantras';
import { formatNumber } from '../sadhana';
import { AppSettings } from '../settings';
import { useLocalizedStrings } from '../strings';
import { CustomMantraDialog } from './CustomMantraDialog';

interface NaamSelectorControlProps {
  selectedMantraId: string;
  customText: string;
  appSettings: AppSettings;
  showFallbackWeightOptions?: boolean;
  onSelectMantra: (mantraId: string) => void;
  onSaveCustomMantra: (normalizedText: string, weight: number) => void;
  onSetPresetWeightMode: (
    mantraId: string,
    choice: '1' | 'prescribed' | '16'
  ) => void;
}

export function NaamSelectorControl({
  selectedMantraId,
  customText,
  appSettings,
  showFallbackWeightOptions = false,
  onSelectMantra,
  onSaveCustomMantra,
  onSetPresetWeightMode,
}: NaamSelectorControlProps) {
  const { locale, strings } = useLocalizedStrings();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isMantraOpen, setIsMantraOpen] = useState(false);
  const [isCustomDialogOpen, setIsCustomDialogOpen] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(false);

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

  const handleOptionClick = (mantraId: string) => {
    if (mantraId === 'custom') {
      setIsMantraOpen(false);
      setIsDarkTheme(Boolean(containerRef.current?.closest('.dark')));
      setIsCustomDialogOpen(true);
      return;
    }
    setIsMantraOpen(false);
    onSelectMantra(mantraId);
  };

  return (
    <div ref={containerRef} className="relative">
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
            className="mt-2 max-h-[260px] overflow-y-auto rounded-2xl border border-border-subtle bg-surface shadow-card p-1.5 flex flex-col gap-1 z-20"
          >
            {mantras.map((mantra) => {
              const isSelected = mantra.id === selectedMantraId;
              const displayLabel =
                mantra.id === 'custom' && !mantra.isEmptyCustom
                  ? `${mantra.name}: ${mantra.singleNaamText}`
                  : mantra.name;
              const optionWeight = getEffectiveNaamWeight(mantra, appSettings);
              const showWeightChip =
                mantra.prescribedNaamPerCompletion > 1 ||
                optionWeight > 1;
              return (
                <button
                  key={mantra.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleOptionClick(mantra.id)}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-sm transition-colors cursor-pointer active:opacity-80 tactile-focus ${
                    isSelected
                      ? 'bg-primary/12 text-primary font-semibold'
                      : 'text-foreground hover:bg-surface-muted/60'
                  }`}
                >
                  <span className="truncate min-w-0 flex-1">{displayLabel}</span>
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

      {/* Per-Preset 1x vs Prescribed (or 1 vs 16 in Target Selection) Weight Toggle */}
      {(selectedMantra.prescribedNaamPerCompletion > 1 ||
        (showFallbackWeightOptions && selectedMantra.id !== 'custom')) && (
        <div className="mt-2 rounded-2xl border border-border-subtle bg-surface-recessed px-3.5 py-2 flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-medium text-text-muted">
            {strings.naamJap.weightPerChantLabel}
          </span>
          <div
            role="group"
            aria-label={strings.naamJap.weightChoiceAria}
            className="flex items-center gap-1.5"
          >
            {(selectedMantra.prescribedNaamPerCompletion > 1
              ? [
                  { key: '1' as const, value: 1 },
                  {
                    key: 'prescribed' as const,
                    value: selectedMantra.prescribedNaamPerCompletion,
                  },
                ]
              : [
                  { key: '1' as const, value: 1 },
                  { key: '16' as const, value: 16 },
                ]
            ).map((opt) => {
              const isOptionSelected =
                opt.key === '1' ? activeWeight === 1 : activeWeight > 1;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={isOptionSelected}
                  onClick={() => onSetPresetWeightMode(selectedMantra.id, opt.key)}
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
              setIsDarkTheme(Boolean(containerRef.current?.closest('.dark')));
              setIsCustomDialogOpen(true);
            }}
            className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold bg-surface border border-border-subtle text-foreground cursor-pointer tactile-secondary tactile-focus"
          >
            {strings.naamJap.customEditButton}
          </button>
        </div>
      )}

      <CustomMantraDialog
        isOpen={isCustomDialogOpen}
        initialValue={customText}
        initialWeight={appSettings.customMantraWeight}
        isDarkTheme={isDarkTheme}
        onClose={() => setIsCustomDialogOpen(false)}
        onSave={(normalizedText, weight) => {
          setIsCustomDialogOpen(false);
          onSaveCustomMantra(normalizedText, weight);
        }}
      />
    </div>
  );
}
