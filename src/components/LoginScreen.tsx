import { useEffect, useRef, useState } from 'preact/hooks';
import {
  createRateLimitState,
  getLockoutRemainingSeconds,
  isValidPin,
  recordFailedAttempt,
  verifyPin,
  type RateLimitState,
} from '../auth/pin';
import { auditRepo, createAuditActor } from '../db/repositories';
import { STRINGS } from '../i18n/strings';
import { createInitialOwner } from '../services/admin';
import type { Role, User } from '../types/schema';

interface LoginScreenProps {
  users: User[];
  onAuthenticated: (user: User) => void;
  onUserCreated: (user: User) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'DG';
}

function formatManilaClock(now: Date): { time: string; date: string } {
  const time = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(now);
  const date = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(now);
  return { time, date };
}

function roleAvatarClass(role: Role): string {
  switch (role) {
    case 'owner':
      return 'avatar-owner';
    case 'relief':
      return 'avatar-relief';
    default:
      return 'avatar-staff';
  }
}

function BrandMark() {
  return (
    <div class="login-brand-emblem" aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
        <rect x="2" y="9" width="3" height="6" rx="1" fill="currentColor" />
        <rect x="19" y="9" width="3" height="6" rx="1" fill="currentColor" />
        <rect x="5" y="6" width="3" height="12" rx="1.5" fill="currentColor" />
        <rect x="16" y="6" width="3" height="12" rx="1.5" fill="currentColor" />
        <rect x="8" y="10.5" width="8" height="3" rx="1" fill="currentColor" />
      </svg>
    </div>
  );
}

function LoginBackdrop() {
  return (
    <div class="login-backdrop" aria-hidden="true">
      <div class="login-orb login-orb-1" />
      <div class="login-orb login-orb-2" />
      <div class="login-orb login-orb-3" />
      <div class="login-grid-bg" />
    </div>
  );
}

