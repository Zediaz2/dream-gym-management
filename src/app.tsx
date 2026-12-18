import { useEffect, useState } from 'preact/hooks';
import { hasPermission } from './auth/permissions';
import { CounterScreen } from './components/CounterScreen';
import { LoginScreen } from './components/LoginScreen';
import { MembersScreen } from './components/MembersScreen';
import { SettingsScreen } from './components/SettingsScreen';
import {
  auditRepo,
  createAuditActor,
  membersRepo,
  productsRepo,
  settingsRepo,
  usersRepo,
} from './db/repositories';
import { STRINGS } from './i18n/strings';
import {
  DEFAULT_SETTINGS,
  type GymSettings,
  type Member,
  type Product,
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
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('counter');

  useEffect(() => {
    async function loadInitial() {
      const [loadedUsers, loadedMembers, loadedSettings, loadedProducts] = await Promise.all([
        usersRepo.getAll(),
        membersRepo.getAll(),
        settingsRepo.get(),
        productsRepo.getAll(),
      ]);
      setUsers(loadedUsers);
      setMembers(loadedMembers);
      setSettings(loadedSettings);
      setProducts(loadedProducts);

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

  return (
    <div class="app-frame">
      <header class="topbar">
        <div>
          <strong class="brand">{STRINGS.appName}</strong>
          <span class="badge">{STRINGS.offlineBadge}</span>
        </div>
        <div class="topbar-right">
          <span class="user-pill">
            {currentUser.name} · {STRINGS.roles[currentUser.role]}
          </span>
          <button type="button" class="btn" onClick={handleLogout}>
            {STRINGS.logout}
          </button>
        </div>
      </header>

      <nav class="nav-bar" aria-label="Main navigation">
        {tabs
          .filter((t) => t.visible)
          .map((t) => (
            <button
              key={t.id}
              type="button"
              class={`btn nav-btn ${activeTab === t.id ? 'nav-btn-active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
      </nav>

      <main class="shell">
        {activeTab === 'counter' ? (
          <CounterScreen currentUser={currentUser} settings={settings} products={products} />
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
