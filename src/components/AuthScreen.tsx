import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mail } from 'lucide-react';
import { Theme } from '../types';
import { updateAppSettings } from '../settings';
import { useLocalizedStrings } from '../strings';
import { BrandTitle } from './BrandTitle';
import {
  isSupabaseConfigured,
  resetPasswordForEmail,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../supabase';

interface AuthScreenProps {
  theme: Theme;
  onAuthComplete: () => void;
}

type EmailMode = 'signin' | 'signup' | 'reset';

const PRIVACY_POLICY_URL = 'https://www.bhajantracker.com/privacy';
const TERMS_OF_USE_URL = 'https://www.bhajantracker.com/terms';

export function AuthScreen({ theme, onAuthComplete }: AuthScreenProps) {
  const { locale, strings } = useLocalizedStrings();
  const copy = strings.auth;
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailMode, setEmailMode] = useState<EmailMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const baseButtonClass =
    'w-full py-4 rounded-[24px] border-b-[6px] shadow-tactile font-semibold text-[15px] flex items-center justify-center gap-3 min-h-[56px] transition-all duration-[250ms] ease-in-out active:translate-y-[4px] active:border-b-[2px] active:scale-[0.985] cursor-pointer';

  const getGoogleButtonClass = () =>
    `${baseButtonClass} bg-surface text-foreground border-border-tactile`;

  const getEmailButtonClass = () =>
    `${baseButtonClass} bg-foreground/[0.06] text-foreground border-border-tactile`;

  const handleGoogle = async () => {
    if (!isSupabaseConfigured) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setBusy(true);
    const { error } = await signInWithGoogle();
    setBusy(false);
    if (error) {
      setErrorMessage(error.message);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) return;
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage(copy.enterEmailError);
      return;
    }

    setBusy(true);
    if (emailMode === 'reset') {
      const { error } = await resetPasswordForEmail(trimmedEmail);
      setBusy(false);
      if (error) {
        setErrorMessage(error.message);
      } else {
        setStatusMessage(copy.resetEmailSent);
      }
      return;
    }

    if (password.length < 6) {
      setBusy(false);
      setErrorMessage(copy.passwordLengthError);
      return;
    }

    if (emailMode === 'signup') {
      const signupRes = await signUpWithEmail(trimmedEmail, password);
      setBusy(false);
      if (signupRes.error) {
        setErrorMessage(signupRes.error.message);
        return;
      }
      if ('data' in signupRes && signupRes.data?.session) {
        onAuthComplete();
        return;
      }
      setStatusMessage(copy.signupCheckInbox);
      return;
    }

    const signinRes = await signInWithEmail(trimmedEmail, password);
    setBusy(false);
    if (signinRes.error) {
      setErrorMessage(signinRes.error.message);
      return;
    }
    onAuthComplete();
  };

  const handleLegalLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    url: string
  ) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      e.preventDefault();
      setErrorMessage(null);
      setStatusMessage(copy.offlineLegalMessage);
      return;
    }
    try {
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (opened) {
        e.preventDefault();
      }
    } catch {
      e.preventDefault();
      setErrorMessage(null);
      setStatusMessage(copy.offlineLegalMessage);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="h-full flex flex-col bg-background w-full px-6 overflow-y-auto relative"
    >
      {/* Compact Language Toggle */}
      <div className="pt-4 flex justify-end shrink-0">
        <div
          role="group"
          aria-label={copy.languageToggleAria}
          className="inline-flex items-center rounded-full border border-border-subtle bg-surface px-1 py-0.5 text-xs"
        >
          <button
            type="button"
            aria-pressed={locale === 'en'}
            onClick={() => updateAppSettings({ language: 'en' })}
            className={`min-h-[36px] px-2.5 rounded-full cursor-pointer transition-colors tactile-focus ${
              locale === 'en'
                ? 'font-semibold text-foreground bg-surface-muted'
                : 'font-medium text-text-muted hover:text-foreground'
            }`}
          >
            English
          </button>
          <span className="text-text-muted/50 px-0.5 select-none" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            aria-pressed={locale === 'hi'}
            onClick={() => updateAppSettings({ language: 'hi' })}
            className={`min-h-[36px] px-2.5 rounded-full cursor-pointer transition-colors tactile-focus ${
              locale === 'hi'
                ? 'font-semibold text-foreground bg-surface-muted'
                : 'font-medium text-text-muted hover:text-foreground'
            }`}
          >
            हिंदी
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center pt-4 pb-4">
        <div className="flex items-center justify-center w-28 h-28 mb-5">
          <img
            src={
              theme === 'light'
                ? '/logos/logo-light.png'
                : '/logos/logo-dark.png'
            }
            alt="Bhajan Tracker"
            className="w-full h-full object-contain"
          />
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <h1 className="text-[32px] text-foreground text-center tracking-tight leading-none">
            <BrandTitle />
          </h1>
          <p className="text-[15px] text-text-muted text-center">
            {copy.tagline}
          </p>
        </div>
      </div>

      <div className="pb-10 flex flex-col gap-3.5 max-w-[420px] w-full mx-auto">
        {errorMessage && (
          <p className="px-4 py-2.5 rounded-2xl bg-surface border border-destructive/40 text-xs text-destructive text-center">
            {errorMessage}
          </p>
        )}
        {statusMessage && (
          <p className="px-4 py-2.5 rounded-2xl bg-surface border border-border-subtle text-xs text-text-muted text-center">
            {statusMessage}
          </p>
        )}

        {isSupabaseConfigured ? (
          showEmailForm ? (
            <form
              onSubmit={handleEmailSubmit}
              className="rounded-[24px] bg-surface border border-border-subtle p-4 flex flex-col gap-3 shadow-card"
            >
              <div className="flex items-center gap-1.5 bg-surface-muted p-1 rounded-xl">
                {(['signin', 'signup', 'reset'] as EmailMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setEmailMode(mode);
                      setErrorMessage(null);
                      setStatusMessage(null);
                    }}
                    className={`flex-1 min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${
                      emailMode === mode
                        ? 'bg-action-bg text-action-fg'
                        : 'text-text-muted'
                    }`}
                  >
                    {mode === 'signin'
                      ? copy.signInTab
                      : mode === 'signup'
                        ? copy.signUpTab
                        : copy.resetTab}
                  </button>
                ))}
              </div>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={copy.emailPlaceholder}
                autoComplete="email"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-recessed border border-border-subtle text-sm text-foreground outline-none focus:border-primary"
              />

              {emailMode !== 'reset' && (
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={copy.passwordPlaceholder}
                  autoComplete={
                    emailMode === 'signin' ? 'current-password' : 'new-password'
                  }
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-recessed border border-border-subtle text-sm text-foreground outline-none focus:border-primary"
                />
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] rounded-full bg-action-bg text-action-fg text-sm font-semibold tactile-primary tactile-focus cursor-pointer disabled:opacity-60"
              >
                {busy
                  ? copy.pleaseWait
                  : emailMode === 'signin'
                    ? copy.signInButton
                    : emailMode === 'signup'
                      ? copy.createAccountButton
                      : copy.sendResetLinkButton}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowEmailForm(false);
                  setErrorMessage(null);
                  setStatusMessage(null);
                }}
                className="min-h-[40px] text-xs font-semibold text-text-muted cursor-pointer"
              >
                {copy.backToOptions}
              </button>
            </form>
          ) : (
            <>
              <motion.button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className={getGoogleButtonClass()}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M22.56 12.25C22.56 11.47 22.49 10.72 22.36 10H12V14.26H17.92C17.67 15.63 16.89 16.79 15.72 17.57V20.34H19.29C21.37 18.42 22.56 15.6 22.56 12.25Z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23C14.97 23 17.46 22.02 19.29 20.34L15.72 17.57C14.73 18.23 13.48 18.63 12 18.63C9.13 18.63 6.7 16.69 5.82 14.1H2.13V16.96C3.96 20.6 7.68 23 12 23Z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.82 14.1C5.6 13.43 5.47 12.73 5.47 12C5.47 11.27 5.6 10.57 5.82 9.9V7.04H2.13C1.38 8.54 0.95 10.22 0.95 12C0.95 13.78 1.38 15.46 2.13 16.96L5.82 14.1Z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38C13.62 5.38 15.06 5.94 16.21 7.03L19.38 3.86C17.45 2.06 14.97 1 12 1C7.68 1 3.96 3.4 2.13 7.04L5.82 9.9C6.7 7.31 9.13 5.38 12 5.38Z"
                    fill="#EA4335"
                  />
                </svg>
                {copy.continueWithGoogle}
              </motion.button>

              <motion.button
                type="button"
                onClick={() => {
                  setShowEmailForm(true);
                  setErrorMessage(null);
                  setStatusMessage(null);
                }}
                className={getEmailButtonClass()}
              >
                <Mail size={20} className="text-foreground" />
                {copy.continueWithEmail}
              </motion.button>
            </>
          )
        ) : (
          <p className="px-4 py-3 rounded-2xl bg-surface border border-border-subtle text-xs text-text-muted text-center leading-relaxed">
            {copy.localModeNotice}
          </p>
        )}

        {isSupabaseConfigured && (
          <div className="flex items-center gap-4 my-1">
            <div className="flex-1 h-px bg-foreground/10" />
            <span className="text-sm text-text-muted font-medium">
              {copy.orDivider}
            </span>
            <div className="flex-1 h-px bg-foreground/10" />
          </div>
        )}

        <div className="flex flex-col items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={onAuthComplete}
            className="min-h-[44px] px-4 inline-flex items-center justify-center cursor-pointer text-foreground font-semibold text-base transition-opacity duration-100"
          >
            {copy.continueAsGuest}
          </motion.button>
          <p className="text-[13px] text-text-muted text-center">
            {copy.localOnlyNote}
          </p>
        </div>

        <p className="text-center mt-4 text-[12px] text-text-muted max-w-[300px] mx-auto leading-relaxed">
          {copy.termsNoticePrefix}
          <a
            href={TERMS_OF_USE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => handleLegalLinkClick(e, TERMS_OF_USE_URL)}
            className="font-medium text-foreground/85 hover:text-foreground underline underline-offset-2 tactile-focus"
          >
            {copy.termsLinkLabel}
          </a>
          {copy.termsNoticeConjunction}
          <a
            href={PRIVACY_POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => handleLegalLinkClick(e, PRIVACY_POLICY_URL)}
            className="font-medium text-foreground/85 hover:text-foreground underline underline-offset-2 tactile-focus"
          >
            {copy.privacyLinkLabel}
          </a>
          {copy.termsNoticeSuffix}
        </p>
      </div>
    </motion.div>
  );
}