export function LoginScreen({ users, onAuthenticated, onUserCreated }: LoginScreenProps) {
  const activeUsers = users.filter((u) => u.active);
  const [selectedUserId, setSelectedUserId] = useState<string>(activeUsers[0]?.id ?? '');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [isVerifying, setIsVerifying] = useState(false);
  const [rateLimit, setRateLimit] = useState<RateLimitState>(createRateLimitState);
  const [now, setNow] = useState(() => new Date());
  const pinInputRef = useRef<HTMLInputElement>(null);

  // First-run setup state
  const [ownerName, setOwnerName] = useState('');
  const [setupPin, setSetupPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const clock = formatManilaClock(now);

  function triggerShake() {
    setShakeKey((k) => k + 1);
  }

  if (users.length === 0) {
    async function handleSetup(e: Event) {
      e.preventDefault();
      setError('');
      if (!isValidPin(setupPin)) {
        setError('PIN must be 4 to 6 digits.');
        triggerShake();
        return;
      }
      if (setupPin !== confirmPin) {
        setError(STRINGS.setup.pinMismatch);
        triggerShake();
        return;
      }
      setIsVerifying(true);
      try {
        const owner = await createInitialOwner(ownerName, setupPin);
        onUserCreated(owner);
        onAuthenticated(owner);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create owner.');
        triggerShake();
      } finally {
        setIsVerifying(false);
      }
    }

    return (
      <main class="login-stage">
        <LoginBackdrop />
        <div class="login-shell">
          <section class="login-hero">
            <div class="login-brand-row">
              <BrandMark />
              <div>
                <div class="login-brand-name">{STRINGS.appName}</div>
                <div class="login-brand-sub">{STRINGS.appSubtitle}</div>
              </div>
            </div>
          <h1 class="login-hero-headline">
            Set up your gym desk in <span class="login-accent-text">seconds.</span>
          </h1>
            <p class="login-hero-copy">
              Create your Owner account and 4–6 digit PIN to unlock the offline-ready counter,
              member check-ins, and daily shift tracking.
            </p>
            <div class="login-clock-card">
              <span class="login-clock-dot" aria-hidden="true" />
              <div>
                <div class="login-clock-time">{clock.time}</div>
                <div class="login-clock-date">{clock.date} · Manila</div>
              </div>
            </div>
          </section>

          <section key={shakeKey} class={`login-card ${shakeKey > 0 ? 'login-shake' : ''}`}>
            <div class="login-card-header">
              <h2>{STRINGS.setup.title}</h2>
              <p class="muted">{STRINGS.setup.subtitle}</p>
            </div>
            <form onSubmit={handleSetup} class="stack">
              <label class="field">
                <span>{STRINGS.setup.ownerNameLabel}</span>
                <input
                  type="text"
                  required
                  value={ownerName}
                  placeholder={STRINGS.setup.ownerNamePlaceholder}
                  onInput={(e) => setOwnerName((e.target as HTMLInputElement).value)}
                />
              </label>
              <label class="field">
                <span>{STRINGS.setup.pinLabel}</span>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={setupPin}
                  onInput={(e) => setSetupPin((e.target as HTMLInputElement).value)}
                />
              </label>
              <label class="field">
                <span>{STRINGS.setup.confirmPinLabel}</span>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={confirmPin}
                  onInput={(e) => setConfirmPin((e.target as HTMLInputElement).value)}
                />
              </label>
              {error && <p class="alert-error">{error}</p>}
              <button type="submit" class="btn btn-primary btn-lg login-submit-btn" disabled={isVerifying}>
                {isVerifying ? 'Creating Account...' : STRINGS.setup.createOwnerBtn}
              </button>
            </form>
          </section>
        </div>
      </main>
    );
  }

  const currentSelection = activeUsers.find((u) => u.id === selectedUserId) ?? activeUsers[0];

  function appendDigit(digit: string) {
    if (isVerifying || pin.length >= 6) return;
    setError('');
    setPin((prev) => (prev + digit).slice(0, 6));
  }

  function handleBackspace() {
    if (isVerifying) return;
    setError('');
    setPin((prev) => prev.slice(0, -1));
  }

  function handleClearPin() {
    if (isVerifying) return;
    setError('');
    setPin('');
  }

  async function handleLogin(e: Event) {
    e.preventDefault();
    setError('');
    if (!currentSelection || isVerifying) return;

    const lockedSec = getLockoutRemainingSeconds(rateLimit);
    if (lockedSec > 0) {
      setError(`${STRINGS.login.lockedOutPrefix} ${lockedSec} ${STRINGS.login.lockedOutSuffix}`);
      triggerShake();
      return;
    }

    setIsVerifying(true);
    try {
      const ok = await verifyPin(pin, currentSelection.pinSalt, currentSelection.pinHash);
      if (!ok) {
        const nextRate = recordFailedAttempt(rateLimit);
        setRateLimit(nextRate);
        setPin('');
        await auditRepo.log({
          ...createAuditActor(currentSelection),
          action: 'login_failed',
          targetType: 'user',
          targetId: currentSelection.id,
        });
        const newLocked = getLockoutRemainingSeconds(nextRate);
        setError(
          newLocked > 0
            ? `${STRINGS.login.lockedOutPrefix} ${newLocked} ${STRINGS.login.lockedOutSuffix}`
            : STRINGS.login.wrongPin,
        );
        triggerShake();
        pinInputRef.current?.focus();
        return;
      }

      setRateLimit(createRateLimitState());
      setPin('');
      await auditRepo.log({
        ...createAuditActor(currentSelection),
        action: 'login_success',
        targetType: 'user',
        targetId: currentSelection.id,
      });
      onAuthenticated(currentSelection);
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <main class="login-stage">
      <LoginBackdrop />
      <div class="login-shell">
        <section class="login-hero">
          <div class="login-brand-row">
            <BrandMark />
            <div>
              <div class="login-brand-name">{STRINGS.appName}</div>
              <div class="login-brand-sub">{STRINGS.appSubtitle}</div>
            </div>
          </div>

          <h1 class="login-hero-headline">
            Ready for the <span class="login-accent-text">front desk.</span>
          </h1>
          <p class="login-hero-copy">
            Fast walk-in checkouts, member renewals, shift cash counts, and daily reports — built
            to run smoothly even without internet.
          </p>

          <div class="login-clock-card">
            <span class="login-clock-dot" aria-hidden="true" />
            <div>
              <div class="login-clock-time">{clock.time}</div>
              <div class="login-clock-date">{clock.date} · Manila</div>
            </div>
          </div>
        </section>

        <section key={shakeKey} class={`login-card ${shakeKey > 0 ? 'login-shake' : ''}`}>
          <div class="login-card-header">
            <h2>{STRINGS.login.title}</h2>
            <p class="muted">{STRINGS.login.subtitle}</p>
          </div>

          {activeUsers.length === 0 ? (
            <p class="alert-error">{STRINGS.login.noActiveUsers}</p>
          ) : (
            <form onSubmit={handleLogin} class="stack">
              <div class="field">
                <span>{STRINGS.login.selectUser}</span>
                <div class="login-user-grid">
                  {activeUsers.map((u) => {
                    const selected = currentSelection?.id === u.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        class={`login-user-card ${selected ? 'login-user-card-active' : ''}`}
                        onClick={() => {
                          setSelectedUserId(u.id);
                          setError('');
                          pinInputRef.current?.focus();
                        }}
                      >
                        <span class={`login-user-avatar ${roleAvatarClass(u.role)}`}>
                          {getInitials(u.name)}
                        </span>
                        <span class="login-user-meta">
                          <strong>{u.name}</strong>
                          <small>{STRINGS.roles[u.role]}</small>
                        </span>
                        {selected && (
                          <span class="login-user-check" aria-hidden="true">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div class="field">
                <div class="login-pin-label-row">
                  <span>{STRINGS.login.pinLabel}</span>
                  <button
                    type="button"
                    class="login-pin-toggle"
                    onClick={() => setShowPin((v) => !v)}
                  >
                    {showPin ? 'Hide PIN' : 'Show PIN'}
                  </button>
                </div>

                <div class="login-pin-dots" aria-hidden="true">
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <span
                      key={idx}
                      class={`login-pin-dot ${idx < pin.length ? 'login-pin-dot-filled' : ''} ${
                        idx === pin.length && pin.length < 6 ? 'login-pin-dot-next' : ''
                      }`}
                    />
                  ))}
                </div>

                <input
                  ref={pinInputRef}
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={6}
                  required
                  autoComplete="current-password"
                  placeholder="Enter 4–6 digit PIN"
                  class="login-pin-input"
                  value={pin}
                  onInput={(e) => {
                    const digits = (e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 6);
                    setPin(digits);
                    setError('');
                  }}
                />
              </div>

              <div class="pin-keypad" role="group" aria-label="PIN numeric keypad">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    class="pin-key"
                    onClick={() => appendDigit(digit)}
                  >
                    {digit}
                  </button>
                ))}
                <button type="button" class="pin-key pin-key-action" onClick={handleClearPin}>
                  Clear
                </button>
                <button type="button" class="pin-key" onClick={() => appendDigit('0')}>
                  0
                </button>
                <button
                  type="button"
                  class="pin-key pin-key-action"
                  aria-label="Backspace"
                  onClick={handleBackspace}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
                    <line x1="18" y1="9" x2="12" y2="15" />
                    <line x1="12" y1="9" x2="18" y2="15" />
                  </svg>
                </button>
              </div>

              {error && <p class="alert-error">{error}</p>}

              <button
                type="submit"
                class="btn btn-primary btn-lg login-submit-btn"
                disabled={isVerifying || pin.length < 4}
              >
                {isVerifying ? (
                  <span class="btn-spinner" aria-hidden="true" />
                ) : (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.2"
                    aria-hidden="true"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                  </svg>
                )}
                <span>{isVerifying ? 'Unlocking...' : STRINGS.login.loginBtn}</span>
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
