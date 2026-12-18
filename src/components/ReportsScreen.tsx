import { useEffect, useMemo, useState } from 'preact/hooks';
import { hasPermission } from '../auth/permissions';
import {
  entrancesRepo,
  expensesRepo,
  membersRepo,
  membershipPaymentsRepo,
  salesRepo,
} from '../db/repositories';
import {
  buildAttendanceTrends,
  buildBestSellers,
  buildDailySummary,
  buildExpiringMembers,
  buildMonthlyReport,
  toCsv,
} from '../domain/reports';
import { STRINGS } from '../i18n/strings';
import type {
  Entrance,
  Expense,
  ExpenseCategory,
  GymSettings,
  Member,
  MembershipPayment,
  Sale,
  User,
} from '../types/schema';
import { formatCentavos, toManilaDateString } from '../utils/format';
import { HorizontalRankBars, Sparkline, SplitBar, VerticalBarChart } from './Charts';

interface ReportsScreenProps {
  currentUser: User;
  settings: GymSettings;
}

function downloadCsv(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function formatHourLabel(hour: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:00 ${period}`;
}

export function ReportsScreen({ currentUser, settings }: ReportsScreenProps) {
  const today = toManilaDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedMonth, setSelectedMonth] = useState(today.slice(0, 7));

  const [entrances, setEntrances] = useState<Entrance[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [payments, setPayments] = useState<MembershipPayment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [members, setMembers] = useState<Member[]>([]);

  useEffect(() => {
    Promise.all([
      entrancesRepo.getAll(),
      salesRepo.getAll(),
      membershipPaymentsRepo.getAll(),
      expensesRepo.getAll(),
      membersRepo.getAll(),
    ])
      .then(([e, s, p, ex, m]) => {
        setEntrances(e);
        setSales(s);
        setPayments(p);
        setExpenses(ex);
        setMembers(m);
      })
      .catch(console.error);
  }, []);

  const daily = useMemo(
    () => buildDailySummary(entrances, sales, payments, selectedDate),
    [entrances, sales, payments, selectedDate],
  );

  const monthly = useMemo(
    () => buildMonthlyReport(entrances, sales, payments, expenses, selectedMonth),
    [entrances, sales, payments, expenses, selectedMonth],
  );

  const bestSellers = useMemo(() => buildBestSellers(sales, selectedMonth), [sales, selectedMonth]);

  const expiringMembers = useMemo(
    () => buildExpiringMembers(members, today, settings.expiringSoonDays),
    [members, today, settings.expiringSoonDays],
  );

  const attendance = useMemo(
    () => buildAttendanceTrends(entrances, selectedMonth),
    [entrances, selectedMonth],
  );

  if (!hasPermission(currentUser.role, 'view_reports')) {
    return (
      <section class="card">
        <p class="alert-error">{STRINGS.reports.accessDenied}</p>
      </section>
    );
  }

  const attendanceSpark = [...attendance.byDay]
    .slice(0, 10)
    .reverse()
    .map((d) => d.count);

  return (
    <div class="stack">
      {/* Row 1: Top full-width banner */}
      <header class="bento-banner">
        <div>
          <h1>{STRINGS.reports.title}</h1>
          <span class="muted">Owner analytics · Daily sales, profit, and attendance</span>
        </div>
        <div class="btn-group">
          <input
            type="date"
            aria-label="Daily report date"
            value={selectedDate}
            onInput={(e) => setSelectedDate((e.target as HTMLInputElement).value)}
          />
          <input
            type="month"
            aria-label="Report month"
            value={selectedMonth}
            onInput={(e) => setSelectedMonth((e.target as HTMLInputElement).value)}
          />
        </div>
      </header>

      {/* Row 2: 3 equal Bento KPI cards */}
      <section class="bento-kpi-row" aria-label="Key metrics">
        <div class="kpi-card kpi-card-dark">
          <div class="kpi-top">
            <div>
              <div class="kpi-label">Net Profit ({monthly.yearMonth})</div>
              <div class="kpi-value">{formatCentavos(monthly.profitCentavos)}</div>
            </div>
          </div>
          <SplitBar
            segments={[
              {
                label: 'Income',
                value: monthly.incomeCentavos,
                color: '#10b981',
                displayValue: formatCentavos(monthly.incomeCentavos),
              },
              {
                label: 'Expenses',
                value: monthly.expensesCentavos,
                color: '#ef4444',
                displayValue: formatCentavos(monthly.expensesCentavos),
              },
            ]}
          />
        </div>

        <div class="kpi-card kpi-card-blue">
          <div class="kpi-top">
            <div>
              <div class="kpi-label">Daily Income ({daily.date})</div>
              <div class="kpi-value">{formatCentavos(daily.totalCentavos)}</div>
            </div>
          </div>
          <SplitBar
            segments={[
              {
                label: 'Cash',
                value: daily.cashCentavos,
                color: '#10b981',
                displayValue: formatCentavos(daily.cashCentavos),
              },
              {
                label: 'GCash',
                value: daily.gcashCentavos,
                color: '#007dfe',
                displayValue: formatCentavos(daily.gcashCentavos),
              },
            ]}
          />
        </div>

        <div class="kpi-card kpi-card-amber">
          <div class="kpi-top">
            <div>
              <div class="kpi-label">Monthly Entrances</div>
              <div class="kpi-value">{attendance.totalEntrances}</div>
            </div>
            <Sparkline values={attendanceSpark} color="#f59e0b" />
          </div>
          <span class="muted">{expiringMembers.length} expiring / expired to follow up</span>
        </div>
      </section>

      {/* Row 3: Wide left charts + Right rankings & expiring watchlist */}
      <div class="bento-split">
        <div class="stack">
          <section class="card stack">
            <div class="list-row-plain">
              <h2>{STRINGS.reports.attendanceHeading}</h2>
              <button
                type="button"
                class="btn btn-sm"
                onClick={() =>
                  downloadCsv(
                    `attendance-${selectedMonth}.csv`,
                    toCsv(
                      ['Date', 'Entrances'],
                      attendance.byDay.map((d) => [d.date, d.count]),
                    ),
                  )
                }
              >
                {STRINGS.reports.exportCsvBtn}
              </button>
            </div>
            <h3>Daily Check-ins & Walk-ins</h3>
            <VerticalBarChart
              emptyText={`No entrances recorded in ${selectedMonth}.`}
              data={[...attendance.byDay]
                .slice(0, 14)
                .reverse()
                .map((d, _, arr) => {
                  const peak = Math.max(...arr.map((x) => x.count));
                  return {
                    label: d.date.slice(5),
                    value: d.count,
                    highlight: d.count === peak && d.count > 0,
                  };
                })}
            />
            {attendance.byHour.length > 0 && (
              <div class="stack">
                <h3>Busiest Hours</h3>
                <VerticalBarChart
                  data={[...attendance.byHour]
                    .sort((a, b) => a.hour - b.hour)
                    .map((h) => {
                      const peak = attendance.byHour[0]?.count ?? 0;
                      return {
                        label: formatHourLabel(h.hour).replace(':00 ', ''),
                        value: h.count,
                        highlight: h.count === peak && h.count > 0,
                      };
                    })}
                />
              </div>
            )}
          </section>

          <section class="card stack">
            <div class="list-row-plain">
              <h2>{STRINGS.reports.dailyHeading}</h2>
              <button
                type="button"
                class="btn btn-sm"
                onClick={() =>
                  downloadCsv(
                    `daily-summary-${daily.date}.csv`,
                    toCsv(
                      [
                        'Date',
                        'Entrances',
                        'Memberships',
                        'Products',
                        'Total',
                        'Cash',
                        'GCash',
                        'Maya',
                      ],
                      [
                        [
                          daily.date,
                          formatCentavos(daily.entranceCentavos),
                          formatCentavos(daily.membershipCentavos),
                          formatCentavos(daily.productsCentavos),
                          formatCentavos(daily.totalCentavos),
                          formatCentavos(daily.cashCentavos),
                          formatCentavos(daily.gcashCentavos),
                          formatCentavos(daily.mayaCentavos),
                        ],
                      ],
                    ),
                  )
                }
              >
                {STRINGS.reports.exportCsvBtn}
              </button>
            </div>
            <SplitBar
              segments={[
                {
                  label: 'Walk-ins',
                  value: daily.entranceCentavos,
                  color: '#10b981',
                  displayValue: formatCentavos(daily.entranceCentavos),
                },
                {
                  label: 'Memberships',
                  value: daily.membershipCentavos,
                  color: '#f59e0b',
                  displayValue: formatCentavos(daily.membershipCentavos),
                },
                {
                  label: 'Products',
                  value: daily.productsCentavos,
                  color: '#06b6d4',
                  displayValue: formatCentavos(daily.productsCentavos),
                },
              ]}
            />
            <div class="list-row-plain">
              <h2>{STRINGS.reports.monthlyHeading}</h2>
              <button
                type="button"
                class="btn btn-sm"
                onClick={() =>
                  downloadCsv(
                    `monthly-profit-${monthly.yearMonth}.csv`,
                    toCsv(
                      ['Month', 'Income', 'Expenses', 'Profit'],
                      [
                        [
                          monthly.yearMonth,
                          formatCentavos(monthly.incomeCentavos),
                          formatCentavos(monthly.expensesCentavos),
                          formatCentavos(monthly.profitCentavos),
                        ],
                      ],
                    ),
                  )
                }
              >
                {STRINGS.reports.exportCsvBtn}
              </button>
            </div>
            <div class="muted">
              {(Object.keys(monthly.expensesByCategory) as ExpenseCategory[])
                .filter((cat) => monthly.expensesByCategory[cat] > 0)
                .map(
                  (cat) =>
                    `${STRINGS.expenses.categories[cat]}: ${formatCentavos(monthly.expensesByCategory[cat])}`,
                )
                .join(' · ') || 'No expenses in this month.'}
            </div>
          </section>
        </div>

        <div class="stack">
          <section class="card stack">
            <div class="list-row-plain">
              <h2>{STRINGS.reports.bestSellersHeading}</h2>
              <button
                type="button"
                class="btn btn-sm"
                onClick={() =>
                  downloadCsv(
                    `best-sellers-${selectedMonth}.csv`,
                    toCsv(
                      ['Product', 'Quantity', 'Revenue'],
                      bestSellers.map((r) => [
                        r.productName,
                        r.quantity,
                        formatCentavos(r.revenueCentavos),
                      ]),
                    ),
                  )
                }
              >
                {STRINGS.reports.exportCsvBtn}
              </button>
            </div>
            <HorizontalRankBars
              emptyText={`No product sales in ${selectedMonth}.`}
              rows={bestSellers.slice(0, 8).map((row) => ({
                label: row.productName,
                value: row.quantity,
                rightLabel: `${row.quantity} sold · ${formatCentavos(row.revenueCentavos)}`,
              }))}
            />
          </section>

          <section class="card stack">
            <div class="list-row-plain">
              <h2>{STRINGS.reports.expiringHeading}</h2>
              <button
                type="button"
                class="btn btn-sm"
                onClick={() =>
                  downloadCsv(
                    `expiring-members-${today}.csv`,
                    toCsv(
                      ['Name', 'Contact', 'Expiry Date', 'Status'],
                      expiringMembers.map((m) => [m.name, m.contact ?? '', m.expiryDate, m.status]),
                    ),
                  )
                }
              >
                {STRINGS.reports.exportCsvBtn}
              </button>
            </div>
            {expiringMembers.length === 0 ? (
              <p class="muted">No expiring or expired members.</p>
            ) : (
              <ul class="list">
                {expiringMembers.map((m) => (
                  <li key={m.id} class="list-row">
                    <div>
                      <strong>{m.name}</strong>
                      {m.contact && <span class="muted"> · {m.contact}</span>}
                      <div class="muted">Expires: {m.expiryDate}</div>
                    </div>
                    <span class={`status-pill status-${m.status}`}>{m.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
