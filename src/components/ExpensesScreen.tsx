import { useEffect, useMemo, useState } from 'preact/hooks';
import { hasPermission } from '../auth/permissions';
import { expensesRepo } from '../db/repositories';
import { STRINGS } from '../i18n/strings';
import { recordExpense, voidExpense } from '../services/expenses';
import type { Expense, ExpenseCategory, Shift, User } from '../types/schema';
import { formatCentavos, formatManilaDateTime, parsePesosToCentavos } from '../utils/format';
import { toast } from '../utils/toast';
import { ArcGauge, HorizontalRankBars } from './Charts';
import { BentoGrid, EmptyState, HeroGaugeCard, HeroPrimaryCard, KpiCard } from './PageLayout';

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
      const msg = `Recorded expense: ${saved.description} (${formatCentavos(saved.amountCentavos)})`;
      setNotice(msg);
      toast.success(msg, 'Expense Recorded');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to record expense.';
      setError(msg);
      toast.error(msg);
    }
  }

  async function handleVoid(exp: Expense) {
    setError('');
    setNotice('');
    try {
      await voidExpense(currentUser, exp.id, 'Voided by owner');
      await refresh();
      const msg = `Voided expense: ${exp.description}`;
      setNotice(msg);
      toast.info(msg, 'Expense Voided');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to void expense.';
      setError(msg);
      toast.error(msg);
    }
  }

  const tillCentavos = useMemo(
    () =>
      activeExpenses.filter((e) => e.paidFromTill).reduce((sum, e) => sum + e.amountCentavos, 0),
    [activeExpenses],
  );
  const tillSharePct = totalCentavos > 0 ? Math.round((tillCentavos / totalCentavos) * 100) : 0;

  return (
    <BentoGrid>
      <HeroPrimaryCard
        tag="● Expense Tracker"
        title="Total Expenses:"
        highlightText={formatCentavos(totalCentavos)}
        subtitle="Record restocking, utilities, rent, salary, and repairs. Check “Paid from cash till” to deduct from the active shift."
      >
        <div class="btn-group">
          <span class="hero-pill-tag">{activeExpenses.length} active entries</span>
          <span class="hero-pill-tag">From Till: {formatCentavos(tillCentavos)}</span>
        </div>
      </HeroPrimaryCard>

      <HeroGaugeCard
        title="Paid From Till Share"
        badge={openShiftRecord ? 'Shift Open' : 'No Shift'}
        metrics={[
          { value: formatCentavos(tillCentavos), label: 'From Till' },
          { value: formatCentavos(totalCentavos - tillCentavos), label: 'External' },
          { value: activeExpenses.length, label: 'Entries' },
        ]}
      >
        <ArcGauge
          percent={tillSharePct}
          valueText={`${tillSharePct}%`}
          subText={`${formatCentavos(tillCentavos)} of ${formatCentavos(totalCentavos)}`}
        />
      </HeroGaugeCard>

      <section class="mini-kpi-grid" aria-label="Expense KPIs">
        <KpiCard
          icon="₱"
          label="Total Recorded"
          value={formatCentavos(totalCentavos)}
          subtext={`${activeExpenses.length} active entries`}
          sparkValues={[0, totalCentavos]}
          sparkColor="#723EC3"
        />
        <KpiCard
          icon="T"
          label="From Cash Till"
          value={formatCentavos(tillCentavos)}
          subtext={`${tillSharePct}% of total`}
          sparkValues={[0, tillCentavos]}
          sparkColor="#FFCF95"
        />
        <KpiCard
          icon="E"
          label="External / Bank"
          value={formatCentavos(totalCentavos - tillCentavos)}
          subtext="Not from till"
          sparkValues={[0, totalCentavos - tillCentavos]}
          sparkColor="#723EC3"
        />
        <KpiCard
          icon="★"
          label="Top Category"
          value={byCategoryRows[0]?.label ?? '—'}
          subtext={byCategoryRows[0]?.rightLabel ?? 'No entries'}
          sparkValues={byCategoryRows.slice(0, 4).map((r) => r.value)}
          sparkColor="#FFCF95"
        />
      </section>

      {notice && <p class="alert-success">{notice}</p>}
      {error && <p class="alert-error">{error}</p>}

      <div class="bento-left-group">
        <section class="card stack bento-col-primary">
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
                  placeholder="0.00"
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

        <section class="card stack bento-col-secondary bento-card-grow">
          <div class="list-row-plain">
            <h2>{STRINGS.expenses.recentHeading}</h2>
            <span class="mini-kpi-badge">{expenses.length} total</span>
          </div>
          {expenses.length === 0 ? (
            <EmptyState
              icon="₱"
              title={STRINGS.expenses.noExpenses}
              description="Log gym restocking, bills, or repairs so your monthly net profit stays accurate."
            />
          ) : (
            <div class="card-scroll-body data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Source</th>
                    {canVoid && <th>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {expenses.slice(0, 40).map((exp) => (
                    <tr key={exp.id}>
                      <td class="muted">{formatManilaDateTime(exp.createdAt)}</td>
                      <td>
                        <span class="mini-kpi-badge">
                          {STRINGS.expenses.categories[exp.category]}
                        </span>
                      </td>
                      <td>
                        <strong>{exp.description}</strong>
                        {exp.voided && <span class="status-pill status-expired"> VOIDED</span>}
                      </td>
                      <td>
                        <strong>{formatCentavos(exp.amountCentavos)}</strong>
                      </td>
                      <td>
                        <span
                          class={`status-pill ${exp.paidFromTill ? 'status-active' : 'status-expiring'}`}
                        >
                          {exp.paidFromTill ? 'Cash Till' : 'External'}
                        </span>
                      </td>
                      {canVoid && (
                        <td>
                          {!exp.voided && (
                            <button
                              type="button"
                              class="btn btn-sm"
                              onClick={() => handleVoid(exp)}
                            >
                              Void
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div class="bento-col-aside">
        <section class="card stack bento-card-grow">
          <div class="list-row-plain">
            <h2>By Category</h2>
            <span class="mini-kpi-badge">{byCategoryRows.length} active</span>
          </div>
          {byCategoryRows.length === 0 ? (
            <EmptyState
              icon="★"
              title="No expenses recorded yet"
              description="Once expenses are logged, category totals will appear here."
            />
          ) : (
            <HorizontalRankBars rows={byCategoryRows} emptyText="No expenses recorded yet." />
          )}
        </section>
      </div>
    </BentoGrid>
  );
}
