import { useEffect, useState } from 'preact/hooks';
import { hasPermission } from '../auth/permissions';
import { shiftsRepo } from '../db/repositories';
import type { ShiftTotals } from '../domain/shifts';
import { STRINGS } from '../i18n/strings';
import { closeShift, getShiftLiveTotals, openShift } from '../services/shifts';
import type { GymSettings, Shift, User } from '../types/schema';
import { formatCentavos, formatManilaDateTime, parsePesosToCentavos } from '../utils/format';
import { SplitBar } from './Charts';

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
      setNotice(`Shift opened with ${formatCentavos(centavos)}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open shift.');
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
      setNotice(`Shift closed. Variance: ${variance > 0 ? '+' : ''}${formatCentavos(variance)}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to close shift.');
    }
  }

  return (
    <div class="stack">
      <section class="card stack">
        <h1>{STRINGS.shifts.title}</h1>
        {notice && <p class="alert-success">{notice}</p>}
        {error && <p class="alert-error">{error}</p>}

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
            <button type="submit" class="btn btn-primary btn-lg">
              {STRINGS.shifts.openBtn}
            </button>
          </form>
        ) : (
          <div class="stack">
            <h2>{STRINGS.shifts.currentHeading}</h2>
            <p class="muted">
              {STRINGS.shifts.openedByLabel}: <strong>{userName(openShiftRecord.openedBy)}</strong>{' '}
              · {formatManilaDateTime(openShiftRecord.openedAt)}
            </p>

            {liveTotals && (
              <div class="stack">
                <div class="kpi-strip">
                  <div class="kpi-card kpi-card-dark">
                    <span class="muted">{STRINGS.shifts.expectedCashLabel}</span>
                    <span class="kpi-value">{formatCentavos(liveTotals.expectedCashCentavos)}</span>
                    <span class="muted">
                      Start {formatCentavos(openShiftRecord.startingCashCentavos)} + Sales{' '}
                      {formatCentavos(liveTotals.cashSalesCentavos)} − Exp{' '}
                      {formatCentavos(liveTotals.cashExpensesCentavos)}
                    </span>
                  </div>
                  <div class="kpi-card">
                    <span class="muted">{STRINGS.shifts.gcashTotalLabel}</span>
                    <span class="kpi-value">{formatCentavos(liveTotals.gcashTotalCentavos)}</span>
                    <span class="muted">Verify against GCash app</span>
                  </div>
                </div>
                <SplitBar
                  segments={[
                    {
                      label: 'Cash Sales',
                      value: liveTotals.cashSalesCentavos,
                      color: '#10b981',
                      displayValue: formatCentavos(liveTotals.cashSalesCentavos),
                    },
                    {
                      label: 'GCash',
                      value: liveTotals.gcashTotalCentavos,
                      color: '#007dfe',
                      displayValue: formatCentavos(liveTotals.gcashTotalCentavos),
                    },
                    ...(settings.mayaEnabled
                      ? [
                          {
                            label: 'Maya',
                            value: liveTotals.mayaTotalCentavos,
                            color: '#f59e0b',
                            displayValue: formatCentavos(liveTotals.mayaTotalCentavos),
                          },
                        ]
                      : []),
                  ]}
                />
              </div>
            )}

            <form onSubmit={handleCloseShift} class="stack">
              <h3>{STRINGS.shifts.closeHeading}</h3>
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
              <button type="submit" class="btn btn-primary btn-lg">
                {STRINGS.shifts.closeBtn}
              </button>
            </form>
          </div>
        )}
      </section>

      {canViewHistory && (
        <section class="card stack">
          <h2>{STRINGS.shifts.historyHeading}</h2>
          {history.length === 0 ? (
            <p class="muted">{STRINGS.shifts.noHistory}</p>
          ) : (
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
          )}
        </section>
      )}
    </div>
  );
}
