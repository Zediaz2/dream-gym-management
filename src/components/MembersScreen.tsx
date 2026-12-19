import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  addOneCalendarMonth,
  filterMembers,
  getMemberStatus,
  parseMembersCsv,
  type MemberStatus,
} from '../domain/members';
import { STRINGS } from '../i18n/strings';
import { toast } from '../utils/toast';
import {
  chargeWalkinForExpiredMember,
  checkInMember,
  getMemberHistory,
  importMembersBatch,
  renewMember,
  saveMember,
} from '../services/members';
import type {
  Entrance,
  GymSettings,
  Member,
  MembershipPayment,
  PaymentMethod,
  Shift,
  User,
} from '../types/schema';
import {
  formatCentavos,
  formatManilaDateTime,
  parsePesosToCentavos,
  toManilaDateString,
} from '../utils/format';
import { ArcGauge, DonutChart } from './Charts';
import { BentoGrid, EmptyState, HeroGaugeCard, HeroPrimaryCard, KpiCard } from './PageLayout';

interface MembersScreenProps {
  currentUser: User;
  settings: GymSettings;
  members: Member[];
  openShiftRecord: Shift | null;
  onGoToShifts: () => void;
  onMemberSaved: (member: Member) => void;
  onMembersImported: (imported: Member[]) => void;
}

type StatusFilter = 'all' | MemberStatus;

