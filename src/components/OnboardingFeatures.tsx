import React, { useState } from 'react';
import { CheckCircle, Moon, Sparkles, Sprout, Sun } from 'lucide-react';
import { Theme } from '../types';
import { useLocalizedStrings } from '../strings';
import { loadEntries, loadTarget, saveTarget } from '../sadhana';
import {
  loadMantraEntries,
  loadMantraTarget,
  saveMantraTarget,
} from '../mantraPractice';
import {
  getSilentDefaultMantraTarget,
  getSilentDefaultNaamTarget,
  updateAppSettings,
} from '../settings';
import { markOnboardingComplete } from '../backup';

export type OnboardingFeatureId =
  | 'naamJap'
  | 'mantra'
  | 'brahmacharya'
  | 'wakeUp';

interface OnboardingFeaturesProps {
  theme: Theme;
  onNext: () => void;
}

const FEATURE_ICONS: Record<OnboardingFeatureId, React.ReactNode> = {
  naamJap: <Sparkles size={20} />,
  mantra: <Sun size={20} />,
  brahmacharya: <Sprout size={20} />,
  wakeUp: <Moon size={20} />,
};

export function OnboardingFeatures({
  theme: _theme,
  onNext,
}: OnboardingFeaturesProps) {
  const [selected, setSelected] = useState<Record<OnboardingFeatureId, boolean>>({
    naamJap: false,
    mantra: false,
    brahmacharya: false,
    wakeUp: false,
  });

  const { strings } = useLocalizedStrings();
  const copy = strings.onboardingFeatures;
  const selectedCount = Object.values(selected).filter(Boolean).length;
  const canContinue = selectedCount >= 1;

  // Numberless final-step progress fill (Language -> OS1 -> Features -> Home/Lifestyle)
  const progressPercent = '100%';

  const toggleFeature = (id: OnboardingFeatureId) => {
    setSelected((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleContinue = () => {
    if (!canContinue) return;

    updateAppSettings({
      naamJapEnabled: selected.naamJap,
      naamLogEnabled: selected.naamJap,
      naamJapMerged: true,
      mantraEnabled: selected.mantra,
      brahmacharyaEnabled: selected.brahmacharya,
      sleepWakeEnabled: selected.wakeUp,
      activeHomePractice: !selected.naamJap && selected.mantra ? 'mantra' : 'naam',
      naamTargetConfirmed: loadEntries().length > 0,
      mantraTargetConfirmed: loadMantraEntries().length > 0,
    });

    if (selected.naamJap && loadTarget() === null) {
      let level: string | null = null;
      try {
        level = localStorage.getItem('bhakti_naam_jap_level');
      } catch {
        // Ignore storage errors
      }
      saveTarget(getSilentDefaultNaamTarget(level));
    }

    if (selected.mantra && loadMantraTarget() === null) {
      saveMantraTarget(getSilentDefaultMantraTarget());
    }

    markOnboardingComplete();

    onNext();
  };

  const getCardClass = (isSelected: boolean) => {
    const base =
      'w-full shrink-0 p-3.5 @[340px]:p-[20px] rounded-[24px] flex items-center gap-3.5 text-left cursor-pointer min-h-[60px] tactile-selection-card tactile-focus';
    return isSelected
      ? `${base} bg-action-bg border-border-action`
      : `${base} bg-surface hover:border-primary/40`;
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Numberless path-aware progress bar */}
      <div className="px-6 pt-6 pb-2">
        <div className="h-1.5 w-full rounded-full overflow-hidden bg-progress-track">
          <div
            className="h-full rounded-full transition-all duration-500 motion-reduce:transition-none bg-action-bg"
            style={{ width: progressPercent }}
          />
        </div>
      </div>

      <div className="px-6 pt-3 mb-4 shrink-0">
        <h1 className="text-2xl font-semibold text-foreground tracking-tight leading-snug">
          {copy.title}
        </h1>
        <p className="text-sm text-text-muted mt-1.5 leading-relaxed">
          {copy.subtitle}
        </p>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-4 flex flex-col gap-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {copy.options.map((opt) => {
          const isSelected = selected[opt.id];
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => toggleFeature(opt.id)}
              className={getCardClass(isSelected)}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors duration-[250ms] motion-reduce:transition-none ${
                  isSelected
                    ? 'bg-action-chip text-action-fg'
                    : 'bg-surface-muted text-text-muted'
                }`}
              >
                {FEATURE_ICONS[opt.id]}
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-semibold transition-colors duration-[250ms] motion-reduce:transition-none ${
                    isSelected ? 'text-action-fg' : 'text-foreground'
                  }`}
                >
                  {opt.title}
                </p>
                <p
                  className={`text-xs mt-0.5 leading-snug transition-colors duration-[250ms] motion-reduce:transition-none ${
                    isSelected ? 'text-action-subtle' : 'text-text-muted'
                  }`}
                >
                  {opt.subtitle}
                </p>
              </div>
              <CheckCircle
                size={18}
                className={`shrink-0 transition-colors duration-[250ms] motion-reduce:transition-none ${
                  isSelected ? 'text-action-fg' : 'invisible'
                }`}
              />
            </button>
          );
        })}

        <p className="text-xs text-text-muted leading-relaxed text-center px-2 pt-1">
          {copy.privacyNote}
        </p>
      </div>

      <div className="mt-auto mx-6 mb-8 shrink-0 flex flex-col gap-2">
        {!canContinue && (
          <p className="text-[11px] font-medium text-text-muted text-center">
            {copy.validationHint}
          </p>
        )}
        <button
          type="button"
          onClick={handleContinue}
          disabled={!canContinue}
          className={`w-full min-h-[50px] py-3.5 px-6 rounded-full font-semibold text-sm tracking-wide flex items-center justify-center tactile-focus ${
            canContinue
              ? 'bg-action-bg text-action-fg tactile-primary cursor-pointer'
              : 'bg-surface-muted text-text-muted opacity-55 cursor-not-allowed pointer-events-none'
          }`}
        >
          {copy.continueButton}
        </button>
      </div>
    </div>
  );
}
