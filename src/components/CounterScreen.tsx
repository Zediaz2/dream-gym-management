import { useEffect, useMemo, useState } from 'preact/hooks';
import { hasPermission } from '../auth/permissions';
import { entrancesRepo, membershipPaymentsRepo, salesRepo } from '../db/repositories';
import {
  calculateCartTotals,
  calculateSaleItems,
  summarizeTodayTransactions,
  type TodayTransactionItem,
} from '../domain/counter';
import { STRINGS } from '../i18n/strings';
import {
  approveVoid,
  recordCounterTransaction,
  rejectVoid,
  requestVoid,
} from '../services/counter';
import type {
  Entrance,
  GymSettings,
  MembershipPayment,
  PaymentMethod,
  Product,
  Sale,
  Shift,
  User,
} from '../types/schema';
import { formatCentavos, formatManilaDateTime, toManilaDateString } from '../utils/format';
import { Sparkline, SplitBar } from './Charts';

interface CounterScreenProps {
  currentUser: User;
  settings: GymSettings;
  products: Product[];
  openShiftRecord: Shift | null;
  onGoToShifts: () => void;
}

export function CounterScreen({
  currentUser,
  settings,
  products,
  openShiftRecord,
  onGoToShifts,
}: CounterScreenProps) {
  const today = toManilaDateString();
  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const [walkinKind, setWalkinKind] = useState<'walkin_regular' | 'walkin_student' | undefined>(
    undefined,
  );
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('gcash');
  const [gcashRef, setGcashRef] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Today's transactions state
  const [entrances, setEntrances] = useState<Entrance[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [payments, setPayments] = useState<MembershipPayment[]>([]);
  const [voidTarget, setVoidTarget] = useState<TodayTransactionItem | null>(null);
  const [voidReason, setVoidReason] = useState('');

  async function refreshToday() {
    const [e, s, p] = await Promise.all([
      entrancesRepo.getAll(),
      salesRepo.getAll(),
      membershipPaymentsRepo.getAll(),
    ]);
    setEntrances(e);
    setSales(s);
    setPayments(p);
  }

  useEffect(() => {
    refreshToday().catch(console.error);
  }, []);

  const saleItems = useMemo(
    () =>
      calculateSaleItems(
        activeProducts.map((p) => ({
          productId: p.id,
          productName: p.name,
          quantity: quantities[p.id] ?? 0,
          unitPriceCentavos: p.priceCentavos,
        })),
      ),
    [activeProducts, quantities],
  );

  const entranceCentavos =
    walkinKind === 'walkin_regular'
      ? settings.walkinRegularCentavos
      : walkinKind === 'walkin_student'
        ? settings.walkinStudentCentavos
        : 0;

  const totals = calculateCartTotals(entranceCentavos, saleItems);

  const todaySummary = useMemo(
    () => summarizeTodayTransactions(entrances, sales, payments, today),
    [entrances, sales, payments, today],
  );

  const activeCheckinsCount = useMemo(
    () => todaySummary.items.filter((i) => i.targetType === 'entrance' && !i.voided).length,
    [todaySummary.items],
  );

  const revenueSpark = useMemo(() => {
    const amounts = [...todaySummary.items]
      .reverse()
      .filter((i) => !i.voided && i.amountCentavos > 0)
      .map((i) => i.amountCentavos);
    if (amounts.length === 0) return [0, 0];
    let running = 0;
    return amounts.map((a) => {
      running += a;
      return running;
    });
  }, [todaySummary.items]);

  function adjustQty(productId: string, delta: number) {
    setQuantities((prev) => {
      const next = Math.max(0, (prev[productId] ?? 0) + delta);
      return { ...prev, [productId]: next };
    });
  }

  function clearTicket() {
    setWalkinKind(undefined);
    setQuantities({});
    setGcashRef('');
  }

  async function handleCharge() {
    setError('');
    setNotice('');
    try {
      const result = await recordCounterTransaction(currentUser, {
        walkinKind,
        walkinCentavos: entranceCentavos,
        items: saleItems,
        paymentMethod,
        gcashRef,
      });
      clearTicket();
      await refreshToday();
      setNotice(
        `${STRINGS.counter.chargedPrefix} ${formatCentavos(result.totalCentavos)} (${paymentMethod.toUpperCase()})`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record transaction.');
    }
  }

  async function handleSubmitVoid(e: Event) {
    e.preventDefault();
    if (!voidTarget) return;
    setError('');
    setNotice('');
    try {
      if (hasPermission(currentUser.role, 'void_approve')) {
        await approveVoid(currentUser, voidTarget.targetType, voidTarget.id, voidReason);
        setNotice(`Voided: ${voidTarget.label}`);
      } else {
        await requestVoid(currentUser, voidTarget.targetType, voidTarget.id, voidReason);
        setNotice(`Void requested: ${voidTarget.label}`);
      }
      setVoidTarget(null);
      setVoidReason('');
      await refreshToday();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Void action failed.');
    }
  }

  async function handleApprovePending(item: TodayTransactionItem) {
    setError('');
    try {
      await approveVoid(currentUser, item.targetType, item.id);
      await refreshToday();
      setNotice(`Void approved: ${item.label}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve void.');
    }
  }

  async function handleRejectPending(item: TodayTransactionItem) {
    setError('');
    try {
      await rejectVoid(currentUser, item.targetType, item.id);
      await refreshToday();
      setNotice(`Void rejected: ${item.label}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject void.');
    }
  }

  const canRequestVoid = hasPermission(currentUser.role, 'void_request');
  const canApproveVoid = hasPermission(currentUser.role, 'void_approve');

  const splitSegments = [
    {
      label: 'Cash',
      value: todaySummary.cashCentavos,
      color: '#10b981',
      displayValue: formatCentavos(todaySummary.cashCentavos),
    },
    {
      label: 'GCash',
      value: todaySummary.gcashCentavos,
      color: '#007dfe',
      displayValue: formatCentavos(todaySummary.gcashCentavos),
    },
    ...(settings.mayaEnabled
      ? [
          {
            label: 'Maya',
            value: todaySummary.mayaCentavos,
            color: '#f59e0b',
            displayValue: formatCentavos(todaySummary.mayaCentavos),
          },
        ]
      : []),
  ];

  return (
    <div class="stack">
      {/* Row 1: Top full-width banner */}
      <header class="bento-banner">
        <div>
          <h1>{STRINGS.counter.title}</h1>
          <span class="muted">Today: {today} (Manila) · Fast 2-tap counter register</span>
        </div>
        <div class="btn-group">
          <span class={`status-pill ${openShiftRecord ? 'status-active' : 'status-expired'}`}>
            {openShiftRecord ? 'Shift Open' : 'Shift Closed'}
          </span>
          {!openShiftRecord && (
            <button type="button" class="btn btn-primary btn-sm" onClick={onGoToShifts}>
              {STRINGS.counter.openShiftNowBtn}
            </button>
          )}
        </div>
      </header>

      {/* Row 2: 3 equal Bento KPI cards */}
      <section class="bento-kpi-row" aria-label="Counter summary">
        <div class="kpi-card kpi-card-dark">
          <div class="kpi-top">
            <div>
              <div class="kpi-label">Today's Revenue</div>
              <div class="kpi-value">{formatCentavos(todaySummary.totalCentavos)}</div>
            </div>
            <Sparkline values={revenueSpark} color="#10b981" />
          </div>
          <span class="muted">
            {todaySummary.items.filter((i) => !i.voided).length} recorded entries
          </span>
        </div>

        <div class="kpi-card kpi-card-blue">
          <div class="kpi-top">
            <div>
              <div class="kpi-label">Cash vs GCash</div>
              <div class="kpi-value">
                {formatCentavos(todaySummary.cashCentavos)} /{' '}
                {formatCentavos(todaySummary.gcashCentavos)}
              </div>
            </div>
          </div>
          <SplitBar segments={splitSegments} />
        </div>

        <div class="kpi-card kpi-card-amber">
          <div class="kpi-top">
            <div>
              <div class="kpi-label">Entrances Today</div>
              <div class="kpi-value">{activeCheckinsCount}</div>
            </div>
            <span class={`status-pill ${openShiftRecord ? 'status-active' : 'status-expiring'}`}>
              {openShiftRecord
                ? `Start ${formatCentavos(openShiftRecord.startingCashCentavos)}`
                : 'No Till'}
            </span>
          </div>
          <span class="muted">Walk-ins & member check-ins</span>
        </div>
      </section>

      {!openShiftRecord && (
        <div class="expired-box">
          <strong>{STRINGS.counter.noShiftTitle}</strong>
          <span class="muted">{STRINGS.counter.noShiftHint}</span>
        </div>
      )}

      {notice && <p class="alert-success">{notice}</p>}
      {error && <p class="alert-error">{error}</p>}

      {/* Row 3: Wide left register & transactions + Right live ticket */}
      <div class="bento-split">
        <div class="stack">
          <section class="card stack">
            <div class="stack">
              <strong>{STRINGS.counter.walkinHeading}</strong>
              <div class="btn-group">
                <button
                  type="button"
                  class={`btn btn-lg ${walkinKind === 'walkin_regular' ? 'btn-primary' : ''}`}
                  onClick={() =>
                    setWalkinKind((k) => (k === 'walkin_regular' ? undefined : 'walkin_regular'))
                  }
                >
                  {STRINGS.counter.regularBtn} · {formatCentavos(settings.walkinRegularCentavos)}
                </button>
                <button
                  type="button"
                  class={`btn btn-lg ${walkinKind === 'walkin_student' ? 'btn-primary' : ''}`}
                  onClick={() =>
                    setWalkinKind((k) => (k === 'walkin_student' ? undefined : 'walkin_student'))
                  }
                >
                  {STRINGS.counter.studentBtn} · {formatCentavos(settings.walkinStudentCentavos)}
                </button>
                {walkinKind && (
                  <button type="button" class="btn" onClick={() => setWalkinKind(undefined)}>
                    {STRINGS.counter.noWalkinBtn}
                  </button>
                )}
              </div>
            </div>

            <div class="stack">
              <strong>{STRINGS.counter.productsHeading}</strong>
              {activeProducts.length === 0 ? (
                <p class="muted">{STRINGS.counter.noProducts}</p>
              ) : (
                <div class="product-grid">
                  {activeProducts.map((p) => {
                    const qty = quantities[p.id] ?? 0;
                    return (
                      <div
                        key={p.id}
                        class={`product-tile ${qty > 0 ? 'product-tile-active' : ''}`}
                      >
                        <button
                          type="button"
                          class="product-add-btn"
                          onClick={() => adjustQty(p.id, 1)}
                        >
                          <strong>{p.name}</strong>
                          <span class="product-price">{formatCentavos(p.priceCentavos)}</span>
                        </button>
                        {qty > 0 && (
                          <div class="qty-row">
                            <button
                              type="button"
                              class="btn btn-sm"
                              aria-label={`Decrease ${p.name}`}
                              onClick={() => adjustQty(p.id, -1)}
                            >
                              −
                            </button>
                            <strong>{qty}</strong>
                            <button
                              type="button"
                              class="btn btn-sm"
                              aria-label={`Increase ${p.name}`}
                              onClick={() => adjustQty(p.id, 1)}
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {voidTarget && (
            <section class="card stack">
              <h2>
                {canApproveVoid ? STRINGS.counter.voidBtn : STRINGS.counter.requestVoidBtn}:{' '}
                {voidTarget.label}
              </h2>
              <form onSubmit={handleSubmitVoid} class="stack">
                <label class="field">
                  <span>{STRINGS.counter.voidReasonPrompt}</span>
                  <input
                    type="text"
                    required
                    value={voidReason}
                    onInput={(e) => setVoidReason((e.target as HTMLInputElement).value)}
                  />
                </label>
                <div class="btn-group">
                  <button type="submit" class="btn btn-primary">
                    {canApproveVoid ? STRINGS.counter.voidBtn : STRINGS.counter.requestVoidBtn}
                  </button>
                  <button type="button" class="btn" onClick={() => setVoidTarget(null)}>
                    {STRINGS.members.cancelBtn}
                  </button>
                </div>
              </form>
            </section>
          )}

          <section class="card stack">
            <div class="list-row-plain">
              <h2>{STRINGS.counter.todayHeading}</h2>
              <strong>Total: {formatCentavos(todaySummary.totalCentavos)}</strong>
            </div>

            {todaySummary.items.length === 0 ? (
              <p class="muted">{STRINGS.counter.noTodayTx}</p>
            ) : (
              <ul class="list">
                {todaySummary.items.map((item) => (
                  <li key={`${item.targetType}-${item.id}`} class="list-row">
                    <div>
                      <strong>{item.label}</strong>
                      {item.amountCentavos > 0 && (
                        <span>
                          {' '}
                          — {formatCentavos(item.amountCentavos)} ({item.paymentMethod})
                        </span>
                      )}
                      {item.gcashRef && <span class="muted"> · Ref: {item.gcashRef}</span>}
                      {item.voided && (
                        <span class="status-pill status-expired">
                          {' '}
                          {STRINGS.counter.voidedBadge}
                        </span>
                      )}
                      {!item.voided && item.voidStatus === 'pending' && (
                        <span class="status-pill status-expiring">
                          {' '}
                          {STRINGS.counter.pendingVoidBadge}
                        </span>
                      )}
                      <div class="muted">{formatManilaDateTime(item.createdAt)}</div>
                    </div>

                    <div class="btn-group">
                      {!item.voided && item.voidStatus === 'pending' && canApproveVoid && (
                        <>
                          <button
                            type="button"
                            class="btn btn-primary btn-sm"
                            onClick={() => handleApprovePending(item)}
                          >
                            {STRINGS.counter.approveVoidBtn}
                          </button>
                          <button
                            type="button"
                            class="btn btn-sm"
                            onClick={() => handleRejectPending(item)}
                          >
                            {STRINGS.counter.rejectVoidBtn}
                          </button>
                        </>
                      )}
                      {!item.voided && item.voidStatus !== 'pending' && canRequestVoid && (
                        <button
                          type="button"
                          class="btn btn-sm"
                          onClick={() => {
                            setVoidTarget(item);
                            setVoidReason('');
                          }}
                        >
                          {canApproveVoid
                            ? STRINGS.counter.voidBtn
                            : STRINGS.counter.requestVoidBtn}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside class="card card-hero ticket-card stack">
          <div class="list-row-plain">
            <h2>Current Ticket</h2>
            {(walkinKind || saleItems.length > 0) && (
              <button type="button" class="btn btn-sm" onClick={clearTicket}>
                {STRINGS.counter.clearBtn}
              </button>
            )}
          </div>

          {!walkinKind && saleItems.length === 0 ? (
            <p class="muted">Tap a walk-in entrance or product to start a ticket.</p>
          ) : (
            <div class="stack">
              {walkinKind && (
                <div class="ticket-line">
                  <span>
                    {walkinKind === 'walkin_regular' ? 'Walk-in Regular' : 'Walk-in Student'}
                  </span>
                  <strong>{formatCentavos(entranceCentavos)}</strong>
                </div>
              )}
              {saleItems.map((item) => (
                <div key={item.productId} class="ticket-line">
                  <span>
                    {item.quantity}× {item.productName}
                  </span>
                  <strong>{formatCentavos(item.subtotalCentavos)}</strong>
                </div>
              ))}
            </div>
          )}

          <div class="stack">
            <strong>{STRINGS.counter.paymentHeading}</strong>
            <div class="btn-group">
              <button
                type="button"
                class={`btn ${paymentMethod === 'cash' ? 'btn-primary' : ''}`}
                onClick={() => setPaymentMethod('cash')}
              >
                Cash
              </button>
              <button
                type="button"
                class={`btn ${paymentMethod === 'gcash' ? 'btn-gcash' : ''}`}
                onClick={() => setPaymentMethod('gcash')}
              >
                GCash
              </button>
              {settings.mayaEnabled && (
                <button
                  type="button"
                  class={`btn ${paymentMethod === 'maya' ? 'btn-primary' : ''}`}
                  onClick={() => setPaymentMethod('maya')}
                >
                  Maya
                </button>
              )}
            </div>
            {paymentMethod !== 'cash' && (
              <input
                type="text"
                placeholder={STRINGS.counter.refPlaceholder}
                value={gcashRef}
                onInput={(e) => setGcashRef((e.target as HTMLInputElement).value)}
              />
            )}
          </div>

          <button
            type="button"
            class="btn btn-primary btn-lg"
            disabled={!openShiftRecord || (!walkinKind && saleItems.length === 0)}
            onClick={handleCharge}
          >
            {STRINGS.counter.chargeBtnPrefix} {formatCentavos(totals.totalCentavos)}
          </button>
        </aside>
      </div>
    </div>
  );
}
