import { type FormEvent, useEffect, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Sparkles } from 'lucide-react';

interface PasswordGateProps {
  setupRequired: boolean;
  onAuthenticated: () => void;
}

const FIREFLY_DOTS = [
  { left: '12%', top: '22%', size: 3, delay: '0s', duration: '6.5s' },
  { left: '24%', top: '68%', size: 2.5, delay: '1.4s', duration: '7.2s' },
  { left: '34%', top: '18%', size: 2, delay: '2.1s', duration: '5.8s' },
  { left: '52%', top: '14%', size: 3, delay: '0.8s', duration: '8s' },
  { left: '68%', top: '26%', size: 2.5, delay: '3.1s', duration: '6.8s' },
  { left: '84%', top: '19%', size: 3, delay: '0.4s', duration: '7.5s' },
  { left: '78%', top: '64%', size: 2, delay: '2.5s', duration: '6.2s' },
  { left: '88%', top: '76%', size: 2.5, delay: '1.1s', duration: '7.8s' },
  { left: '16%', top: '80%', size: 2, delay: '2.8s', duration: '6.4s' },
  { left: '44%', top: '84%', size: 2.5, delay: '1.9s', duration: '7.1s' },
  { left: '62%', top: '78%', size: 2, delay: '0.6s', duration: '5.9s' },
  { left: '9%', top: '48%', size: 2, delay: '3.4s', duration: '6.9s' },
];

/**
 * Elegant, twilight-gold private access gate shown exclusively before the
 * main 3D experience or any private photographs are mounted or fetched.
 *
 * Passwords are submitted solely over HTTPS/same-origin POST to the server
 * and never logged or saved in browser localStorage/sessionStorage.
 */
