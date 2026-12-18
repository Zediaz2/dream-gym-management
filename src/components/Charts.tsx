export interface SplitSegment {
  label: string;
  value: number;
  color: string;
  displayValue: string;
}

export function SplitBar({ segments }: { segments: SplitSegment[] }) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);

  return (
    <div class="chart-split-wrap">
      <div class="chart-split-track" role="img" aria-label="Breakdown bar">
        {total === 0 ? (
          <div class="chart-split-empty" />
        ) : (
          segments
            .filter((s) => s.value > 0)
            .map((s) => (
              <div
                key={s.label}
                class="chart-split-seg"
                style={{
                  width: `${(s.value / total) * 100}%`,
                  backgroundColor: s.color,
                }}
                title={`${s.label}: ${s.displayValue}`}
              />
            ))
        )}
      </div>
      <div class="chart-legend">
        {segments.map((s) => (
          <span key={s.label} class="chart-legend-item">
            <span class="chart-dot" style={{ backgroundColor: s.color }} />
            <span>{s.label}:</span>
            <strong>{s.displayValue}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Semi-circular arc gauge matching the dark "Monthly goal" card in the reference UI.
 */
export function ArcGauge({
  percent,
  valueText,
  subText,
}: {
  percent: number;
  valueText: string;
  subText: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 46;
  const cx = 60;
  const cy = 58;
  const arcLen = Math.PI * r;
  const dash = (clamped / 100) * arcLen;

  return (
    <div class="gauge-wrap">
      <svg viewBox="0 0 120 72" class="gauge-svg" role="img" aria-label={`${valueText} ${subText}`}>
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="#635bff"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${arcLen}`}
        />
        <text x={cx} y="49" textAnchor="middle" fontSize="20" fontWeight="800" fill="#ffffff">
          {valueText}
        </text>
        <text x={cx} y="63" textAnchor="middle" fontSize="7.5" fontWeight="500" fill="#9ca3af">
          {subText}
        </text>
      </svg>
    </div>
  );
}

export interface BarDatum {
  label: string;
  value: number;
  valueLabel?: string;
  highlight?: boolean;
}

/**
 * Capsule pill vertical bar chart matching "Weekly attendance" in the reference UI.
 */
export function PillBarChart({
  data,
  height = 176,
  emptyText = 'No data yet',
}: {
  data: BarDatum[];
  height?: number;
  emptyText?: string;
}) {
  if (data.length === 0) {
    return <p class="muted">{emptyText}</p>;
  }

  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const minSlots = Math.max(7, data.length);
  const width = Math.max(360, minSlots * 50);
  const padTop = 30;
  const padBottom = 26;
  const plotHeight = height - padTop - padBottom;
  const slotWidth = width / minSlots;
  const barWidth = 22;

  return (
    <div class="chart-scroll">
      <svg viewBox={`0 0 ${width} ${height}`} class="chart-svg" role="img" aria-label="Bar chart">
        {data.map((d, i) => {
          const x = i * slotWidth + (slotWidth - barWidth) / 2;
          const barH = d.value > 0 ? Math.max(10, (d.value / maxVal) * plotHeight) : 0;
          const y = padTop + plotHeight - barH;
          const fill = d.highlight ? '#635bff' : '#9b95ff';
          const bgCapH = Math.max(barH + 18, plotHeight * 0.68);
          const bgCapY = padTop + plotHeight - bgCapH;

          return (
            <g key={d.label}>
              <rect x={x} y={bgCapY} width={barWidth} height={bgCapH} rx="8" fill="#f0efff" />
              {barH > 0 && <rect x={x} y={y} width={barWidth} height={barH} rx="8" fill={fill} />}
              {d.highlight && d.value > 0 && (
                <g>
                  <rect
                    x={x + barWidth / 2 - 20}
                    y={Math.max(2, y - 24)}
                    width="40"
                    height="18"
                    rx="9"
                    fill="#111216"
                  />
                  <text
                    x={x + barWidth / 2}
                    y={Math.max(14, y - 12)}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="700"
                    fill="#ffffff"
                  >
                    {d.valueLabel ?? d.value}
                  </text>
                </g>
              )}
              {!d.highlight && d.value > 0 && (
                <text
                  x={x + barWidth / 2}
                  y={y - 6}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill="#64748b"
                >
                  {d.valueLabel ?? d.value}
                </text>
              )}
              <text
                x={x + barWidth / 2}
                y={height - 6}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight={d.highlight ? '700' : '500'}
                fill={d.highlight ? '#111216' : '#6b7280'}
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

/**
 * Clean centered donut chart matching "Membership mix" in the reference UI.
 */
export function DonutChart({
  segments,
  centerLabel,
  centerSublabel,
}: {
  segments: DonutSegment[];
  centerLabel: string | number;
  centerSublabel: string;
}) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div class="donut-stack">
      <div class="donut-center-wrap">
        <svg viewBox="0 0 120 120" class="donut-svg" role="img" aria-label={centerSublabel}>
          <circle cx="60" cy="60" r={radius} fill="none" stroke="#edeaff" strokeWidth="14" />
          {total > 0 &&
            segments
              .filter((s) => s.value > 0)
              .map((s) => {
                const dash = (s.value / total) * circumference;
                const currentOffset = offset;
                offset += dash;
                return (
                  <circle
                    key={s.label}
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="14"
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={-currentOffset}
                    transform="rotate(-90 60 60)"
                  />
                );
              })}
          <text x="60" y="57" textAnchor="middle" fontSize="20" fontWeight="800" fill="#111216">
            {centerLabel}
          </text>
          <text x="60" y="72" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#6b7280">
            {centerSublabel}
          </text>
        </svg>
      </div>
      <div class="donut-legend-list">
        {segments.map((s) => {
          const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
          return (
            <div key={s.label} class="donut-legend-row">
              <span class="chart-legend-item">
                <span class="chart-dot" style={{ backgroundColor: s.color }} />
                <span>{s.label}</span>
              </span>
              <strong>
                {s.value} <span class="muted">({pct}%)</span>
              </strong>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalRankBars({
  rows,
  emptyText = 'No items yet',
}: {
  rows: Array<{ label: string; value: number; rightLabel: string }>;
  emptyText?: string;
}) {
  if (rows.length === 0) return <p class="muted">{emptyText}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));

  return (
    <div class="rank-list">
      {rows.map((r, idx) => (
        <div key={r.label} class="rank-row">
          <div class="list-row-plain">
            <span class="rank-label-row">
              <span class="rank-badge">{String(idx + 1).padStart(2, '0')}</span>
              <strong>{r.label}</strong>
            </span>
            <span class="muted">{r.rightLabel}</span>
          </div>
          <div class="rank-track">
            <div
              class="rank-fill"
              style={{
                width: `${Math.max(6, (r.value / max) * 100)}%`,
                backgroundColor: idx === 0 ? '#635bff' : '#a5a0ff',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
