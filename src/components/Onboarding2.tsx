import React, { useState } from 'react';
import { CheckCircle } from 'lucide-react';
import { Theme } from '../types';
import { STRINGS } from '../strings';

interface Onboarding2Props {
  theme: Theme;
  onNext: (level: string) => void;
  language: 'en' | 'hi';
}

export function Onboarding2({ theme, onNext, language }: Onboarding2Props) {
  const [naamJapFrequency, setNaamJapFrequency] = useState<string | null>(null);

  const handleContinue = () => {
    if (naamJapFrequency) {
      localStorage.setItem('bhakti_naam_jap_level', naamJapFrequency);
      onNext(naamJapFrequency);
    }
  };

  const isEnabled = Boolean(naamJapFrequency);

  const getCardClass = (isSelected: boolean) => {
    const base =
      'w-full p-[22px] rounded-[24px] border-b-[6px] shadow-tactile flex items-center justify-between cursor-pointer transition-all duration-[250ms] ease-in-out active:translate-y-[4px] active:border-b-[2px] active:scale-[0.985] min-h-[56px]';
    return isSelected
      ? `${base} bg-action-bg border-border-action`
      : `${base} bg-surface border-border-tactile active:border-primary`;
  };

  const getTitleClass = (isSelected: boolean) =>
    `text-sm font-semibold transition-colors duration-[250ms] ${
      isSelected ? 'text-action-fg' : 'text-foreground'
    }`;

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="px-6 pt-4 pb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-text-muted uppercase tracking-widest">
          {STRINGS.onboarding2.stepLabel}
        </span>
        <div />
      </div>

      <div className="mx-6 mb-6 h-1.5 w-full max-w-[calc(100%-3rem)] rounded-full overflow-hidden bg-progress-track">
        <div
          className="h-full rounded-full transition-all duration-500 bg-action-bg"
          style={{ width: '66.66%' }}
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
              <div
                key={opt.value}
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
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-auto mx-6 mb-8 shrink-0">
        <button
          onClick={handleContinue}
          disabled={!isEnabled}
          className={`w-full py-4 rounded-full font-semibold text-[15px] min-h-[56px] transition-all duration-200 uppercase tracking-wide flex items-center justify-center ${
            !isEnabled
              ? 'bg-surface-muted text-text-muted cursor-not-allowed pointer-events-none'
              : 'bg-action-bg text-action-fg active:scale-[0.98] shadow-action cursor-pointer'
          }`}
        >
          {STRINGS.onboarding2.continueButton}
        </button>
      </div>
    </div>
  );
}
