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

export interface BarDatum {
  label: string;
  value: number;
  valueLabel?: string;
  highlight?: boolean;
}

export function VerticalBarChart({
  data,
  height = 150,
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
  const width = Math.max(320, data.length * 46);
  const padTop = 22;
  const padBottom = 26;
  const plotHeight = height - padTop - padBottom;
  const slotWidth = width / data.length;
  const barWidth = Math.min(28, slotWidth * 0.58);

  return (
    <div class="chart-scroll">
      <svg viewBox={`0 0 ${width} ${height}`} class="chart-svg" role="img" aria-label="Bar chart">
        <line
          x1="0"
          y1={padTop + plotHeight}
          x2={width}
          y2={padTop + plotHeight}
          stroke="#e2e8f0"
          strokeWidth="1.5"
        />
        <line
          x1="0"
          y1={padTop + plotHeight / 2}
          x2={width}
          y2={padTop + plotHeight / 2}
          stroke="#f1f5f9"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
        {data.map((d, i) => {
          const barH = Math.max(d.value > 0 ? 4 : 0, (d.value / maxVal) * plotHeight);
          const x = i * slotWidth + (slotWidth - barWidth) / 2;
          const y = padTop + plotHeight - barH;
          const fill = d.highlight ? '#f59e0b' : '#10b981';
          return (
            <g key={d.label}>
              <rect x={x} y={y} width={barWidth} height={barH} rx="6" fill={fill} />
              {d.value > 0 && (
                <text
                  x={x + barWidth / 2}
                  y={y - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="#334155"
                >
                  {d.valueLabel ?? d.value}
                </text>
              )}
              <text
                x={x + barWidth / 2}
                y={height - 6}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="#64748b"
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
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div class="donut-wrap">
      <svg viewBox="0 0 100 100" class="donut-svg" role="img" aria-label={centerSublabel}>
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="12" />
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
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="12"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-currentOffset}
                  transform="rotate(-90 50 50)"
                />
              );
            })}
        <text x="50" y="48" textAnchor="middle" fontSize="16" fontWeight="800" fill="#0f172a">
          {centerLabel}
        </text>
        <text x="50" y="62" textAnchor="middle" fontSize="8" fontWeight="600" fill="#64748b">
          {centerSublabel}
        </text>
      </svg>
      <div class="donut-legend">
        {segments.map((s) => (
          <div key={s.label} class="chart-legend-item">
            <span class="chart-dot" style={{ backgroundColor: s.color }} />
            <span>{s.label}:</span>
            <strong>{s.value}</strong>
          </div>
        ))}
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
            <span>
              <strong class="rank-idx">#{idx + 1}</strong> {r.label}
            </span>
            <strong>{r.rightLabel}</strong>
          </div>
          <div class="rank-track">
            <div
              class="rank-fill"
              style={{
                width: `${Math.max(4, (r.value / max) * 100)}%`,
                backgroundColor: idx === 0 ? '#f59e0b' : '#10b981',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Sparkline({ values, color = '#10b981' }: { values: number[]; color?: string }) {
  const safe = values.length >= 2 ? values : [0, ...(values.length === 1 ? values : [0])];
  const max = Math.max(1, ...safe);
  const min = Math.min(0, ...safe);
  const range = Math.max(1, max - min);
  const width = 120;
  const height = 34;
  const pad = 3;

  const points = safe
    .map((v, i) => {
      const x = (i / (safe.length - 1)) * (width - pad * 2) + pad;
      const y = height - pad - ((v - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPoints = `${pad},${height} ${points} ${width - pad},${height}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} class="sparkline-svg" aria-hidden="true">
      <polygon points={areaPoints} fill={color} fillOpacity="0.18" />
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
