import { useEffect, useMemo, useState } from 'preact/hooks';
import { hasPermission } from '../auth/permissions';
import { expensesRepo } from '../db/repositories';
import { STRINGS } from '../i18n/strings';
import { recordExpense, voidExpense } from '../services/expenses';
import type { Expense, ExpenseCategory, Shift, User } from '../types/schema';
import { formatCentavos, formatManilaDateTime, parsePesosToCentavos } from '../utils/format';
import { ArcGauge, HorizontalRankBars } from './Charts';

interface ExpensesScreenProps {
  currentUser: User;
  openShiftRecord: Shift | null;
}

const CATEGORIES: ExpenseCategory[] = [
  'restocking',
  'electricity',
  'rent',
  'salary',
  'repairs',
  'other',
];

export function ExpensesScreen({ currentUser, openShiftRecord }: ExpensesScreenProps) {
  const [category, setCategory] = useState<ExpenseCategory>('restocking');
  const [description, setDescription] = useState('');
  const [amountPesos, setAmountPesos] = useState('');
  const [paidFromTill, setPaidFromTill] = useState(Boolean(openShiftRecord));
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function refresh() {
    const all = await expensesRepo.getAll();
    setExpenses(all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }

  useEffect(() => {
    refresh().catch(console.error);
  }, []);

  const activeExpenses = useMemo(() => expenses.filter((e) => !e.voided), [expenses]);

  const totalCentavos = useMemo(
    () => activeExpenses.reduce((sum, e) => sum + e.amountCentavos, 0),
    [activeExpenses],
  );

  const byCategoryRows = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    for (const e of activeExpenses) {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amountCentavos);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([cat, amt]) => ({
        label: STRINGS.expenses.categories[cat],
        value: amt,
        rightLabel: formatCentavos(amt),
      }));
  }, [activeExpenses]);

  if (!hasPermission(currentUser.role, 'record_expense')) {
    return (
      <section class="card">
        <p class="alert-error">{STRINGS.expenses.accessDenied}</p>
      </section>
    );
  }

  const canVoid = hasPermission(currentUser.role, 'void_approve');

  async function handleSubmit(e: Event) {
    e.preventDefault();
    setError('');
    setNotice('');

    const centavos = parsePesosToCentavos(amountPesos);
    if (centavos === null || centavos <= 0) {
      setError('Enter a valid expense amount greater than zero.');
      return;
    }

    try {
      const saved = await recordExpense(currentUser, {
        category,
        description,
        amountCentavos: centavos,
        paidFromTill,
        shiftId: paidFromTill ? openShiftRecord?.id : undefined,
      });
      setDescription('');
      setAmountPesos('');
      await refresh();
      setNotice(`Recorded expense: ${saved.description} (${formatCentavos(saved.amountCentavos)})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record expense.');
    }
  }

  async function handleVoid(exp: Expense) {
    setError('');
    setNotice('');
    try {
      await voidExpense(currentUser, exp.id, 'Voided by owner');
      await refresh();
      setNotice(`Voided expense: ${exp.description}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to void expense.');
    }
  }

  const tillCentavos = useMemo(
    () =>
      activeExpenses.filter((e) => e.paidFromTill).reduce((sum, e) => sum + e.amountCentavos, 0),
    [activeExpenses],
  );
  const tillSharePct = totalCentavos > 0 ? Math.round((tillCentavos / totalCentavos) * 100) : 0;

  return (
    <div class="stack">
      {/* Consistent Hero Row matching all screens */}
      <section class="hero-row">
        <div class="hero-violet-card">
          <div class="stack">
            <span class="hero-pill-tag">● Expense Tracker</span>
            <h2 class="hero-big-title">Total Expenses: {formatCentavos(totalCentavos)}</h2>
            <p class="muted">
              Record restocking, utilities, rent, salary, and repairs. Check &ldquo;Paid from cash
              till&rdquo; to deduct from the active shift.
            </p>
          </div>
          <div class="btn-group">
            <span class="hero-pill-tag">{activeExpenses.length} active entries</span>
            <span class="hero-pill-tag">From Till: {formatCentavos(tillCentavos)}</span>
          </div>
        </div>

        <div class="hero-dark-card">
          <div class="list-row-plain">
            <strong>Paid From Till Share</strong>
            <span class="muted">{openShiftRecord ? 'Shift Open' : 'No Shift'}</span>
          </div>
          <ArcGauge
            percent={tillSharePct}
            valueText={`${tillSharePct}%`}
            subText={`${formatCentavos(tillCentavos)} of ${formatCentavos(totalCentavos)}`}
          />
          <div class="hero-dark-metrics">
            <div>
              <strong>{formatCentavos(tillCentavos)}</strong>
              <span>From Till</span>
            </div>
            <div>
              <strong>{formatCentavos(totalCentavos - tillCentavos)}</strong>
              <span>External</span>
            </div>
            <div>
              <strong>{activeExpenses.length}</strong>
              <span>Entries</span>
            </div>
          </div>
        </div>
      </section>

      {notice && <p class="alert-success">{notice}</p>}
      {error && <p class="alert-error">{error}</p>}

      <div class="bento-split">
        <div class="stack">
          <section class="card stack">
            <h2>Record New Expense</h2>
            <form onSubmit={handleSubmit} class="stack">
              <div class="grid-2">
                <label class="field">
                  <span>{STRINGS.expenses.categoryLabel}</span>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory((e.target as HTMLSelectElement).value as ExpenseCategory)
                    }
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {STRINGS.expenses.categories[c]}
                      </option>
                    ))}
                  </select>
                </label>
                <label class="field">
                  <span>{STRINGS.expenses.amountLabel}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={amountPesos}
                    onInput={(e) => setAmountPesos((e.target as HTMLInputElement).value)}
                  />
                </label>
              </div>
              <label class="field">
                <span>{STRINGS.expenses.descriptionLabel}</span>
                <input
                  type="text"
                  required
                  placeholder={STRINGS.expenses.descriptionPlaceholder}
                  value={description}
                  onInput={(e) => setDescription((e.target as HTMLInputElement).value)}
                />
              </label>
              <label class="checkbox-row">
                <input
                  type="checkbox"
                  checked={paidFromTill}
                  onChange={(e) => setPaidFromTill((e.target as HTMLInputElement).checked)}
                />
                <span>{STRINGS.expenses.paidFromTillLabel}</span>
              </label>
              <button type="submit" class="btn btn-primary btn-lg btn-pill">
                {STRINGS.expenses.saveBtn}
              </button>
            </form>
          </section>

          <section class="card stack">
            <h2>{STRINGS.expenses.recentHeading}</h2>
            {expenses.length === 0 ? (
              <p class="muted">{STRINGS.expenses.noExpenses}</p>
            ) : (
              <ul class="list">
                {expenses.slice(0, 30).map((exp) => (
                  <li key={exp.id} class="list-row">
                    <div>
                      <strong>{exp.description}</strong> — {formatCentavos(exp.amountCentavos)}
                      <span class="muted">
                        {' '}
                        ({STRINGS.expenses.categories[exp.category]}
                        {exp.paidFromTill ? ' · Till' : ''})
                      </span>
                      {exp.voided && <span class="status-pill status-expired"> VOIDED</span>}
                      <div class="muted">{formatManilaDateTime(exp.createdAt)}</div>
                    </div>
                    {canVoid && !exp.voided && (
                      <button type="button" class="btn btn-sm" onClick={() => handleVoid(exp)}>
                        Void
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div class="stack">
          <section class="card-charcoal stack">
            <span class="hero-pill-tag">Total Recorded</span>
            <h2 class="hero-big-title">{formatCentavos(totalCentavos)}</h2>
            <p class="muted">{activeExpenses.length} active expense entries</p>
          </section>

          <section class="card stack">
            <h2>By Category</h2>
            <HorizontalRankBars rows={byCategoryRows} emptyText="No expenses recorded yet." />
          </section>
        </div>
      </div>
    </div>
  );
}
