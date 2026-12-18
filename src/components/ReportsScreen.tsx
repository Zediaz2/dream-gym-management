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
import {
  ArcGauge,
  DonutChart,
  HorizontalRankBars,
  InteractiveAreaChart,
  InteractiveBarChart,
  SplitBar,
} from './Charts';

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
  return `${h12}${period}`;
}

export function ReportsScreen({ currentUser, settings }: ReportsScreenProps) {
  const today = toManilaDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedMonth, setSelectedMonth] = useState(today.slice(0, 7));
  const [chartView, setChartView] = useState<'growth' | 'days' | 'hours'>('growth');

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

  const activeMembersCount = useMemo(
    () => members.filter((m) => m.active).length - expiringMembers.length,
    [members, expiringMembers.length],
  );

  if (!hasPermission(currentUser.role, 'view_reports')) {
    return (
      <section class="card">
        <p class="alert-error">{STRINGS.reports.accessDenied}</p>
      </section>
    );
  }

  const profitMarginPct =
    monthly.incomeCentavos > 0
      ? Math.max(0, Math.round((monthly.profitCentavos / monthly.incomeCentavos) * 100))
      : 0;

  const dayBars = [...attendance.byDay]
    .slice(0, 7)
    .reverse()
    .map((d, _, arr) => {
      const peak = Math.max(...arr.map((x) => x.count));
      return {
        label: d.date.slice(5),
        value: d.count,
        valueLabel: `${d.count}`,
        highlight: d.count === peak && d.count > 0,
      };
    });

  const hourBars = [...attendance.byHour]
    .sort((a, b) => a.hour - b.hour)
    .map((h) => {
      const peak = attendance.byHour[0]?.count ?? 0;
      return {
        label: formatHourLabel(h.hour),
        value: h.count,
        valueLabel: `${h.count}`,
        highlight: h.count === peak && h.count > 0,
      };
    });

  return (
    <div class="stack">
      {/* Reference Hero Row: Violet Summary + Dark Profit Margin Gauge */}
      <section class="hero-row">
        <div class="hero-violet-card">
          <div class="stack">
            <span class="hero-pill-tag">● Owner Reports · {selectedMonth}</span>
            <h2 class="hero-big-title">
              Monthly Net Profit: {formatCentavos(monthly.profitCentavos)}
            </h2>
            <p class="muted">
              Income {formatCentavos(monthly.incomeCentavos)} minus expenses{' '}
              {formatCentavos(monthly.expensesCentavos)} across entrances, memberships, and sachets.
            </p>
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
        </div>

        <div class="hero-dark-card">
          <div class="list-row-plain">
            <strong>Profit Margin</strong>
            <span class="muted">{selectedMonth}</span>
          </div>
          <ArcGauge
            percent={profitMarginPct}
            valueText={`${profitMarginPct}%`}
            subText={`${formatCentavos(monthly.profitCentavos)} net`}
          />
          <div class="hero-dark-metrics">
            <div>
              <strong>{formatCentavos(monthly.incomeCentavos)}</strong>
              <span>Income</span>
            </div>
            <div>
              <strong>{formatCentavos(monthly.expensesCentavos)}</strong>
              <span>Expenses</span>
            </div>
            <div>
              <strong>{attendance.totalEntrances}</strong>
              <span>Visits</span>
            </div>
          </div>
        </div>
      </section>

      {/* Reference 4-card Mini KPI Strip */}
      <section class="mini-kpi-grid" aria-label="Owner KPIs">
        <div class="mini-kpi-card">
          <div class="mini-kpi-head">
            <span class="mini-kpi-icon">₱</span>
            <span class="mini-kpi-badge">{daily.date.slice(5)}</span>
          </div>
          <div class="mini-kpi-val">{formatCentavos(daily.totalCentavos)}</div>
          <span class="muted">Daily income</span>
        </div>
        <div class="mini-kpi-card">
          <div class="mini-kpi-head">
            <span class="mini-kpi-icon">G</span>
            <span class="mini-kpi-badge">GCash</span>
          </div>
          <div class="mini-kpi-val">{formatCentavos(daily.gcashCentavos)}</div>
          <span class="muted">Cash: {formatCentavos(daily.cashCentavos)}</span>
        </div>
        <div class="mini-kpi-card">
          <div class="mini-kpi-head">
            <span class="mini-kpi-icon">★</span>
            <span class="mini-kpi-badge">{selectedMonth}</span>
          </div>
          <div class="mini-kpi-val">{bestSellers[0]?.productName ?? '—'}</div>
          <span class="muted">Top selling item</span>
        </div>
        <div class="mini-kpi-card">
          <div class="mini-kpi-head">
            <span class="mini-kpi-icon">!</span>
            <span class="mini-kpi-badge">Alert</span>
          </div>
          <div class="mini-kpi-val">{expiringMembers.length}</div>
          <span class="muted">Expiring / expired</span>
        </div>
      </section>

      {/* Reference Main Bento Row */}
      <div class="bento-split">
        <div class="stack">
          <section class="card stack">
            <div class="list-row-plain">
              <div>
                <h2>{STRINGS.reports.attendanceHeading}</h2>
                <span class="muted">
                  {attendance.totalEntrances} entrances in {selectedMonth}
                </span>
              </div>
              <div class="btn-group">
                <button
                  type="button"
                  class={`btn btn-sm btn-pill ${chartView === 'growth' ? 'btn-primary' : ''}`}
                  onClick={() => setChartView('growth')}
                >
                  Trend
                </button>
                <button
                  type="button"
                  class={`btn btn-sm btn-pill ${chartView === 'days' ? 'btn-primary' : ''}`}
                  onClick={() => setChartView('days')}
                >
                  Days
                </button>
                <button
                  type="button"
                  class={`btn btn-sm btn-pill ${chartView === 'hours' ? 'btn-primary' : ''}`}
                  onClick={() => setChartView('hours')}
                >
                  Hours
                </button>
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
            </div>

            {chartView === 'growth' ? (
              <InteractiveAreaChart
                emptyText={`No entrances recorded in ${selectedMonth}.`}
                unitLabel="visits"
                data={dayBars}
              />
            ) : (
              <InteractiveBarChart
                emptyText={`No entrances recorded in ${selectedMonth}.`}
                unitLabel="visits"
                data={chartView === 'days' ? dayBars : hourBars}
              />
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
                  color: '#723EC3',
                  displayValue: formatCentavos(daily.entranceCentavos),
                },
                {
                  label: 'Memberships',
                  value: daily.membershipCentavos,
                  color: '#FFCF95',
                  displayValue: formatCentavos(daily.membershipCentavos),
                },
                {
                  label: 'Products',
                  value: daily.productsCentavos,
                  color: '#FFF0D9',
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
            <h2>Membership Mix</h2>
            <DonutChart
              centerLabel={members.filter((m) => m.active).length}
              centerSublabel="members"
              segments={[
                { label: 'Active', value: Math.max(0, activeMembersCount), color: '#635bff' },
                {
                  label: 'Expiring',
                  value: expiringMembers.filter((m) => m.status === 'expiring').length,
                  color: '#c7c2ff',
                },
                {
                  label: 'Expired',
                  value: expiringMembers.filter((m) => m.status === 'expired').length,
                  color: '#111216',
                },
              ]}
            />
          </section>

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
              rows={bestSellers.slice(0, 6).map((row) => ({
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
