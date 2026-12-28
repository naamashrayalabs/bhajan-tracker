import React, { useCallback, useEffect, useState } from 'react';
import { Theme } from './types';
import {
  AppLanguage,
  BHAKTI_SETTINGS_UPDATED_EVENT,
  loadAppSettings,
  ThemePreference,
  updateAppSettings,
} from './settings';
import { isSupabaseConfigured, supabase } from './supabase';
import {
  isCloudSyncEnabled,
  startCloudSyncLifecycle,
  syncWithCloud,
} from './sync';
import { SplashScreen } from './components/SplashScreen';
import { AuthScreen } from './components/AuthScreen';
import { LanguageScreen } from './components/LanguageScreen';
import { Onboarding1 } from './components/Onboarding1';
import { OnboardingFeatures } from './components/OnboardingFeatures';
import { HomeScreen } from './components/HomeScreen';

type AppStep =
  | 'splash'
  | 'auth'
  | 'language'
  | 'onboarding1'
  | 'features'
  | 'home';

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolveTheme(preference: ThemePreference, systemDark: boolean): Theme {
  if (preference === 'dark') return 'dark';
  if (preference === 'light') return 'light';
  return systemDark ? 'dark' : 'light';
}

function isOnboardingComplete(): boolean {
  try {
    return localStorage.getItem('bhakti_onboarding_complete') === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const [currentStep, setCurrentStep] = useState<AppStep>('splash');
  const [themePreference, setThemePreference] = useState<ThemePreference>(
    () => loadAppSettings().themePreference
  );
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemDark());
  const [language, setLanguage] = useState<AppLanguage>(
    () => loadAppSettings().language
  );

  const theme = resolveTheme(themePreference, systemDark);

  useEffect(() => {
    const syncFromSettings = () => {
      const latest = loadAppSettings();
      setThemePreference(latest.themePreference);
      setLanguage(latest.language);
    };

    window.addEventListener(BHAKTI_SETTINGS_UPDATED_EVENT, syncFromSettings);
    window.addEventListener('storage', syncFromSettings);

    const mediaQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    const handleMediaChange = (event: MediaQueryListEvent) => {
      setSystemDark(event.matches);
    };
    if (mediaQuery) {
      mediaQuery.addEventListener('change', handleMediaChange);
    }

    return () => {
      window.removeEventListener(
        BHAKTI_SETTINGS_UPDATED_EVENT,
        syncFromSettings
      );
      window.removeEventListener('storage', syncFromSettings);
      if (mediaQuery) {
        mediaQuery.removeEventListener('change', handleMediaChange);
      }
    };
  }, []);

  useEffect(() => {
    return startCloudSyncLifecycle();
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          if (isCloudSyncEnabled()) {
            void syncWithCloud({ savePreMergeSnapshot: true });
          }
          setCurrentStep((prev) =>
            prev === 'auth' ? (isOnboardingComplete() ? 'home' : 'language') : prev
          );
        }
      }
    );
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.lang = language;
  }, [theme, language]);

  const handleThemeToggle = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setThemePreference(next);
    updateAppSettings({ themePreference: next });
  }, [theme]);

  const handleSplashComplete = useCallback(() => {
    setCurrentStep(isOnboardingComplete() ? 'home' : 'auth');
  }, []);

  return (
    <div
      className={`@container min-h-dvh h-dvh w-full bg-background text-foreground font-sans flex flex-col overflow-hidden ${
        theme === 'dark' ? 'dark' : ''
      }`}
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <div className="flex-1 min-h-0 w-full flex flex-col overflow-y-auto overflow-x-hidden">
        {currentStep === 'splash' && (
          <SplashScreen theme={theme} onComplete={handleSplashComplete} />
        )}

        {currentStep === 'auth' && (
          <AuthScreen
            theme={theme}
            onAuthComplete={() => setCurrentStep('language')}
          />
        )}

        {currentStep === 'language' && (
          <LanguageScreen
            theme={theme}
            onNext={() => setCurrentStep('onboarding1')}
            currentTheme={theme}
            onThemeToggle={handleThemeToggle}
          />
        )}

        {currentStep === 'onboarding1' && (
          <Onboarding1
            theme={theme}
            onNext={() => setCurrentStep('features')}
            language={language}
          />
        )}

        {currentStep === 'features' && (
          <OnboardingFeatures
            theme={theme}
            onNext={() => setCurrentStep('home')}
          />
        )}

        {currentStep === 'home' && (
          <HomeScreen
            theme={theme}
            onOpenAuth={() => setCurrentStep('auth')}
          />
        )}
      </div>
    </div>
  );
}
