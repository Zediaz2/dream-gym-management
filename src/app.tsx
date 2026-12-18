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

type Tab = 'counter' | 'members' | 'shifts' | 'expenses' | 'reports' | 'settings';

const SESSION_KEY = 'dream-gym-user-id';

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

  function selectTab(tabId: Tab) {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  }

  return (
    <div class="app-frame">
      <div class="pill-nav-wrapper">
        <header class="pill-nav" aria-label="Main navigation">
          <div class="pill-brand">
            <span class="brand-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <rect x="2" y="9" width="3" height="6" rx="1" fill="#10b981" />
                <rect x="19" y="9" width="3" height="6" rx="1" fill="#10b981" />
                <rect x="5" y="6" width="3" height="12" rx="1.5" fill="#f8fafc" />
                <rect x="16" y="6" width="3" height="12" rx="1.5" fill="#f8fafc" />
                <rect x="8" y="10.5" width="8" height="3" rx="1" fill="#94a3b8" />
              </svg>
            </span>
            <strong class="brand">{STRINGS.appName}</strong>
            <span class="status-dot" title={STRINGS.offlineBadge} aria-hidden="true" />
          </div>

          <nav class="pill-links" aria-label="Primary">
            {visibleTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                class={`pill-link ${activeTab === t.id ? 'pill-link-active' : ''}`}
                aria-current={activeTab === t.id ? 'page' : undefined}
                onClick={() => selectTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div class="pill-actions">
            <span class="user-pill" title={STRINGS.roles[currentUser.role]}>
              {currentUser.name}
            </span>
            <button type="button" class="btn btn-accent pill-cta" onClick={handleLogout}>
              {STRINGS.logout}
            </button>
            <button
              type="button"
              class="hamburger-btn"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              <span class="hamburger-icon" aria-hidden="true">
                {mobileMenuOpen ? '✕' : '☰'}
              </span>
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <nav class="mobile-drawer" aria-label="Mobile navigation">
            {visibleTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                class={`mobile-drawer-link ${activeTab === t.id ? 'mobile-drawer-link-active' : ''}`}
                onClick={() => selectTab(t.id)}
              >
                {t.label}
              </button>
            ))}
            <div class="mobile-drawer-footer">
              <span class="muted">
                {currentUser.name} · {STRINGS.roles[currentUser.role]}
              </span>
              <button type="button" class="btn btn-accent" onClick={handleLogout}>
                {STRINGS.logout}
              </button>
            </div>
          </nav>
        )}
      </div>

      <main class="shell">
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
        ) : activeTab === 'members' ? (
          <MembersScreen
            currentUser={currentUser}
            settings={settings}
            members={members}
            openShiftRecord={openShiftRecord}
            onGoToShifts={() => selectTab('shifts')}
            onMemberSaved={upsertMember}
            onMembersImported={appendImportedMembers}
          />
        ) : (
          <section class="card stack">
            <h1>{STRINGS.nav[activeTab]}</h1>
            <p class="muted">{STRINGS.placeholders[`${activeTab}Desc`]}</p>
            <p>{STRINGS.placeholders.comingInPhase}</p>
          </section>
        )}
      </main>
    </div>
  );
}
