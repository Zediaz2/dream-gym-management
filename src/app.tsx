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
          strokeWidth="2"
        >
          <rect x="3" y="4" width="18" height="14" rx="2" />
          <path d="M7 15h4M15 15h2M3 10h18" />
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
          strokeWidth="2"
        >
          <circle cx="9" cy="8" r="4" />
          <path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6" />
          <path d="M17 11a3 3 0 1 0 0-6M22 20c0-2.5-1.8-4.5-4.5-5.3" />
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
          strokeWidth="2"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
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
          strokeWidth="2"
        >
          <path d="M4 6h16v12H4z" />
          <circle cx="12" cy="12" r="3" />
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
          strokeWidth="2"
        >
          <path d="M4 19h16M7 16V9M12 16V5M17 16v-4" />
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

  function selectTab(tabId: Tab) {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  }

  return (
    <div class="dashboard-layout">
      {/* Mobile compact header */}
      <header class="mobile-topbar">
        <div class="sidebar-brand-row">
          <span class="brand-emblem" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <rect x="2" y="9" width="3" height="6" rx="1" fill="#10b981" />
              <rect x="19" y="9" width="3" height="6" rx="1" fill="#10b981" />
              <rect x="5" y="6" width="3" height="12" rx="1.5" fill="#0f172a" />
              <rect x="16" y="6" width="3" height="12" rx="1.5" fill="#0f172a" />
              <rect x="8" y="10.5" width="8" height="3" rx="1" fill="#0f172a" />
            </svg>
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

      {/* Left Sidebar Rail (desktop sticky, mobile collapsible) */}
      <aside
        class={`sidebar-rail ${mobileMenuOpen ? 'sidebar-rail-open' : ''}`}
        aria-label="Main navigation"
      >
        <div class="sidebar-brand-card">
          <div class="sidebar-brand-row">
            <span class="brand-emblem" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <rect x="2" y="9" width="3" height="6" rx="1" fill="#10b981" />
                <rect x="19" y="9" width="3" height="6" rx="1" fill="#10b981" />
                <rect x="5" y="6" width="3" height="12" rx="1.5" fill="#0f172a" />
                <rect x="16" y="6" width="3" height="12" rx="1.5" fill="#0f172a" />
                <rect x="8" y="10.5" width="8" height="3" rx="1" fill="#0f172a" />
              </svg>
            </span>
            <div>
              <div class="sidebar-brand-title">{STRINGS.appName}</div>
              <div class="sidebar-brand-sub">
                <span class="status-dot" aria-hidden="true" /> {STRINGS.offlineBadge}
              </div>
            </div>
          </div>
          <div class="sidebar-user-chip">
            <strong>{currentUser.name}</strong>
            <span>{STRINGS.roles[currentUser.role]}</span>
          </div>
        </div>

        <nav class="sidebar-nav" aria-label="Primary">
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              class={`sidebar-nav-btn ${activeTab === t.id ? 'sidebar-nav-btn-active' : ''}`}
              aria-current={activeTab === t.id ? 'page' : undefined}
              onClick={() => selectTab(t.id)}
            >
              <NavIcon tab={t.id} />
              <span>{t.label}</span>
            </button>
          ))}
        </nav>

        <div class="sidebar-footer">
          <button type="button" class="btn btn-danger sidebar-logout-btn" onClick={handleLogout}>
            {STRINGS.logout}
          </button>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <main class="workspace-main">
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
  );
}
