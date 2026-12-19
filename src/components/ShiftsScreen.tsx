import { useEffect, useState } from 'preact/hooks';
import { hasPermission } from '../auth/permissions';
import { shiftsRepo } from '../db/repositories';
import type { ShiftTotals } from '../domain/shifts';
import { STRINGS } from '../i18n/strings';
import { closeShift, getShiftLiveTotals, openShift } from '../services/shifts';
import type { GymSettings, Shift, User } from '../types/schema';
import { formatCentavos, formatManilaDateTime, parsePesosToCentavos } from '../utils/format';
import { toast } from '../utils/toast';
import { ArcGauge, SplitBar } from './Charts';
import { BentoGrid, EmptyState, HeroGaugeCard, HeroPrimaryCard, KpiCard } from './PageLayout';

interface ShiftsScreenProps {
  currentUser: User;
  settings: GymSettings;
  users: User[];
  openShiftRecord: Shift | null;
  onShiftChanged: (nextOpen: Shift | null) => void;
}

export function ShiftsScreen({
  currentUser,
  settings,
  users,
  openShiftRecord,
  onShiftChanged,
}: ShiftsScreenProps) {
  const [startingPesos, setStartingPesos] = useState('0');
  const [countedPesos, setCountedPesos] = useState('');
  const [notes, setNotes] = useState('');
  const [liveTotals, setLiveTotals] = useState<ShiftTotals | null>(null);
  const [history, setHistory] = useState<Shift[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const canViewHistory = hasPermission(currentUser.role, 'view_reports');

  async function refreshData() {
    if (openShiftRecord) {
      const totals = await getShiftLiveTotals(openShiftRecord);
      setLiveTotals(totals);
    } else {
      setLiveTotals(null);
    }

    if (canViewHistory) {
      const all = await shiftsRepo.getAll();
      setHistory(
        all
          .filter((s) => s.status === 'closed')
          .sort((a, b) => (b.closedAt ?? b.openedAt).localeCompare(a.closedAt ?? a.openedAt)),
      );
    }
  }

  useEffect(() => {
    refreshData().catch(console.error);
  }, [openShiftRecord, canViewHistory]);

  function userName(id?: string): string {
    if (!id) return 'Unknown';
    return users.find((u) => u.id === id)?.name ?? 'Unknown';
  }

  async function handleOpenShift(e: Event) {
    e.preventDefault();
    setError('');
    setNotice('');
    const centavos = parsePesosToCentavos(startingPesos);
    if (centavos === null) {
      setError('Enter a valid starting cash amount in pesos.');
      return;
    }
    try {
      const opened = await openShift(currentUser, centavos);
      onShiftChanged(opened);
      const msg = `Shift opened with ${formatCentavos(centavos)}.`;
      setNotice(msg);
      toast.success(msg, 'Shift Open');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to open shift.';
      setError(msg);
      toast.error(msg);
    }
  }

  async function handleCloseShift(e: Event) {
    e.preventDefault();
    if (!openShiftRecord) return;
    setError('');
    setNotice('');
    const counted = parsePesosToCentavos(countedPesos);
    if (counted === null) {
      setError('Enter a valid counted cash amount in pesos.');
      return;
    }
    try {
      const closed = await closeShift(currentUser, openShiftRecord.id, counted, notes);
      onShiftChanged(null);
      setCountedPesos('');
      setNotes('');
      const variance = closed.varianceCentavos ?? 0;
      const msg = `Shift closed. Variance: ${variance > 0 ? '+' : ''}${formatCentavos(variance)}.`;
      setNotice(msg);
      toast.success(msg, 'Shift Closed');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to close shift.';
      setError(msg);
      toast.error(msg);
    }
  }

  const totalShiftPayments =
    (liveTotals?.cashSalesCentavos ?? 0) +
    (liveTotals?.gcashTotalCentavos ?? 0) +
    (liveTotals?.mayaTotalCentavos ?? 0);
  const gcashSharePct =
    totalShiftPayments > 0
      ? Math.round(((liveTotals?.gcashTotalCentavos ?? 0) / totalShiftPayments) * 100)
      : 0;

  return (
    <BentoGrid>
      <HeroPrimaryCard
        tag={openShiftRecord ? '● Shift active' : '● Ready to open shift'}
        title={
          openShiftRecord && liveTotals
            ? `Expected Till: ${formatCentavos(liveTotals.expectedCashCentavos)}`
            : 'Open a Shift'
        }
        highlightText={openShiftRecord ? undefined : 'to Start'}
        subtitle={
          openShiftRecord
            ? `${STRINGS.shifts.openedByLabel}: ${userName(openShiftRecord.openedBy)} · ${formatManilaDateTime(openShiftRecord.openedAt)}`
            : 'Enter starting cash in the till before recording check-ins, walk-ins, or sales.'
        }
      >
        {openShiftRecord && liveTotals && (
          <SplitBar
            segments={[
              {
                label: 'Cash Sales',
                value: liveTotals.cashSalesCentavos,
                color: '#FFCF95',
                displayValue: formatCentavos(liveTotals.cashSalesCentavos),
              },
              {
                label: 'GCash',
                value: liveTotals.gcashTotalCentavos,
                color: '#723EC3',
                displayValue: formatCentavos(liveTotals.gcashTotalCentavos),
              },
              ...(settings.mayaEnabled
                ? [
                    {
                      label: 'Maya',
                      value: liveTotals.mayaTotalCentavos,
                      color: '#FFF0D9',
                      displayValue: formatCentavos(liveTotals.mayaTotalCentavos),
                    },
                  ]
                : []),
            ]}
          />
        )}
      </HeroPrimaryCard>

      <HeroGaugeCard
        title="Shift GCash Share"
        badge={openShiftRecord ? 'Live' : 'Closed'}
        metrics={[
          {
            value: openShiftRecord ? formatCentavos(openShiftRecord.startingCashCentavos) : '₱0',
            label: 'Start',
          },
          { value: formatCentavos(liveTotals?.cashSalesCentavos ?? 0), label: 'Cash Sales' },
          { value: formatCentavos(liveTotals?.cashExpensesCentavos ?? 0), label: 'Till Exp' },
        ]}
      >
        <ArcGauge
          percent={openShiftRecord ? gcashSharePct : 0}
          valueText={openShiftRecord ? `${gcashSharePct}%` : 'Closed'}
          subText={
            openShiftRecord && liveTotals
              ? `${formatCentavos(liveTotals.gcashTotalCentavos)} GCash`
              : 'No open shift'
          }
        />
      </HeroGaugeCard>

      <section class="mini-kpi-grid" aria-label="Shift cash summary">
        <KpiCard
          icon="₱"
          label="Starting Till"
          value={openShiftRecord ? formatCentavos(openShiftRecord.startingCashCentavos) : '₱0'}
          subtext={openShiftRecord ? 'Open shift' : 'No shift open'}
          sparkValues={[0, openShiftRecord ? openShiftRecord.startingCashCentavos : 0]}
          sparkColor="#723EC3"
        />
        <KpiCard
          icon="↗"
          label="Cash Sales"
          value={formatCentavos(liveTotals?.cashSalesCentavos ?? 0)}
          subtext="Added to till"
          sparkValues={[0, liveTotals?.cashSalesCentavos ?? 0]}
          sparkColor="#FFCF95"
        />
        <KpiCard
          icon="G"
          label="GCash Total"
          value={formatCentavos(liveTotals?.gcashTotalCentavos ?? 0)}
          subtext="Match GCash app"
          sparkValues={[0, liveTotals?.gcashTotalCentavos ?? 0]}
          sparkColor="#723EC3"
        />
        <KpiCard
          icon="✓"
          label="Expected Cash"
          value={formatCentavos(liveTotals?.expectedCashCentavos ?? 0)}
          subtext={`Past shifts: ${history.length}`}
          sparkValues={[0, liveTotals?.expectedCashCentavos ?? 0]}
          sparkColor="#FFCF95"
        />
      </section>

      {notice && <p class="alert-success">{notice}</p>}
      {error && <p class="alert-error">{error}</p>}

      <div class={canViewHistory ? 'bento-left-group' : 'bento-span-full'}>
        <section class="card stack bento-col-primary bento-card-grow">
          {!openShiftRecord ? (
            <form onSubmit={handleOpenShift} class="stack">
              <h2>{STRINGS.shifts.openHeading}</h2>
              <label class="field">
                <span>{STRINGS.shifts.startingCashLabel}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={startingPesos}
                  onInput={(e) => setStartingPesos((e.target as HTMLInputElement).value)}
                />
              </label>
              <button type="submit" class="btn btn-primary btn-lg btn-pill">
                {STRINGS.shifts.openBtn}
              </button>
            </form>
          ) : (
            <form onSubmit={handleCloseShift} class="stack">
              <h2>{STRINGS.shifts.closeHeading}</h2>
              <div class="grid-2">
                <label class="field">
                  <span>{STRINGS.shifts.countedCashLabel}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={countedPesos}
                    onInput={(e) => setCountedPesos((e.target as HTMLInputElement).value)}
                  />
                </label>
                <label class="field">
                  <span>{STRINGS.shifts.notesLabel}</span>
                  <input
                    type="text"
                    value={notes}
                    onInput={(e) => setNotes((e.target as HTMLInputElement).value)}
                  />
                </label>
              </div>
              <button type="submit" class="btn btn-primary btn-lg btn-pill">
                {STRINGS.shifts.closeBtn}
              </button>
            </form>
          )}
        </section>
      </div>

      {canViewHistory && (
        <div class="bento-col-aside">
          <section class="card stack bento-card-grow">
            <h2>{STRINGS.shifts.historyHeading}</h2>
            {history.length === 0 ? (
              <EmptyState
                icon="⏱"
                title={STRINGS.shifts.noHistory}
                description="Closed shifts and cash count variances will appear here."
              />
            ) : (
              <div class="card-scroll-body">
                <ul class="list">
                  {history.map((s) => {
                    const variance = s.varianceCentavos ?? 0;
                    const badgeClass =
                      variance === 0
                        ? 'status-active'
                        : variance > 0
                          ? 'status-expiring'
                          : 'status-expired';
                    const badgeText =
                      variance === 0
                        ? STRINGS.shifts.varianceExact
                        : variance > 0
                          ? `${STRINGS.shifts.varianceOver} +${formatCentavos(variance)}`
                          : `${STRINGS.shifts.varianceShort} ${formatCentavos(variance)}`;

                    return (
                      <li key={s.id} class="member-card">
                        <div class="list-row-plain">
                          <div>
                            <strong>{userName(s.openedBy)}</strong>
                            {s.closedBy && s.closedBy !== s.openedBy && (
                              <span class="muted"> → closed by {userName(s.closedBy)}</span>
                            )}
                            <div class="muted">
                              {formatManilaDateTime(s.openedAt)} —{' '}
                              {s.closedAt ? formatManilaDateTime(s.closedAt) : ''}
                            </div>
                          </div>
                          <span class={`status-pill ${badgeClass}`}>{badgeText}</span>
                        </div>
                        <div class="muted">
                          Expected: {formatCentavos(s.expectedCashCentavos ?? 0)} · Counted:{' '}
                          {formatCentavos(s.countedCashCentavos ?? 0)} · GCash:{' '}
                          {formatCentavos(s.gcashTotalCentavos ?? 0)}
                        </div>
                        {s.notes && <div class="muted">Note: {s.notes}</div>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}
    </BentoGrid>
  );
}
