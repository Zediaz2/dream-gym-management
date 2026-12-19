import { useEffect, useState } from 'preact/hooks';
import { hasPermission } from '../auth/permissions';
import { auditRepo } from '../db/repositories';
import { STRINGS } from '../i18n/strings';
import {
  createUserByOwner,
  saveProductByOwner,
  toggleUserActiveByOwner,
  updateSettingsByOwner,
} from '../services/admin';
import type { AuditLogEntry, GymSettings, Product, Role, User } from '../types/schema';
import { formatCentavos, formatManilaDateTime, parsePesosToCentavos } from '../utils/format';
import { toast } from '../utils/toast';
import { BentoGrid, KpiCard } from './PageLayout';

interface SettingsScreenProps {
  currentUser: User;
  settings: GymSettings;
  products: Product[];
  users: User[];
  onSettingsChanged: (next: GymSettings) => void;
  onProductsChanged: (next: Product) => void;
  onUsersChanged: (next: User) => void;
}

export function SettingsScreen({
  currentUser,
  settings,
  products,
  users,
  onSettingsChanged,
  onProductsChanged,
  onUsersChanged,
}: SettingsScreenProps) {
  const [regularPesos, setRegularPesos] = useState(String(settings.walkinRegularCentavos / 100));
  const [studentPesos, setStudentPesos] = useState(String(settings.walkinStudentCentavos / 100));
  const [membershipPesos, setMembershipPesos] = useState(
    String(settings.membershipPriceCentavos / 100),
  );
  const [expiringDays, setExpiringDays] = useState(String(settings.expiringSoonDays));
  const [mayaEnabled, setMayaEnabled] = useState(settings.mayaEnabled);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [productName, setProductName] = useState('');
  const [productPrice, setProductPrice] = useState('');

  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<Role>('staff');
  const [newUserPin, setNewUserPin] = useState('');

  const [auditEntries, setAuditEntries] = useState<AuditLogEntry[]>([]);
  const [showAuditModal, setShowAuditModal] = useState(false);

  useEffect(() => {
    auditRepo.getRecent(30).then(setAuditEntries).catch(console.error);
  }, [settings, products, users]);

  useEffect(() => {
    if (!showAuditModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAuditModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAuditModal]);

  if (!hasPermission(currentUser.role, 'edit_settings')) {
    return (
      <section class="card">
        <p class="alert-error">{STRINGS.settings.accessDenied}</p>
      </section>
    );
  }

  async function handleSaveRates(e: Event) {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    const reg = parsePesosToCentavos(regularPesos);
    const stu = parsePesosToCentavos(studentPesos);
    const mem = parsePesosToCentavos(membershipPesos);
    const days = Number.parseInt(expiringDays, 10);

    if (reg === null || stu === null || mem === null || !Number.isFinite(days) || days < 1) {
      setErrorMsg('Please enter valid positive amounts and expiring days (>= 1).');
      return;
    }

    try {
      const updated = await updateSettingsByOwner(currentUser, {
        walkinRegularCentavos: reg,
        walkinStudentCentavos: stu,
        membershipPriceCentavos: mem,
        expiringSoonDays: days,
        mayaEnabled,
      });
      onSettingsChanged(updated);
      setStatusMsg(STRINGS.settings.savedNotice);
      toast.success(STRINGS.settings.savedNotice, 'Rates Updated');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save settings.';
      setErrorMsg(msg);
      toast.error(msg);
    }
  }

  async function handleAddProduct(e: Event) {
    e.preventDefault();
    setErrorMsg('');
    const centavos = parsePesosToCentavos(productPrice);
    if (centavos === null) {
      setErrorMsg('Enter a valid product price in pesos.');
      return;
    }
    try {
      const saved = await saveProductByOwner(currentUser, {
        name: productName,
        priceCentavos: centavos,
        active: true,
      });
      onProductsChanged(saved);
      setProductName('');
      setProductPrice('');
      toast.success(`Added ${saved.name} (${formatCentavos(saved.priceCentavos)})`, 'Product Added');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to add product.';
      setErrorMsg(msg);
      toast.error(msg);
    }
  }

  async function handleToggleProduct(p: Product) {
    setErrorMsg('');
    try {
      const saved = await saveProductByOwner(currentUser, {
        id: p.id,
        name: p.name,
        priceCentavos: p.priceCentavos,
        active: !p.active,
      });
      onProductsChanged(saved);
      toast.info(
        `${saved.name} is now ${saved.active ? 'Active' : 'Inactive'}.`,
        'Product Updated',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update product.';
      setErrorMsg(msg);
      toast.error(msg);
    }
  }

  async function handleAddUser(e: Event) {
    e.preventDefault();
    setErrorMsg('');
    try {
      const created = await createUserByOwner(currentUser, {
        name: newUserName,
        role: newUserRole,
        pin: newUserPin,
      });
      onUsersChanged(created);
      setNewUserName('');
      setNewUserPin('');
      toast.success(`Created account for ${created.name}`, 'Staff Added');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create user.';
      setErrorMsg(msg);
      toast.error(msg);
    }
  }

  async function handleToggleUser(u: User) {
    setErrorMsg('');
    try {
      const updated = await toggleUserActiveByOwner(currentUser, u);
      onUsersChanged(updated);
      toast.info(
        `${updated.name} is now ${updated.active ? 'Active' : 'Inactive'}.`,
        'Account Updated',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update user.';
      setErrorMsg(msg);
      toast.error(msg);
    }
  }

  return (
    <BentoGrid>
      <section class="mini-kpi-grid" aria-label="Settings overview">
        <KpiCard
          icon="₱"
          label="Walk-in Rates"
          value={`${formatCentavos(settings.walkinRegularCentavos)} / ${formatCentavos(settings.walkinStudentCentavos)}`}
          subtext="Regular / Student"
        />
        <KpiCard
          icon="M"
          label="Monthly Plan"
          value={
            settings.membershipPriceCentavos > 0
              ? formatCentavos(settings.membershipPriceCentavos)
              : 'TBD'
          }
          subtext={`Expiring alert: ${settings.expiringSoonDays}d`}
        />
        <KpiCard
          icon="★"
          label="Active Products"
          value={products.filter((p) => p.active).length}
          subtext={`${products.length} total items`}
        />
        <KpiCard
          icon="U"
          label="Active Staff"
          value={users.filter((u) => u.active).length}
          subtext={`${users.length} total accounts`}
        />
      </section>

      {errorMsg && <p class="alert-error">{errorMsg}</p>}
      {statusMsg && <p class="alert-success">{statusMsg}</p>}

      <div class="bento-left-group">
        <section class="card stack bento-col-primary">
          <h2>{STRINGS.settings.ratesHeading}</h2>
          <form onSubmit={handleSaveRates} class="stack">
            <div class="grid-2">
              <label class="field">
                <span>{STRINGS.settings.walkinRegularLabel}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={regularPesos}
                  onInput={(e) => setRegularPesos((e.target as HTMLInputElement).value)}
                />
              </label>
              <label class="field">
                <span>{STRINGS.settings.walkinStudentLabel}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={studentPesos}
                  onInput={(e) => setStudentPesos((e.target as HTMLInputElement).value)}
                />
              </label>
              <label class="field">
                <span>{STRINGS.settings.membershipPriceLabel}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={membershipPesos}
                  onInput={(e) => setMembershipPesos((e.target as HTMLInputElement).value)}
                />
              </label>
              <label class="field">
                <span>{STRINGS.settings.expiringDaysLabel}</span>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={expiringDays}
                  onInput={(e) => setExpiringDays((e.target as HTMLInputElement).value)}
                />
              </label>
            </div>
            <label class="checkbox-row">
              <input
                type="checkbox"
                checked={mayaEnabled}
                onChange={(e) => setMayaEnabled((e.target as HTMLInputElement).checked)}
              />
              <span>{STRINGS.settings.mayaLabel}</span>
            </label>
            <button type="submit" class="btn btn-primary btn-lg btn-pill">
              {STRINGS.settings.saveRatesBtn}
            </button>
          </form>
        </section>

        <section class="card stack bento-col-secondary bento-card-grow">
          <h2>{STRINGS.settings.productsHeading}</h2>
          <form onSubmit={handleAddProduct} class="row-form">
            <input
              type="text"
              required
              placeholder={STRINGS.settings.productNamePlaceholder}
              value={productName}
              onInput={(e) => setProductName((e.target as HTMLInputElement).value)}
            />
            <input
              type="text"
              inputMode="decimal"
              required
              placeholder={STRINGS.settings.productPricePlaceholder}
              value={productPrice}
              onInput={(e) => setProductPrice((e.target as HTMLInputElement).value)}
            />
            <button type="submit" class="btn btn-primary btn-pill">
              {STRINGS.settings.addProductBtn}
            </button>
          </form>
          {products.length === 0 ? (
            <p class="muted">{STRINGS.settings.noProducts}</p>
          ) : (
            <ul class="list">
              {products.map((p) => (
                <li key={p.id} class="list-row">
                  <div>
                    <strong>{p.name}</strong> — {formatCentavos(p.priceCentavos)}
                  </div>
                  <button
                    type="button"
                    class={`btn btn-sm ${p.active ? 'btn-primary' : ''}`}
                    onClick={() => handleToggleProduct(p)}
                  >
                    {p.active ? STRINGS.settings.activeLabel : STRINGS.settings.inactiveLabel}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div class="bento-col-aside">
        <section class="card stack bento-card-grow">
          <div class="list-row-plain">
            <h2>{STRINGS.settings.usersHeading}</h2>
            <button
              type="button"
              class="btn btn-sm btn-pill"
              onClick={() => setShowAuditModal(true)}
            >
              Audit Log ({auditEntries.length})
            </button>
          </div>
          <form onSubmit={handleAddUser} class="stack">
            <input
              type="text"
              required
              placeholder={STRINGS.settings.userNamePlaceholder}
              value={newUserName}
              onInput={(e) => setNewUserName((e.target as HTMLInputElement).value)}
            />
            <div class="grid-2">
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole((e.target as HTMLSelectElement).value as Role)}
              >
                <option value="staff">{STRINGS.roles.staff}</option>
                <option value="relief">{STRINGS.roles.relief}</option>
                <option value="owner">{STRINGS.roles.owner}</option>
              </select>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                required
                placeholder={STRINGS.settings.userPinPlaceholder}
                value={newUserPin}
                onInput={(e) => setNewUserPin((e.target as HTMLInputElement).value)}
              />
            </div>
            <button type="submit" class="btn btn-primary btn-pill">
              {STRINGS.settings.addUserBtn}
            </button>
          </form>
          <ul class="list">
            {users.map((u) => (
              <li key={u.id} class="list-row">
                <div>
                  <strong>{u.name}</strong> <span class="muted">({STRINGS.roles[u.role]})</span>
                </div>
                <button
                  type="button"
                  class="btn btn-sm"
                  disabled={u.id === currentUser.id}
                  onClick={() => handleToggleUser(u)}
                >
                  {u.active ? STRINGS.settings.deactivateBtn : STRINGS.settings.activateBtn}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {showAuditModal && (
        <div
          class="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="audit-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAuditModal(false);
          }}
        >
          <div class="modal-card stack">
            <div class="list-row-plain">
              <h2 id="audit-modal-title">{STRINGS.settings.auditHeading}</h2>
              <button
                type="button"
                class="btn btn-sm btn-pill"
                aria-label="Close audit log"
                onClick={() => setShowAuditModal(false)}
              >
                ✕ Close
              </button>
            </div>
            {auditEntries.length === 0 ? (
              <p class="muted">{STRINGS.settings.noAudit}</p>
            ) : (
              <div class="modal-scroll-body">
                <ul class="list">
                  {auditEntries.map((entry) => (
                    <li key={entry.id} class="list-row">
                      <div>
                        <strong>{entry.action}</strong> by {entry.userName} ({entry.userRole})
                        {entry.details ? ` — ${entry.details}` : ''}
                        <div class="muted">{formatManilaDateTime(entry.timestamp)}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </BentoGrid>
  );
}
