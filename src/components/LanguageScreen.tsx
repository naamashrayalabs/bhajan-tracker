import React, { useState } from 'react';
import { ChevronRight, Sun, Moon } from 'lucide-react';
import { Theme } from '../types';

interface LanguageScreenProps {
  theme: Theme;
  onNext: () => void;
  currentTheme: Theme;
  onThemeToggle: () => void;
}

export function LanguageScreen({
  theme,
  onNext,
  currentTheme,
  onThemeToggle,
}: LanguageScreenProps) {
  const [selectedLang, setSelectedLang] = useState<'en' | 'hi' | null>(null);

  const handleSelectLanguage = (lang: 'en' | 'hi') => {
    setSelectedLang(lang);
    setTimeout(() => {
      localStorage.setItem('bhakti_language', lang);
      onNext();
    }, 250);
  };

  const getCardClass = (lang: 'en' | 'hi') => {
    const isSelected = selectedLang === lang;
    const base =
      'w-full p-[22px] rounded-[24px] flex items-center gap-4 text-left cursor-pointer tactile-selection-card tactile-focus';
    return isSelected
      ? `${base} bg-action-bg border-border-action`
      : `${base} bg-surface hover:border-primary/40`;
  };

  const getIconBoxClass = (lang: 'en' | 'hi') => {
    const isSelected = selectedLang === lang;
    const base =
      'w-[52px] h-[52px] rounded-[18px] flex items-center justify-center shrink-0 shadow-icon transition-colors duration-[250ms]';
    return isSelected
      ? `${base} bg-action-fg/10`
      : `${base} bg-icon-tile`;
  };

  const getIconTextClass = (lang: 'en' | 'hi') => {
    const isSelected = selectedLang === lang;
    return `text-lg font-bold transition-colors duration-[250ms] ${
      isSelected ? 'text-action-fg' : 'text-foreground'
    }`;
  };

  const getTitleClass = (lang: 'en' | 'hi') => {
    const isSelected = selectedLang === lang;
    return `text-base font-semibold transition-colors duration-[250ms] ${
      isSelected ? 'text-action-fg' : 'text-foreground'
    }`;
  };

  const getSubtitleClass = (lang: 'en' | 'hi') => {
    const isSelected = selectedLang === lang;
    return `text-sm mt-0.5 transition-colors duration-[250ms] ${
      isSelected ? 'text-action-subtle' : 'text-text-muted'
    }`;
  };

  const getChevronClass = (lang: 'en' | 'hi') => {
    const isSelected = selectedLang === lang;
    return `ml-auto transition-colors duration-[250ms] ${
      isSelected ? 'text-action-subtle' : 'text-text-muted'
    }`;
  };

  return (
    <div className="h-full flex flex-col items-center justify-center bg-background p-8 gap-10 relative">
      <div className="absolute top-4 right-4 flex items-center bg-surface border border-border-subtle rounded-full p-1 gap-1 z-10">
        <button
          type="button"
          onClick={onThemeToggle}
          aria-label="Light mode"
          className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center tactile-utility tactile-focus cursor-pointer ${
            currentTheme === 'light' ? 'bg-background shadow-sm' : 'bg-transparent'
          }`}
        >
          <Sun
            size={16}
            className={currentTheme === 'light' ? 'text-primary' : 'text-text-muted'}
          />
        </button>

        <button
          type="button"
          onClick={onThemeToggle}
          aria-label="Dark mode"
          className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center tactile-utility tactile-focus cursor-pointer ${
            currentTheme === 'dark' ? 'bg-background shadow-sm' : 'bg-transparent'
          }`}
        >
          <Moon
            size={16}
            className={currentTheme === 'dark' ? 'text-primary' : 'text-text-muted'}
          />
        </button>
      </div>

      <div className="flex flex-col items-center w-full max-w-[320px]">
        <div className="w-[158px] h-[158px] flex items-center justify-center">
          <img 
            src={theme === 'light' ? "/logos/language-bubble-light.png" : "/logos/language-bubble-dark.png"} 
            alt="Language" 
            className="w-full h-full object-contain" 
          />
        </div>

        <h2 className="text-2xl font-semibold text-foreground text-center mt-5">
          Choose Your Language
        </h2>
        <p className="text-sm text-text-muted text-center mt-1">
          You can change this anytime in Settings
        </p>

        <div className="flex flex-col gap-[20px] w-full mt-8">
          <button
            type="button"
            aria-pressed={selectedLang === 'en'}
            onClick={() => handleSelectLanguage('en')}
            className={getCardClass('en')}
          >
            <div className={getIconBoxClass('en')}>
              <span className={getIconTextClass('en')}>EN</span>
            </div>
            <div className="flex flex-col">
              <span className={getTitleClass('en')}>English</span>
              <span className={getSubtitleClass('en')}>Continue in English</span>
            </div>
            <ChevronRight size={20} className={getChevronClass('en')} />
          </button>

          <button
            type="button"
            aria-pressed={selectedLang === 'hi'}
            onClick={() => handleSelectLanguage('hi')}
            className={getCardClass('hi')}
          >
            <div className={getIconBoxClass('hi')}>
              <span className={getIconTextClass('hi')}>हि</span>
            </div>
            <div className="flex flex-col">
              <span className={getTitleClass('hi')}>हिंदी</span>
              <span className={getSubtitleClass('hi')}>हिंदी में जारी रखें</span>
            </div>
            <ChevronRight size={20} className={getChevronClass('hi')} />
          </button>
        </div>
      </div>

      <div className="absolute bottom-8 left-0 right-0 text-center">
        <span className="text-xs text-text-muted/50 font-medium tracking-wide">
          Bhajan Tracker
        </span>
      </div>
    </div>
  );
}