export function PasswordGate({ setupRequired, onAuthenticated }: PasswordGateProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [welcomeMessage, setWelcomeMessage] = useState<string | null>(null);
  const [isSetupMode, setIsSetupMode] = useState(setupRequired);
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    setIsSetupMode(setupRequired);
  }, [setupRequired]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || welcomeMessage) return;

    const value = password;
    if (!value.trim()) {
      setError('Please enter your private passcode.');
      setShakeKey((k) => k + 1);
      return;
    }

    if (isSetupMode) {
      if (value.trim().length < 6) {
        setError('Please choose a passcode with at least 6 characters.');
        setShakeKey((k) => k + 1);
        return;
      }
      if (value !== confirmPassword) {
        setError('Both passcodes need to match.');
        setShakeKey((k) => k + 1);
        return;
      }
    }

    setSubmitting(true);
    setError(null);

    try {
      const endpoint = isSetupMode ? '/api/auth/setup' : '/api/auth/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({ password: value }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        authenticated?: boolean;
        setupRequired?: boolean;
        message?: string;
        error?: string;
      };

      if (response.ok && payload.authenticated) {
        setPassword('');
        setConfirmPassword('');
        setWelcomeMessage(payload.message || 'Welcome, Aswathy!');
        window.setTimeout(() => {
          onAuthenticated();
        }, 900);
        return;
      }

      if (payload.setupRequired) {
        setIsSetupMode(true);
      }

      setError(payload.error || 'That passcode did not quite match. Please try again.');
      setShakeKey((k) => k + 1);
    } catch {
      setError('Unable to reach the server right now. Please try again in a moment.');
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-full w-full items-center justify-center overflow-hidden bg-[#070d1c] px-5 py-10 text-[#f5efe4]">
      {/* Soft twilight sky gradient & lantern horizon glow */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(35, 58, 108, 0.42), transparent 52%), radial-gradient(circle at 50% 88%, rgba(240, 179, 94, 0.16), transparent 46%), linear-gradient(180deg, #060b16 0%, #0b1429 58%, #101930 100%)',
        }}
        aria-hidden="true"
      />

      {/* Ambient drifting fireflies */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {FIREFLY_DOTS.map((dot, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-[#f6cf93] animate-pulse"
            style={{
              left: dot.left,
              top: dot.top,
              width: `${dot.size}px`,
              height: `${dot.size}px`,
              opacity: 0.48,
              boxShadow: '0 0 12px 2px rgba(240, 179, 94, 0.55)',
              animationDelay: dot.delay,
              animationDuration: dot.duration,
            }}
          />
        ))}
      </div>

      {/* Centered private invitation card */}
      <section
        key={shakeKey}
        className={`relative z-10 w-full max-w-md transition-all duration-700 ${
          welcomeMessage ? 'scale-[1.02] opacity-95' : 'opacity-100'
        }`}
      >
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-[#f0b35e]/30 bg-[#f0b35e]/10 shadow-[0_0_32px_rgba(240,179,94,0.22)]">
            {welcomeMessage ? (
              <Sparkles className="h-5 w-5 text-[#f6cf93]" aria-hidden="true" />
            ) : (
              <Lock className="h-5 w-5 text-[#f0b35e]" aria-hidden="true" />
            )}
          </div>

          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#f0b35e]/85">
            {isSetupMode ? 'First-Run Setup' : 'Private Invitation · For Aswathy'}
          </p>

          <h1 className="mt-3 font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#f5efe4] [text-shadow:0_4px_24px_rgba(0,0,0,0.65)]">
            A Little Journey Into 2027
          </h1>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[#c9d2e3]/90">
            {welcomeMessage
              ? welcomeMessage
              : isSetupMode
                ? 'Choose a private passcode to lock this preview until your deployment secret is configured.'
                : 'A small lantern-lit surprise made just for you. Enter the secret passcode to step inside.'}
          </p>
        </div>

        {!welcomeMessage && (
          <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
            <div className="rounded-xl border border-[#f5efe4]/12 bg-[#0b1324]/75 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.48)]">
              <label
                htmlFor="private-passcode"
                className="block text-[11px] font-mono uppercase tracking-[0.18em] text-[#c9d2e3]/80"
              >
                {isSetupMode ? 'New Private Passcode' : 'Secret Passcode'}
              </label>

              <div className="relative mt-2.5">
                <input
                  id="private-passcode"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={isSetupMode ? 'At least 6 characters' : 'Enter passcode'}
                  disabled={submitting}
                  autoFocus
                  className="w-full rounded-lg border border-[#f5efe4]/15 bg-[#070d1a]/85 px-4 py-3 pr-11 text-sm text-[#f5efe4] placeholder-[#7f8ba3] outline-none transition-colors duration-150 focus:border-[#f0b35e]/70 focus:ring-2 focus:ring-[#f0b35e]/20 disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#9ca7bd] transition-colors hover:text-[#f5efe4] cursor-pointer"
                  aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {isSetupMode && (
                <div className="mt-4">
                  <label
                    htmlFor="confirm-passcode"
                    className="block text-[11px] font-mono uppercase tracking-[0.18em] text-[#c9d2e3]/80"
                  >
                    Confirm Passcode
                  </label>
                  <input
                    id="confirm-passcode"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Re-enter passcode"
                    disabled={submitting}
                    className="mt-2.5 w-full rounded-lg border border-[#f5efe4]/15 bg-[#070d1a]/85 px-4 py-3 text-sm text-[#f5efe4] placeholder-[#7f8ba3] outline-none transition-colors duration-150 focus:border-[#f0b35e]/70 focus:ring-2 focus:ring-[#f0b35e]/20 disabled:opacity-60"
                  />
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-3 text-xs leading-relaxed text-[#f2a69c]"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-[#f0b35e] px-5 py-3 text-sm font-medium text-[#09101f] shadow-[0_8px_28px_rgba(240,179,94,0.3)] transition-all duration-200 hover:bg-[#f6c57a] hover:shadow-[0_10px_34px_rgba(240,179,94,0.42)] active:scale-[0.99] disabled:opacity-65 cursor-pointer"
              >
                <span>
                  {submitting
                    ? isSetupMode
                      ? 'Saving passcode...'
                      : 'Unlocking...'
                    : isSetupMode
                      ? 'Save & Unlock Journey'
                      : 'Enter the Journey'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        )}

        {welcomeMessage && (
          <div className="mt-8 flex justify-center" aria-live="polite">
            <div className="h-1 w-28 overflow-hidden rounded-full bg-[#f5efe4]/15">
              <div className="h-full w-full bg-[#f0b35e] animate-pulse shadow-[0_0_14px_rgba(240,179,94,0.75)]" />
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-[11px] tracking-wide text-[#8e9ab2]/75">
          Created with care by Sreejith
        </p>
      </section>
    </main>
  );
}