export function MembersScreen({
  currentUser,
  settings,
  members,
  openShiftRecord,
  onGoToShifts,
  onMemberSaved,
  onMembersImported,
}: MembersScreenProps) {
  const today = toManilaDateString();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Add / Edit form state
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [expiryDate, setExpiryDate] = useState(addOneCalendarMonth(today));

  // Renew modal/panel state
  const [renewTarget, setRenewTarget] = useState<Member | null>(null);
  const [renewMethod, setRenewMethod] = useState<PaymentMethod>('gcash');
  const [renewRef, setRenewRef] = useState('');
  const [renewPesos, setRenewPesos] = useState(
    settings.membershipPriceCentavos > 0 ? String(settings.membershipPriceCentavos / 100) : '',
  );

  // History panel state
  const [historyMember, setHistoryMember] = useState<Member | null>(null);
  const [historyData, setHistoryData] = useState<{
    payments: MembershipPayment[];
    entrances: Entrance[];
  } | null>(null);

  // CSV import state
  const [showCsv, setShowCsv] = useState(false);
  const [csvText, setCsvText] = useState('');

  useEffect(() => {
    if (!showForm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowForm(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showForm]);

  const statusCounts = useMemo(() => {
    let active = 0;
    let expiring = 0;
    let expired = 0;
    for (const m of members) {
      if (!m.active) continue;
      const st = getMemberStatus(m.expiryDate, today, settings.expiringSoonDays);
      if (st === 'active') active += 1;
      else if (st === 'expiring') expiring += 1;
      else expired += 1;
    }
    return { active, expiring, expired, total: active + expiring + expired };
  }, [members, today, settings.expiringSoonDays]);

  const filtered = useMemo(() => {
    const byQuery = filterMembers(members, query, 200);
    if (statusFilter === 'all') return byQuery.slice(0, 50);
    return byQuery
      .filter(
        (m) => getMemberStatus(m.expiryDate, today, settings.expiringSoonDays) === statusFilter,
      )
      .slice(0, 50);
  }, [members, query, statusFilter, today, settings.expiringSoonDays]);

  function openAddForm() {
    setEditingMember(null);
    setName('');
    setContact('');
    setStartDate(today);
    setExpiryDate(addOneCalendarMonth(today));
    setShowForm(true);
    setShowCsv(false);
    setError('');
  }

  function openEditForm(m: Member) {
    setEditingMember(m);
    setName(m.name);
    setContact(m.contact ?? '');
    setStartDate(m.startDate);
    setExpiryDate(m.expiryDate);
    setShowForm(true);
    setShowCsv(false);
    setError('');
  }

  async function handleSaveMember(e: Event) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const saved = await saveMember(currentUser, {
        id: editingMember?.id,
        name,
        contact,
        startDate,
        expiryDate,
      });
      onMemberSaved(saved);
      setShowForm(false);
      const msg = `Saved ${saved.name} (expires ${saved.expiryDate}).`;
      setNotice(msg);
      toast.success(msg, editingMember ? 'Member Updated' : 'Member Added');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save member.';
      setError(msg);
      toast.error(msg);
    }
  }

  async function handleCheckIn(m: Member) {
    setError('');
    setNotice('');
    try {
      await checkInMember(currentUser, m, settings, today);
      const msg = `${STRINGS.members.checkedInPrefix} ${m.name}`;
      setNotice(msg);
      toast.success(msg, 'Checked In');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Check-in failed.';
      setError(msg);
      toast.error(msg);
    }
  }

  function openRenew(m: Member) {
    setRenewTarget(m);
    setRenewMethod('gcash');
    setRenewRef('');
    setRenewPesos(
      settings.membershipPriceCentavos > 0 ? String(settings.membershipPriceCentavos / 100) : '',
    );
    setError('');
  }

  async function handleConfirmRenew(e: Event) {
    e.preventDefault();
    if (!renewTarget) return;
    setError('');
    setNotice('');
    const centavos = parsePesosToCentavos(renewPesos);
    if (centavos === null) {
      setError('Enter a valid renewal amount in pesos.');
      return;
    }
    try {
      const { member: updated } = await renewMember(currentUser, renewTarget, {
        amountCentavos: centavos,
        paymentMethod: renewMethod,
        gcashRef: renewRef,
        todayDate: today,
      });
      onMemberSaved(updated);
      setRenewTarget(null);
      const msg = `${STRINGS.members.renewedPrefix} ${updated.name} (new expiry: ${updated.expiryDate}).`;
      setNotice(msg);
      toast.success(msg, 'Payment Received');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Renewal failed.';
      setError(msg);
      toast.error(msg);
    }
  }

  async function handleWalkin(m: Member, kind: 'walkin_regular' | 'walkin_student') {
    setError('');
    setNotice('');
    const amountCentavos =
      kind === 'walkin_regular' ? settings.walkinRegularCentavos : settings.walkinStudentCentavos;
    try {
      await chargeWalkinForExpiredMember(currentUser, m, {
        kind,
        amountCentavos,
        paymentMethod: 'cash',
      });
      const msg = `${STRINGS.members.walkinChargedPrefix} ${m.name} (${formatCentavos(amountCentavos)})`;
      setNotice(msg);
      toast.success(msg, 'Walk-in Payment');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Walk-in charge failed.';
      setError(msg);
      toast.error(msg);
    }
  }

  async function openHistory(m: Member) {
    setHistoryMember(m);
    const data = await getMemberHistory(m.id);
    setHistoryData(data);
  }

  async function handleCsvImport(e: Event) {
    e.preventDefault();
    setError('');
    setNotice('');
    const parsed = parseMembersCsv(csvText, today);
    if (parsed.errors.length > 0) {
      setError(parsed.errors.slice(0, 3).join(' '));
      return;
    }
    if (parsed.rows.length === 0) {
      setError('No valid rows found in CSV.');
      return;
    }
    try {
      const created = await importMembersBatch(currentUser, parsed.rows);
      onMembersImported(created);
      setCsvText('');
      setShowCsv(false);
      const msg = `Imported ${created.length} member(s).`;
      setNotice(msg);
      toast.success(msg, 'CSV Import Complete');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Import failed.';
      setError(msg);
      toast.error(msg);
    }
  }

  const statusLabel: Record<MemberStatus, string> = {
    active: STRINGS.members.statusActive,
    expiring: STRINGS.members.statusExpiring,
    expired: STRINGS.members.statusExpired,
  };

  const activePct =
    statusCounts.total > 0
      ? Math.round(((statusCounts.active + statusCounts.expiring) / statusCounts.total) * 100)
      : 100;

  return (
    <BentoGrid>
      <HeroPrimaryCard
        tag="● Member Directory"
        title={`${statusCounts.total} Registered`}
        highlightText="Members"
        subtitle="Search by name or phone number, check in active members in 1 tap, or renew expired plans."
      >
        <div class="btn-group">
          <button type="button" class="btn btn-white btn-pill" onClick={openAddForm}>
            {STRINGS.members.addMemberBtn}
          </button>
          <button
            type="button"
            class="btn btn-outline-light btn-pill"
            onClick={() => {
              setShowCsv((v) => !v);
              setShowForm(false);
            }}
          >
            {STRINGS.members.importCsvBtn}
          </button>
        </div>
      </HeroPrimaryCard>

      <HeroGaugeCard
        title="Active Rate"
        badge={today}
        metrics={[
          { value: statusCounts.active, label: 'Active' },
          { value: statusCounts.expiring, label: 'Expiring' },
          { value: statusCounts.expired, label: 'Expired' },
        ]}
      >
        <ArcGauge
          percent={activePct}
          valueText={`${activePct}%`}
          subText={`${statusCounts.active + statusCounts.expiring} of ${statusCounts.total} active`}
        />
      </HeroGaugeCard>

      <section class="mini-kpi-grid" aria-label="Member summary">
        <KpiCard
          icon="M"
          label="Total Members"
          value={statusCounts.total}
          subtext="Registered"
          sparkValues={[0, statusCounts.total]}
          sparkColor="#723EC3"
        />
        <KpiCard
          icon="✓"
          label={STRINGS.members.statusActive}
          value={statusCounts.active}
          subtext={`${activePct}% active rate`}
          sparkValues={[0, statusCounts.active]}
          sparkColor="#FFCF95"
        />
        <KpiCard
          icon="!"
          label={STRINGS.members.statusExpiring}
          value={statusCounts.expiring}
          subtext={`Within ${settings.expiringSoonDays} days`}
          sparkValues={[0, statusCounts.expiring]}
          sparkColor="#FFCF95"
        />
        <KpiCard
          icon="×"
          label={STRINGS.members.statusExpired}
          value={statusCounts.expired}
          subtext="Need renewal"
          sparkValues={[0, statusCounts.expired]}
          sparkColor="#723EC3"
        />
      </section>

      {notice && <p class="alert-success">{notice}</p>}
      {error && <p class="alert-error">{error}</p>}
      {!openShiftRecord && (
        <div class="expired-box">
          <strong>{STRINGS.counter.noShiftTitle}</strong>
          <span class="muted">{STRINGS.counter.noShiftHint}</span>
          <div class="btn-group">
            <button type="button" class="btn btn-primary btn-sm" onClick={onGoToShifts}>
              {STRINGS.counter.openShiftNowBtn}
            </button>
          </div>
        </div>
      )}

      <div class="bento-left-group">
        <section class="card stack bento-col-primary bento-card-grow">
          <input
            type="search"
            aria-label="Search members"
            placeholder={STRINGS.members.searchPlaceholder}
            value={query}
            onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
          />

          <div class="btn-group">
            {(['all', 'active', 'expiring', 'expired'] as StatusFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                class={`btn btn-sm ${statusFilter === f ? 'btn-primary' : ''}`}
                onClick={() => setStatusFilter(f)}
              >
                {f === 'all' ? STRINGS.members.statusAll : statusLabel[f]}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon="M"
              title={STRINGS.members.noMembers}
              description="Add a gym member or import your notebook list via CSV."
              actionLabel={STRINGS.members.addMemberBtn}
              onAction={openAddForm}
            />
          ) : (
            <div class="card-scroll-body">
              <ul class="list">
                {filtered.map((m) => {
                  const status = getMemberStatus(m.expiryDate, today, settings.expiringSoonDays);
                  return (
                    <li key={m.id} class="member-card">
                      <div class="list-row-plain">
                        <div>
                          <strong>{m.name}</strong>
                          {m.contact && <span class="muted"> · {m.contact}</span>}
                          <div class="muted">
                            {STRINGS.members.expiresLabel}: {m.expiryDate}
                          </div>
                        </div>
                        <span class={`status-pill status-${status}`}>{statusLabel[status]}</span>
                      </div>

                      {status === 'expired' ? (
                        <div class="expired-box">
                          <span class="muted">{STRINGS.members.expiredBlocked}</span>
                          <div class="btn-group">
                            <button
                              type="button"
                              class="btn btn-primary btn-sm"
                              onClick={() => openRenew(m)}
                            >
                              {STRINGS.members.renewBtn}
                            </button>
                            <button
                              type="button"
                              class="btn btn-sm"
                              onClick={() => handleWalkin(m, 'walkin_regular')}
                            >
                              {STRINGS.members.walkinRegularBtn} (
                              {formatCentavos(settings.walkinRegularCentavos)})
                            </button>
                            <button
                              type="button"
                              class="btn btn-sm"
                              onClick={() => handleWalkin(m, 'walkin_student')}
                            >
                              {STRINGS.members.walkinStudentBtn} (
                              {formatCentavos(settings.walkinStudentCentavos)})
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div class="btn-group">
                          <button
                            type="button"
                            class="btn btn-primary btn-sm"
                            onClick={() => handleCheckIn(m)}
                          >
                            {STRINGS.members.checkInBtn}
                          </button>
                          <button type="button" class="btn btn-sm" onClick={() => openRenew(m)}>
                            {STRINGS.members.renewBtn}
                          </button>
                        </div>
                      )}

                      <div class="btn-group">
                        <button type="button" class="btn btn-sm" onClick={() => openHistory(m)}>
                          {STRINGS.members.historyBtn}
                        </button>
                        <button type="button" class="btn btn-sm" onClick={() => openEditForm(m)}>
                          {STRINGS.members.editBtn}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      </div>

      <div class="bento-col-aside">
        <section class="card stack bento-card-grow">
          <h2>Membership Mix</h2>
          <DonutChart
            centerLabel={statusCounts.total}
            centerSublabel="members"
            segments={[
              {
                label: STRINGS.members.statusActive,
                value: statusCounts.active,
                color: '#723EC3',
              },
              {
                label: STRINGS.members.statusExpiring,
                value: statusCounts.expiring,
                color: '#FFCF95',
              },
              {
                label: STRINGS.members.statusExpired,
                value: statusCounts.expired,
                color: '#333D6D',
              },
            ]}
          />
        </section>

        {showForm && (
          <div
            class="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-form-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowForm(false);
            }}
          >
            <div class="modal-card stack">
              <div class="list-row-plain">
                <h2 id="member-form-modal-title">{editingMember ? 'Edit Member' : 'Add Member'}</h2>
                <button
                  type="button"
                  class="btn btn-sm btn-pill"
                  aria-label="Close member form"
                  onClick={() => setShowForm(false)}
                >
                  ✕ Close
                </button>
              </div>
              <div class="modal-scroll-body">
                <form onSubmit={handleSaveMember} class="stack">
                  <label class="field">
                    <span>{STRINGS.members.nameLabel}</span>
                    <input
                      type="text"
                      required
                      value={name}
                      onInput={(e) => setName((e.target as HTMLInputElement).value)}
                    />
                  </label>
                  <label class="field">
                    <span>{STRINGS.members.contactLabel}</span>
                    <input
                      type="text"
                      value={contact}
                      onInput={(e) => setContact((e.target as HTMLInputElement).value)}
                    />
                  </label>
                  <div class="grid-2">
                    <label class="field">
                      <span>{STRINGS.members.startDateLabel}</span>
                      <input
                        type="date"
                        required
                        value={startDate}
                        onInput={(e) => {
                          const val = (e.target as HTMLInputElement).value;
                          setStartDate(val);
                          if (!editingMember && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
                            setExpiryDate(addOneCalendarMonth(val));
                          }
                        }}
                      />
                    </label>
                    <label class="field">
                      <span>{STRINGS.members.expiryDateLabel}</span>
                      <input
                        type="date"
                        required
                        value={expiryDate}
                        onInput={(e) => setExpiryDate((e.target as HTMLInputElement).value)}
                      />
                    </label>
                  </div>
                  <div class="btn-group">
                    <button type="submit" class="btn btn-primary btn-pill">
                      {STRINGS.members.saveMemberBtn}
                    </button>
                    <button type="button" class="btn btn-pill" onClick={() => setShowForm(false)}>
                      {STRINGS.members.cancelBtn}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {showCsv && (
          <section class="card stack">
            <h2>{STRINGS.members.csvTitle}</h2>
            <p class="muted">{STRINGS.members.csvHint}</p>
            <form onSubmit={handleCsvImport} class="stack">
              <textarea
                rows={5}
                placeholder={STRINGS.members.csvPlaceholder}
                value={csvText}
                onInput={(e) => setCsvText((e.target as HTMLTextAreaElement).value)}
              />
              <div class="btn-group">
                <button type="submit" class="btn btn-primary">
                  {STRINGS.members.importBtn}
                </button>
                <button type="button" class="btn" onClick={() => setShowCsv(false)}>
                  {STRINGS.members.cancelBtn}
                </button>
              </div>
            </form>
          </section>
        )}

        {renewTarget && (
          <section class="card stack">
            <h2>
              {STRINGS.members.renewTitle}: {renewTarget.name}
            </h2>
            <form onSubmit={handleConfirmRenew} class="stack">
              <label class="field">
                <span>{STRINGS.members.amountLabel}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={renewPesos}
                  onInput={(e) => setRenewPesos((e.target as HTMLInputElement).value)}
                />
              </label>
              <label class="field">
                <span>{STRINGS.members.paymentMethodLabel}</span>
                <select
                  value={renewMethod}
                  onChange={(e) =>
                    setRenewMethod((e.target as HTMLSelectElement).value as PaymentMethod)
                  }
                >
                  <option value="gcash">GCash</option>
                  <option value="cash">Cash</option>
                  {settings.mayaEnabled && <option value="maya">Maya</option>}
                </select>
              </label>
              {renewMethod !== 'cash' && (
                <label class="field">
                  <span>{STRINGS.members.gcashRefLabel}</span>
                  <input
                    type="text"
                    value={renewRef}
                    onInput={(e) => setRenewRef((e.target as HTMLInputElement).value)}
                  />
                </label>
              )}
              <div class="btn-group">
                <button type="submit" class="btn btn-primary">
                  {STRINGS.members.confirmRenewBtn}
                </button>
                <button type="button" class="btn" onClick={() => setRenewTarget(null)}>
                  {STRINGS.members.cancelBtn}
                </button>
              </div>
            </form>
          </section>
        )}

        {historyMember && historyData && (
          <section class="card stack">
            <div class="list-row-plain">
              <h2>
                {STRINGS.members.historyTitle}: {historyMember.name}
              </h2>
              <button type="button" class="btn btn-sm" onClick={() => setHistoryMember(null)}>
                {STRINGS.members.cancelBtn}
              </button>
            </div>
            <h3>Payments</h3>
            {historyData.payments.length === 0 ? (
              <p class="muted">{STRINGS.members.noPayments}</p>
            ) : (
              <ul class="list">
                {historyData.payments.map((p) => (
                  <li key={p.id} class="list-row">
                    <div>
                      <strong>{formatCentavos(p.amountCentavos)}</strong> ({p.paymentMethod}) ·{' '}
                      {p.periodStart} → {p.periodEnd}
                    </div>
                    <small class="muted">{formatManilaDateTime(p.createdAt)}</small>
                  </li>
                ))}
              </ul>
            )}
            <h3>Recent Entrances</h3>
            {historyData.entrances.length === 0 ? (
              <p class="muted">{STRINGS.members.noEntrances}</p>
            ) : (
              <ul class="list">
                {historyData.entrances.slice(0, 10).map((ent) => (
                  <li key={ent.id} class="list-row">
                    <span>
                      {ent.kind === 'member'
                        ? 'Member Check-in'
                        : `Walk-in (${formatCentavos(ent.amountCentavos)})`}
                    </span>
                    <small class="muted">{formatManilaDateTime(ent.createdAt)}</small>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </BentoGrid>
  );
}
