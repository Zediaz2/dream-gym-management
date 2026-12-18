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
import { BentoGrid, EmptyState, HeroGaugeCard, HeroPrimaryCard, KpiCard } from './PageLayout';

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
    <BentoGrid>
      <HeroPrimaryCard
        tag={`● Owner Reports · ${selectedMonth}`}
        title="Monthly Net Profit:"
        highlightText={formatCentavos(monthly.profitCentavos)}
        subtitle={`Income ${formatCentavos(monthly.incomeCentavos)} minus expenses ${formatCentavos(monthly.expensesCentavos)} across entrances, memberships, and sachets.`}
      >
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
      </HeroPrimaryCard>

      <HeroGaugeCard
        title="Profit Margin"
        badge={selectedMonth}
        metrics={[
          { value: formatCentavos(monthly.incomeCentavos), label: 'Income' },
          { value: formatCentavos(monthly.expensesCentavos), label: 'Expenses' },
          { value: attendance.totalEntrances, label: 'Visits' },
        ]}
      >
        <ArcGauge
          percent={profitMarginPct}
          valueText={`${profitMarginPct}%`}
          subText={`${formatCentavos(monthly.profitCentavos)} net`}
        />
      </HeroGaugeCard>

      <section class="mini-kpi-grid" aria-label="Owner KPIs">
        <KpiCard
          icon="₱"
          label="Daily Income"
          value={formatCentavos(daily.totalCentavos)}
          subtext={daily.date.slice(5)}
          sparkValues={[0, daily.totalCentavos]}
          sparkColor="#723EC3"
        />
        <KpiCard
          icon="G"
          label="Daily GCash"
          value={formatCentavos(daily.gcashCentavos)}
          subtext={`Cash: ${formatCentavos(daily.cashCentavos)}`}
          sparkValues={[0, daily.gcashCentavos]}
          sparkColor="#FFCF95"
        />
        <KpiCard
          icon="★"
          label="Top Seller"
          value={bestSellers[0]?.productName ?? '—'}
          subtext={bestSellers[0] ? `${bestSellers[0].quantity} sold` : selectedMonth}
          sparkValues={bestSellers.slice(0, 5).map((b) => b.quantity)}
          sparkColor="#723EC3"
        />
        <KpiCard
          icon="!"
          label="Expiring / Expired"
          value={expiringMembers.length}
          subtext="Members to follow up"
          sparkValues={[0, expiringMembers.length]}
          sparkColor="#FFCF95"
        />
      </section>

      <div class="bento-left-group">
        <section class="card stack bento-col-primary">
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

          {attendance.byHour.length > 0 && (
            <div class="stack">
              <h3>Busiest Hours</h3>
              <HorizontalRankBars
                rows={attendance.byHour.slice(0, 4).map((h) => ({
                  label: formatHourLabel(h.hour),
                  value: h.count,
                  rightLabel: `${h.count} visits`,
                }))}
              />
            </div>
          )}
        </section>

        <div class="bento-col-secondary stack">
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
            <SplitBar
              segments={[
                {
                  label: 'Income',
                  value: monthly.incomeCentavos,
                  color: '#723EC3',
                  displayValue: formatCentavos(monthly.incomeCentavos),
                },
                {
                  label: 'Expenses',
                  value: monthly.expensesCentavos,
                  color: '#FFCF95',
                  displayValue: formatCentavos(monthly.expensesCentavos),
                },
              ]}
            />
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

          <section class="card stack bento-card-grow">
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
        </div>
      </div>

      <div class="bento-col-aside">
        <section class="card stack">
          <h2>Membership Mix</h2>
          <DonutChart
            centerLabel={members.filter((m) => m.active).length}
            centerSublabel="members"
            segments={[
              { label: 'Active', value: Math.max(0, activeMembersCount), color: '#723EC3' },
              {
                label: 'Expiring',
                value: expiringMembers.filter((m) => m.status === 'expiring').length,
                color: '#FFCF95',
              },
              {
                label: 'Expired',
                value: expiringMembers.filter((m) => m.status === 'expired').length,
                color: '#333D6D',
              },
            ]}
          />
        </section>

        <section class="card stack bento-card-grow">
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
            <EmptyState
              icon="✓"
              title="All members are up to date"
              description="Members expiring soon or already expired will appear here for follow-up."
            />
          ) : (
            <div class="card-scroll-body">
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
            </div>
          )}
        </section>
      </div>
    </BentoGrid>
  );
}
