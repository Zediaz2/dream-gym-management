import { useEffect, useState } from 'preact/hooks';
import { hasPermission } from './auth/permissions';
import { CounterScreen } from './components/CounterScreen';
import { ExpensesScreen } from './components/ExpensesScreen';
import { LoginScreen } from './components/LoginScreen';
import { MembersScreen } from './components/MembersScreen';
import { ReportsScreen } from './components/ReportsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { ShiftsScreen } from './components/ShiftsScreen';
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

type Tab = 'counter' | 'members' | 'shifts' | 'expenses' | 'reports' | 'settings';

const SESSION_KEY = 'dream-gym-user-id';

function NavIcon({ tab }: { tab: Tab }) {
  switch (tab) {
    case 'counter':
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
          <path d="M9 20v-6h6v6" />
        </svg>
      );
    case 'members':
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 19.5c0-3.2 2.9-5.5 6.5-5.5s6.5 2.3 6.5 5.5" />
          <path d="M16.5 11a3 3 0 1 0 0-6M21.5 19.5c0-2.3-1.6-4.2-4-5" />
        </svg>
      );
    case 'shifts':
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="3" y="4" width="18" height="17" rx="3" />
          <path d="M8 2v4M16 2v4M3 10h18" />
        </svg>
      );
    case 'expenses':
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M4 7h16v10H4z" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      );
    case 'reports':
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M4 20h16M7 16v-5M12 16V6M17 16v-8" />
        </svg>
      );
    case 'settings':
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" />
        </svg>
      );
  }
}

export function App() {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<GymSettings>(DEFAULT_SETTINGS);
  const [openShiftRecord, setOpenShiftRecord] = useState<Shift | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('counter');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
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
      setLoading(false);
    }

    loadInitial().catch((err) => {
      console.error('Failed to load initial data:', err);
      setLoading(false);
    });
  }, []);

  function handleAuthenticated(user: User) {
    sessionStorage.setItem(SESSION_KEY, user.id);
    setCurrentUser(user);
    setActiveTab('counter');
    setMobileMenuOpen(false);
  }

  async function handleLogout() {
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
    setMobileMenuOpen(false);
  }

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

  if (loading) {
    return (
      <main class="shell">
        <section class="card">
          <p>{STRINGS.loading}</p>
        </section>
      </main>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen users={users} onAuthenticated={handleAuthenticated} onUserCreated={upsertUser} />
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

  function selectTab(tabId: Tab) {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  }

  const pageTitle: Record<Tab, string> = {
    counter: `Good day, ${currentUser.name.split(' ')[0]}`,
    members: STRINGS.members.title,
    shifts: STRINGS.shifts.title,
    expenses: STRINGS.expenses.title,
    reports: STRINGS.reports.title,
    settings: STRINGS.settings.title,
  };

  return (
    <div class="app-shell">
      {/* Mobile compact header */}
      <header class="mobile-topbar">
        <div class="mobile-brand">
          <span class="rail-logo-sm" aria-hidden="true">
            DG
          </span>
          <strong>{STRINGS.appName}</strong>
        </div>
        <button
          type="button"
          class="hamburger-btn"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? '✕' : '☰'}
        </button>
      </header>

      {/* Narrow Charcoal Left Rail matching reference */}
      <aside
        class={`left-rail ${mobileMenuOpen ? 'left-rail-open' : ''}`}
        aria-label="Main navigation"
      >
        <div class="rail-logo" title={`${STRINGS.appName} — ${STRINGS.offlineBadge}`}>
          DG
        </div>

        <nav class="rail-nav" aria-label="Primary">
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              class={`rail-btn ${activeTab === t.id ? 'rail-btn-active' : ''}`}
              aria-current={activeTab === t.id ? 'page' : undefined}
              title={t.label}
              onClick={() => selectTab(t.id)}
            >
              <NavIcon tab={t.id} />
              <span class="rail-btn-label">{t.label}</span>
            </button>
          ))}
        </nav>

        <div class="rail-footer">
          <div
            class="rail-avatar"
            title={`${currentUser.name} (${STRINGS.roles[currentUser.role]})`}
          >
            {currentUser.name.slice(0, 2).toUpperCase()}
          </div>
          <button
            type="button"
            class="rail-logout-btn"
            title={STRINGS.logout}
            onClick={handleLogout}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span class="rail-btn-label">Out</span>
          </button>
        </div>
      </aside>

      {/* Consistent Main Canvas + Unified Header Bar */}
      <div class="workspace-canvas">
        <header class="top-header-bar">
          <div>
            <h1>{pageTitle[activeTab]}</h1>
            <p class="muted">
              {today} (Manila) · {currentUser.name} ({STRINGS.roles[currentUser.role]}) ·{' '}
              {STRINGS.offlineBadge}
            </p>
          </div>
          <div class="top-header-actions">
            <span class={`status-pill ${openShiftRecord ? 'status-active' : 'status-expired'}`}>
              {openShiftRecord ? 'Shift Open' : 'Shift Closed'}
            </span>
            {!openShiftRecord && activeTab !== 'shifts' ? (
              <button
                type="button"
                class="btn btn-primary btn-pill"
                onClick={() => selectTab('shifts')}
              >
                + Open Shift
              </button>
            ) : (
              activeTab !== 'counter' && (
                <button
                  type="button"
                  class="btn btn-primary btn-pill"
                  onClick={() => selectTab('counter')}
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
              onGoToShifts={() => selectTab('shifts')}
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
              onGoToShifts={() => selectTab('shifts')}
              onMemberSaved={upsertMember}
              onMembersImported={appendImportedMembers}
            />
          )}
        </main>
      </div>
    </div>
  );
}
