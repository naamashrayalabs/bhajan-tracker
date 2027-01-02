import React, { useCallback, useEffect, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Theme } from './types';
import {
  AppLanguage,
  BHAKTI_SETTINGS_UPDATED_EVENT,
  hasPersistedLanguagePreference,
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

const AUTH_CALLBACK_PREFIX = 'com.naamashrayalabs.bhajantracker://login-callback';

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

function hasExistingGuestDataOrOnboarding(): boolean {
  if (isOnboardingComplete()) return true;
  try {
    const keys = [
      'bhakti_selected_guru',
      'bhakti_entries',
      'bhakti_mantra_entries',
      'bhakti_target',
      'bhakti_target_history',
      'bhakti_brahmacharya_dates',
      'bhakti_wakeup_entries',
      'bhakti_naam_jap_level',
    ];
    return keys.some((key) => {
      const value = localStorage.getItem(key);
      return Boolean(value && value !== '[]' && value !== '{}');
    });
  } catch {
    return false;
  }
}

function markOnboardingComplete(): void {
  try {
    localStorage.setItem('bhakti_onboarding_complete', 'true');
  } catch {
    // Ignore storage errors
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
    if (!Capacitor.isNativePlatform() || !isSupabaseConfigured || !supabase) {
      return;
    }

    const client = supabase;
    let isCancelled = false;
    const listenerPromise = CapacitorApp.addListener(
      'appUrlOpen',
      async ({ url }) => {
        if (isCancelled || !url.startsWith(AUTH_CALLBACK_PREFIX)) return;

        try {
          const parsed = new URL(url);
          const code = parsed.searchParams.get('code');
          if (code) {
            const { error } = await client.auth.exchangeCodeForSession(code);
            if (error) {
              console.error(
                'Supabase OAuth code exchange failed:',
                error.message
              );
            }
            return;
          }

          const rawHash = parsed.hash.startsWith('#')
            ? parsed.hash.slice(1)
            : parsed.hash;
          const hashParams = new URLSearchParams(rawHash);
          const access_token = hashParams.get('access_token');
          const refresh_token = hashParams.get('refresh_token');

          if (access_token && refresh_token) {
            const { error } = await client.auth.setSession({
              access_token,
              refresh_token,
            });
            if (error) {
              console.error(
                'Supabase OAuth session restore failed:',
                error.message
              );
            }
          }
        } catch (err) {
          console.error('Failed to parse OAuth callback URL:', err);
        }
      }
    );

    return () => {
      isCancelled = true;
      void listenerPromise.then((handle) => handle.remove());
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          if (isCloudSyncEnabled()) {
            void syncWithCloud({ savePreMergeSnapshot: true });
          }
          setCurrentStep((prev) => {
            if (prev !== 'auth') return prev;
            if (hasExistingGuestDataOrOnboarding()) {
              markOnboardingComplete();
              return 'home';
            }
            return 'onboarding1';
          });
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
    if (isOnboardingComplete()) {
      setCurrentStep('home');
      return;
    }
    setCurrentStep(hasPersistedLanguagePreference() ? 'auth' : 'language');
  }, []);

  return (
    <div
      className={`@container min-h-dvh h-dvh w-full bg-background text-foreground font-sans flex flex-col overflow-hidden ${theme === 'dark' ? 'dark' : ''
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
            onAuthComplete={() => {
              if (hasExistingGuestDataOrOnboarding()) {
                markOnboardingComplete();
                setCurrentStep('home');
              } else {
                setCurrentStep('onboarding1');
              }
            }}
          />
        )}

        {currentStep === 'language' && (
          <LanguageScreen
            theme={theme}
            onNext={() => setCurrentStep('auth')}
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