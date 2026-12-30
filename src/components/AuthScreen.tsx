import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mail } from 'lucide-react';
import { Theme } from '../types';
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

export function AuthScreen({ theme, onAuthComplete }: AuthScreenProps) {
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

  const getAppleButtonClass = () =>
    `${baseButtonClass} bg-black text-white border-neutral-800 dark:bg-action-bg dark:text-action-fg dark:border-border-action`;

  const getEmailButtonClass = () =>
    `${baseButtonClass} bg-foreground/[0.06] text-foreground border-border-tactile`;

  const handleGoogle = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!isSupabaseConfigured) {
      setStatusMessage(
        'Cloud sign-in is not configured in this build. Continue as Guest for local-only use.'
      );
      return;
    }
    setBusy(true);
    const { error } = await signInWithGoogle();
    setBusy(false);
    if (error) {
      setErrorMessage(error.message);
    }
  };

  const handleApple = () => {
    setErrorMessage(null);
    setStatusMessage(
      'Apple Sign-In is ready for iOS builds. Use Google, Email, or Guest on this device.'
    );
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!isSupabaseConfigured) {
      setStatusMessage(
        'Cloud auth is not configured in this build. Continue as Guest for local-only use.'
      );
      return;
    }

    setBusy(true);
    if (emailMode === 'reset') {
      const { error } = await resetPasswordForEmail(trimmedEmail);
      setBusy(false);
      if (error) {
        setErrorMessage(error.message);
      } else {
        setStatusMessage('Password reset email sent. Check your inbox.');
      }
      return;
    }

    if (password.length < 6) {
      setBusy(false);
      setErrorMessage('Password must be at least 6 characters.');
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
      setStatusMessage(
        'Account created. If email confirmation is required, check your inbox before signing in.'
      );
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="h-full flex flex-col bg-background w-full px-6 overflow-y-auto"
    >
      <div className="flex-1 flex flex-col items-center justify-center pt-8 pb-4">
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
            Your sadhana. Tracked with devotion.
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

        {showEmailForm ? (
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
                    ? 'Sign In'
                    : mode === 'signup'
                      ? 'Sign Up'
                      : 'Reset'}
                </button>
              ))}
            </div>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              autoComplete="email"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-recessed border border-border-subtle text-sm text-foreground outline-none focus:border-primary"
            />

            {emailMode !== 'reset' && (
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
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
                ? 'Please wait...'
                : emailMode === 'signin'
                  ? 'Sign In'
                  : emailMode === 'signup'
                    ? 'Create Account'
                    : 'Send Reset Link'}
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
              Back to options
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
              Continue with Google
            </motion.button>

            <motion.button
              type="button"
              onClick={handleApple}
              className={getAppleButtonClass()}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="shrink-0"
              >
                <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
              </svg>
              Continue with Apple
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
              Continue with Email
            </motion.button>
          </>
        )}

        <div className="flex items-center gap-4 my-1">
          <div className="flex-1 h-px bg-foreground/10" />
          <span className="text-sm text-text-muted font-medium">or</span>
          <div className="flex-1 h-px bg-foreground/10" />
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={onAuthComplete}
            className="min-h-[44px] px-4 inline-flex items-center justify-center cursor-pointer text-foreground font-semibold text-base transition-opacity duration-100"
          >
            Continue as Guest
          </motion.button>
          <p className="text-[13px] text-text-muted text-center">
            Progress stays local on this device
          </p>
        </div>

        <p className="text-center mt-4 text-[12px] text-text-muted max-w-[280px] mx-auto leading-relaxed">
          By continuing, you agree to our Terms and Privacy Policy
        </p>
      </div>
    </motion.div>
  );
}
