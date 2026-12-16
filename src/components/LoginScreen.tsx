import { useState } from 'preact/hooks';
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
import type { User } from '../types/schema';

interface LoginScreenProps {
  users: User[];
  onAuthenticated: (user: User) => void;
  onUserCreated: (user: User) => void;
}

export function LoginScreen({ users, onAuthenticated, onUserCreated }: LoginScreenProps) {
  const activeUsers = users.filter((u) => u.active);
  const [selectedUserId, setSelectedUserId] = useState<string>(activeUsers[0]?.id ?? '');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [rateLimit, setRateLimit] = useState<RateLimitState>(createRateLimitState);

  // First-run setup state
  const [ownerName, setOwnerName] = useState('');
  const [setupPin, setSetupPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  if (users.length === 0) {
    async function handleSetup(e: Event) {
      e.preventDefault();
      setError('');
      if (!isValidPin(setupPin)) {
        setError('PIN must be 4 to 6 digits.');
        return;
      }
      if (setupPin !== confirmPin) {
        setError(STRINGS.setup.pinMismatch);
        return;
      }
      try {
        const owner = await createInitialOwner(ownerName, setupPin);
        onUserCreated(owner);
        onAuthenticated(owner);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create owner.');
      }
    }

    return (
      <main class="shell">
        <section class="card">
          <h1>{STRINGS.setup.title}</h1>
          <p class="muted">{STRINGS.setup.subtitle}</p>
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
            <button type="submit" class="btn btn-primary btn-lg">
              {STRINGS.setup.createOwnerBtn}
            </button>
          </form>
        </section>
      </main>
    );
  }

  const currentSelection = activeUsers.find((u) => u.id === selectedUserId) ?? activeUsers[0];

  async function handleLogin(e: Event) {
    e.preventDefault();
    setError('');
    if (!currentSelection) return;

    const lockedSec = getLockoutRemainingSeconds(rateLimit);
    if (lockedSec > 0) {
      setError(`${STRINGS.login.lockedOutPrefix} ${lockedSec} ${STRINGS.login.lockedOutSuffix}`);
      return;
    }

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
  }

  return (
    <main class="shell">
      <section class="card">
        <h1>{STRINGS.login.title}</h1>
        <p class="muted">{STRINGS.login.subtitle}</p>
        {activeUsers.length === 0 ? (
          <p class="alert-error">{STRINGS.login.noActiveUsers}</p>
        ) : (
          <form onSubmit={handleLogin} class="stack">
            <div class="field">
              <span>{STRINGS.login.selectUser}</span>
              <div class="user-grid">
                {activeUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    class={`btn user-chip ${currentSelection?.id === u.id ? 'user-chip-active' : ''}`}
                    onClick={() => {
                      setSelectedUserId(u.id);
                      setError('');
                    }}
                  >
                    <strong>{u.name}</strong>
                    <small>{STRINGS.roles[u.role]}</small>
                  </button>
                ))}
              </div>
            </div>
            <label class="field">
              <span>{STRINGS.login.pinLabel}</span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                required
                value={pin}
                onInput={(e) => setPin((e.target as HTMLInputElement).value)}
              />
            </label>
            {error && <p class="alert-error">{error}</p>}
            <button type="submit" class="btn btn-primary btn-lg">
              {STRINGS.login.loginBtn}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
