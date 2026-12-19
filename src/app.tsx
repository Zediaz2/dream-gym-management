import { useEffect, useState } from 'preact/hooks';
import { hasPermission } from './auth/permissions';
import { CounterScreen } from './components/CounterScreen';
import { ExpensesScreen } from './components/ExpensesScreen';
import { LoginScreen } from './components/LoginScreen';
import { MembersScreen } from './components/MembersScreen';
import { ReportsScreen } from './components/ReportsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { ShiftsScreen } from './components/ShiftsScreen';
import { ToastContainer } from './components/ToastContainer';
import {
  auditRepo,
  createAuditActor,
  membersRepo,
  productsRepo,
  settingsRepo,
  shiftsRepo,
  usersRepo,
} from './db/repositories';
import { STRINGS } from './i18n/strings';
import {
  DEFAULT_SETTINGS,
  type GymSettings,
  type Member,
  type Product,
  type Shift,
  type User,
} from './types/schema';
import { toManilaDateString } from './utils/format';
import { toast } from './utils/toast';

type Tab = 'counter' | 'members' | 'shifts' | 'expenses' | 'reports' | 'settings';

const SESSION_KEY = 'dream-gym-user-id';

function NavIcon({ tab }: { tab: Tab }) {
  switch (tab) {
    case 'counter':
      return (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
          <path d="M9 20v-6h6v6" />
        </svg>
      );
    case 'members':
      return (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 19.5c0-3.2 2.9-5.5 6.5-5.5s6.5 2.3 6.5 5.5" />
          <path d="M16.5 11a3 3 0 1 0 0-6M21.5 19.5c0-2.3-1.6-4.2-4-5" />
        </svg>
      );
    case 'shifts':
      return (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <rect x="3" y="4" width="18" height="17" rx="3" />
          <path d="M8 2v4M16 2v4M3 10h18" />
        </svg>
      );
    case 'expenses':
      return (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M4 7h16v10H4z" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      );
    case 'reports':
      return (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M4 20h16M7 16v-5M12 16V6M17 16v-8" />
        </svg>
      );
    case 'settings':
      return (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" />
        </svg>
      );
  }
}

export function App() {
  const [loadStage, setLoadStage] = useState<'loading' | 'loaded' | 'done'>('loading');
  const [loginSplash, setLoginSplash] = useState<{
    user: User;
    phase: 'loading' | 'ready';
  } | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<GymSettings>(DEFAULT_SETTINGS);
  const [openShiftRecord, setOpenShiftRecord] = useState<Shift | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('counter');
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout> | undefined;

    async function loadInitial() {
      const [loadedUsers, loadedMembers, loadedSettings, loadedProducts, loadedOpenShift] =
        await Promise.all([
          usersRepo.getAll(),
          membersRepo.getAll(),
          settingsRepo.get(),
          productsRepo.getAll(),
          shiftsRepo.getOpenShift(),
        ]);
      setUsers(loadedUsers);
      setMembers(loadedMembers);
      setSettings(loadedSettings);
      setProducts(loadedProducts);
      setOpenShiftRecord(loadedOpenShift ?? null);

      const savedId = sessionStorage.getItem(SESSION_KEY);
      if (savedId) {
        const match = loadedUsers.find((u) => u.id === savedId && u.active);
        if (match) setCurrentUser(match);
      }
      setLoadStage('loaded');
      timerId = setTimeout(() => {
        setLoadStage('done');
      }, 480);
    }

    loadInitial().catch((err) => {
      console.error('Failed to load initial data:', err);
      setLoadStage('done');
    });

    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, []);

  function handleAuthenticated(user: User) {
    sessionStorage.setItem(SESSION_KEY, user.id);
    setCurrentUser(user);
    setActiveTab('counter');
    setLoginSplash({ user, phase: 'loading' });

    setTimeout(() => {
      setLoginSplash((prev) => (prev ? { ...prev, phase: 'ready' } : null));
    }, 520);

    setTimeout(() => {
      setLoginSplash(null);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`, 'Unlocked');
    }, 950);
  }

  async function handleLogout() {
    setConfirmLogoutOpen(false);
    if (currentUser) {
      await auditRepo.log({
        ...createAuditActor(currentUser),
        action: 'logout',
        targetType: 'user',
        targetId: currentUser.id,
      });
    }
    sessionStorage.removeItem(SESSION_KEY);
    setCurrentUser(null);
    setLoginSplash(null);
    toast.info('Session locked. See you next shift!', 'Logged out');
  }

  useEffect(() => {
    if (!confirmLogoutOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setConfirmLogoutOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmLogoutOpen]);

  function upsertUser(next: User) {
    setUsers((prev) => {
      const idx = prev.findIndex((u) => u.id === next.id);
      if (idx === -1) return [...prev, next];
      const copy = [...prev];
      copy[idx] = next;
      return copy;
    });
  }

  function upsertProduct(next: Product) {
    setProducts((prev) => {
      const idx = prev.findIndex((p) => p.id === next.id);
      if (idx === -1) return [...prev, next];
      const copy = [...prev];
      copy[idx] = next;
      return copy;
    });
  }

  function upsertMember(next: Member) {
    setMembers((prev) => {
      const idx = prev.findIndex((m) => m.id === next.id);
      if (idx === -1) return [...prev, next];
      const copy = [...prev];
      copy[idx] = next;
      return copy;
    });
  }

  function appendImportedMembers(imported: Member[]) {
    setMembers((prev) => [...prev, ...imported]);
  }

  if (loadStage !== 'done') {
    const isLoaded = loadStage === 'loaded';
    return (
      <main class={`loading-stage ${isLoaded ? 'loading-stage-done' : ''}`}>
        <div class="login-backdrop" aria-hidden="true">
          <div class="login-orb login-orb-1" />
          <div class="login-orb login-orb-2" />
          <div class="login-grid-bg" />
        </div>
        <section class={`loading-card ${isLoaded ? 'loading-card-ready' : ''}`}>
          <div class="loading-emblem-wrap">
            <span class={`loading-ring ${isLoaded ? 'loading-ring-done' : ''}`} aria-hidden="true" />
            <div class="loading-emblem" aria-hidden="true">
              {isLoaded ? (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <rect x="2" y="9" width="3" height="6" rx="1" fill="currentColor" />
                  <rect x="19" y="9" width="3" height="6" rx="1" fill="currentColor" />
                  <rect x="5" y="6" width="3" height="12" rx="1.5" fill="currentColor" />
                  <rect x="16" y="6" width="3" height="12" rx="1.5" fill="currentColor" />
                  <rect x="8" y="10.5" width="8" height="3" rx="1" fill="currentColor" />
                </svg>
              )}
            </div>
          </div>
          <h1 class="loading-title">{STRINGS.appName}</h1>
          <p class="loading-status">
            {isLoaded ? 'Data loaded!' : 'Loading members, products & shifts...'}
          </p>
          <div class="loading-bar-track" aria-hidden="true">
            <div class={`loading-bar-fill ${isLoaded ? 'loading-bar-complete' : ''}`} />
          </div>
        </section>
      </main>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginScreen users={users} onAuthenticated={handleAuthenticated} onUserCreated={upsertUser} />
        <ToastContainer />
      </>
    );
  }

  if (loginSplash) {
    const isReady = loginSplash.phase === 'ready';
    return (
      <main class={`loading-stage ${isReady ? 'loading-stage-done' : ''}`}>
        <div class="login-backdrop" aria-hidden="true">
          <div class="login-orb login-orb-1" />
          <div class="login-orb login-orb-2" />
          <div class="login-grid-bg" />
        </div>
        <section class={`loading-card ${isReady ? 'loading-card-ready' : ''}`}>
          <div class="loading-emblem-wrap">
            <span class={`loading-ring ${isReady ? 'loading-ring-done' : ''}`} aria-hidden="true" />
            <div class="loading-emblem" aria-hidden="true">
              {isReady ? (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <span class="loading-initials">
                  {loginSplash.user.name.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
          </div>
          <h1 class="loading-title">Welcome, {loginSplash.user.name.split(' ')[0]}!</h1>
          <p class="loading-status">
            {isReady ? 'Workspace ready!' : `Unlocking ${STRINGS.roles[loginSplash.user.role]} desk...`}
          </p>
          <div class="loading-bar-track" aria-hidden="true">
            <div class={`loading-bar-fill ${isReady ? 'loading-bar-complete' : ''}`} />
          </div>
        </section>
        <ToastContainer />
      </main>
    );
  }

  const tabs: Array<{ id: Tab; label: string; visible: boolean }> = [
    { id: 'counter', label: STRINGS.nav.counter, visible: true },
    { id: 'members', label: STRINGS.nav.members, visible: true },
    { id: 'shifts', label: STRINGS.nav.shifts, visible: true },
    {
      id: 'expenses',
      label: STRINGS.nav.expenses,
      visible: hasPermission(currentUser.role, 'record_expense'),
    },
    {
      id: 'reports',
      label: STRINGS.nav.reports,
      visible: hasPermission(currentUser.role, 'view_reports'),
    },
    {
      id: 'settings',
      label: STRINGS.nav.settings,
      visible: hasPermission(currentUser.role, 'edit_settings'),
    },
  ];

  const visibleTabs = tabs.filter((t) => t.visible);
  const today = toManilaDateString();

  const pageTitle: Record<Tab, string> = {
    counter: `Welcome back, ${currentUser.name.split(' ')[0]}!`,
    members: STRINGS.members.title,
    shifts: STRINGS.shifts.title,
    expenses: STRINGS.expenses.title,
    reports: STRINGS.reports.title,
    settings: STRINGS.settings.title,
  };

  return (
    <div class="app-shell workspace-reveal">
      <aside class="left-rail" aria-label="Main navigation">
        <div class="sidebar-brand">
          <span class="brand-emblem" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect x="2" y="9" width="3" height="6" rx="1" fill="currentColor" />
              <rect x="19" y="9" width="3" height="6" rx="1" fill="currentColor" />
              <rect x="5" y="6" width="3" height="12" rx="1.5" fill="currentColor" />
              <rect x="16" y="6" width="3" height="12" rx="1.5" fill="currentColor" />
              <rect x="8" y="10.5" width="8" height="3" rx="1" fill="currentColor" />
            </svg>
          </span>
          <div class="brand-text">
            <div class="brand-title">{STRINGS.appName}</div>
            <div class="brand-sub">{STRINGS.appSubtitle}</div>
          </div>
        </div>

        <nav class="rail-nav" aria-label="Primary">
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              class={`rail-btn ${activeTab === t.id ? 'rail-btn-active' : ''}`}
              aria-current={activeTab === t.id ? 'page' : undefined}
              title={t.label}
              onClick={() => setActiveTab(t.id)}
            >
              <NavIcon tab={t.id} />
              <span class="rail-btn-label">{t.label}</span>
            </button>
          ))}
        </nav>

        <div class="rail-footer">
          <div class="sidebar-user-row">
            <div class="rail-avatar">{currentUser.name.slice(0, 2).toUpperCase()}</div>
            <div class="sidebar-user-meta">
              <strong>{currentUser.name}</strong>
              <span>{STRINGS.roles[currentUser.role]}</span>
            </div>
          </div>
          <button
            type="button"
            class="rail-logout-btn"
            title={STRINGS.logout}
            aria-label={STRINGS.logout}
            onClick={() => setConfirmLogoutOpen(true)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span class="rail-btn-label">{STRINGS.logout}</span>
          </button>
        </div>
      </aside>

      <div class="workspace-canvas">
        <header class="top-header-bar">
          <div class="top-header-title">
            <span class="mobile-brand-pill" aria-hidden="true">
              DG
            </span>
            <div>
              <h1>{pageTitle[activeTab]}</h1>
              <p class="muted">
                {today} (Manila) · {STRINGS.offlineBadge}
              </p>
            </div>
          </div>
          <div class="top-header-actions">
            <span class={`status-pill ${openShiftRecord ? 'status-active' : 'status-expired'}`}>
              {openShiftRecord ? 'Shift Open' : 'Shift Closed'}
            </span>
            {!openShiftRecord && activeTab !== 'shifts' ? (
              <button
                type="button"
                class="btn btn-primary btn-pill"
                onClick={() => setActiveTab('shifts')}
              >
                + Open Shift
              </button>
            ) : (
              activeTab !== 'counter' && (
                <button
                  type="button"
                  class="btn btn-primary btn-pill"
                  onClick={() => setActiveTab('counter')}
                >
                  + Counter
                </button>
              )
            )}
          </div>
        </header>

        <main class="workspace-content">
          {activeTab === 'counter' ? (
            <CounterScreen
              currentUser={currentUser}
              settings={settings}
              products={products}
              openShiftRecord={openShiftRecord}
              onGoToShifts={() => setActiveTab('shifts')}
            />
          ) : activeTab === 'shifts' ? (
            <ShiftsScreen
              currentUser={currentUser}
              settings={settings}
              users={users}
              openShiftRecord={openShiftRecord}
              onShiftChanged={setOpenShiftRecord}
            />
          ) : activeTab === 'expenses' ? (
            <ExpensesScreen currentUser={currentUser} openShiftRecord={openShiftRecord} />
          ) : activeTab === 'reports' ? (
            <ReportsScreen currentUser={currentUser} settings={settings} />
          ) : activeTab === 'settings' ? (
            <SettingsScreen
              currentUser={currentUser}
              settings={settings}
              products={products}
              users={users}
              onSettingsChanged={setSettings}
              onProductsChanged={upsertProduct}
              onUsersChanged={upsertUser}
            />
          ) : (
            <MembersScreen
              currentUser={currentUser}
              settings={settings}
              members={members}
              openShiftRecord={openShiftRecord}
              onGoToShifts={() => setActiveTab('shifts')}
              onMemberSaved={upsertMember}
              onMembersImported={appendImportedMembers}
            />
          )}
        </main>
      </div>
      {confirmLogoutOpen && (
        <div
          class="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-modal-title"
          onClick={() => setConfirmLogoutOpen(false)}
        >
          <section
            class="modal-card modal-card-sm modal-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="modal-logout-header">
              <span class="modal-logout-icon" aria-hidden="true">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </span>
              <div>
                <h2 id="logout-modal-title">Confirm Log Out</h2>
                <p class="muted">
                  Lock the desk and sign out of {currentUser.name}&apos;s session?
                </p>
              </div>
            </div>
            {openShiftRecord && (
              <p class="modal-shift-note">
                Heads up: A shift is currently open. You can still log back in anytime to close it.
              </p>
            )}
            <div class="modal-actions">
              <button
                type="button"
                class="btn"
                onClick={() => setConfirmLogoutOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                class="btn btn-primary"
                onClick={handleLogout}
              >
                {STRINGS.logout}
              </button>
            </div>
          </section>
        </div>
      )}
      <ToastContainer />
    </div>
  );
}
