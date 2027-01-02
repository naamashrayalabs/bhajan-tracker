import React, { useState } from 'react';
import { CheckCircle } from 'lucide-react';
import { Theme } from '../types';
import { STRINGS } from '../strings';
import { loadTarget, saveTarget } from '../sadhana';
import { getSilentDefaultNaamTarget, loadAppSettings } from '../settings';
import { markOnboardingComplete, saveNaamJapLevel } from '../backup';

interface Onboarding2Props {
  theme: Theme;
  onNext: (level: string) => void;
  language: 'en' | 'hi';
}

export function Onboarding2({ theme, onNext, language }: Onboarding2Props) {
  const [naamJapFrequency, setNaamJapFrequency] = useState<string | null>(null);

  const handleContinue = () => {
    if (naamJapFrequency) {
      saveNaamJapLevel(naamJapFrequency);
      const currentSettings = loadAppSettings();
      if (loadTarget() === null || !currentSettings.naamTargetConfirmed) {
        saveTarget(getSilentDefaultNaamTarget(naamJapFrequency));
      }
      markOnboardingComplete();
      onNext(naamJapFrequency);
    }
  };

  const isEnabled = Boolean(naamJapFrequency);

  const getCardClass = (isSelected: boolean) => {
    const base =
      'w-full p-[22px] rounded-[24px] flex items-center justify-between text-left cursor-pointer min-h-[56px] tactile-selection-card tactile-focus';
    return isSelected
      ? `${base} bg-action-bg border-border-action`
      : `${base} bg-surface hover:border-primary/40`;
  };

  const getTitleClass = (isSelected: boolean) =>
    `text-sm font-semibold transition-colors duration-[250ms] ${
      isSelected ? 'text-action-fg' : 'text-foreground'
    }`;

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="mx-6 mt-5 mb-6 h-1.5 w-full max-w-[calc(100%-3rem)] rounded-full overflow-hidden bg-progress-track">
        <div
          className="h-full rounded-full transition-all duration-500 motion-reduce:transition-none bg-action-bg"
          style={{ width: '100%' }}
        />
      </div>

      <div className="px-6 mb-8">
        <h1 className="text-2xl font-semibold text-foreground tracking-tight leading-tight">
          {STRINGS.onboarding2.title}
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto pb-4">
        <h2 className="px-6 mb-3 text-base font-semibold text-foreground">
          {STRINGS.onboarding2.question}
        </h2>
        <div className="px-6 mb-8 flex flex-col gap-3">
          {STRINGS.onboarding2.options.map((opt) => {
            const isSelected = naamJapFrequency === opt.value;
            return (
              <button
                type="button"
                key={opt.value}
                aria-pressed={isSelected}
                onClick={() => setNaamJapFrequency(opt.value)}
                className={getCardClass(isSelected)}
              >
                <span className={getTitleClass(isSelected)}>{opt.label}</span>
                <CheckCircle
                  size={18}
                  className={`transition-colors duration-[250ms] ${
                    isSelected ? 'text-action-fg' : 'invisible'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-auto mx-6 mb-8 shrink-0">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!isEnabled}
          className={`w-full py-4 rounded-full font-semibold text-[15px] min-h-[56px] uppercase tracking-wide flex items-center justify-center tactile-primary tactile-focus ${
            !isEnabled
              ? 'bg-surface-muted text-text-muted cursor-not-allowed pointer-events-none'
              : 'bg-action-bg text-action-fg cursor-pointer'
          }`}
        >
          {STRINGS.onboarding2.continueButton}
        </button>
      </div>
    </div>
  );
}
