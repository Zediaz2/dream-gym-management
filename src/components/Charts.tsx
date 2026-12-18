import { useState } from 'preact/hooks';

export interface SplitSegment {
  label: string;
  value: number;
  color: string;
  displayValue: string;
}

export function SplitBar({ segments }: { segments: SplitSegment[] }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);

  return (
    <div class="chart-split-wrap">
      <div class="chart-split-track" role="img" aria-label="Breakdown bar">
        {total === 0 ? (
          <div class="chart-split-empty" />
        ) : (
          segments
            .filter((s) => s.value > 0)
            .map((s) => {
              const pct = Math.round((s.value / total) * 100);
              const isDimmed = hovered !== null && hovered !== s.label;
              return (
                <div
                  key={s.label}
                  class="chart-split-seg"
                  style={{
                    width: `${(s.value / total) * 100}%`,
                    backgroundColor: s.color,
                    opacity: isDimmed ? 0.45 : 1,
                  }}
                  title={`${s.label}: ${s.displayValue} (${pct}%)`}
                  onMouseEnter={() => setHovered(s.label)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => setHovered((cur) => (cur === s.label ? null : s.label))}
                />
              );
            })
        )}
      </div>
      <div class="chart-legend">
        {segments.map((s) => {
          const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
          const active = hovered === s.label;
          return (
            <button
              key={s.label}
              type="button"
              class={`chart-legend-btn ${active ? 'chart-legend-btn-active' : ''}`}
              onMouseEnter={() => setHovered(s.label)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => setHovered((cur) => (cur === s.label ? null : s.label))}
            >
              <span class="chart-dot" style={{ backgroundColor: s.color }} />
              <span>{s.label}:</span>
              <strong>{s.displayValue}</strong>
              {total > 0 && <span class="muted">({pct}%)</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Semi-circular arc gauge using crisp SVG arc + centered HTML overlay (never clips text).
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
  const r = 74;
  const cx = 90;
  const cy = 86;
  const arcLen = Math.PI * r;
  const dash = (clamped / 100) * arcLen;

  return (
    <div class="gauge-wrap" role="img" aria-label={`${valueText} ${subText}`}>
      <svg viewBox="0 0 180 100" class="gauge-svg">
        <defs>
          <linearGradient id="dgGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#8b84ff" />
            <stop offset="100%" stop-color="#635bff" />
          </linearGradient>
        </defs>
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          stroke-width="14"
          stroke-linecap="round"
        />
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="url(#dgGaugeGrad)"
          stroke-width="14"
          stroke-linecap="round"
          stroke-dasharray={`${dash} ${arcLen}`}
        />
      </svg>
      <div class="gauge-overlay">
        <strong class="gauge-value">{valueText}</strong>
        <span class="gauge-sub">{subText}</span>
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

/**
 * Interactive responsive vertical capsule bar chart with hover/tap tooltips,
 * Y-axis gridlines, and crisp HTML typography (never stretches or distorts fonts).
 */
export function InteractiveBarChart({
  data,
  unitLabel = 'visits',
  emptyText = 'No data yet',
}: {
  data: BarDatum[];
  unitLabel?: string;
  emptyText?: string;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return <p class="muted">{emptyText}</p>;
  }

  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const midVal = Math.ceil(maxVal / 2);
  const selectedIdx =
    activeIdx !== null && activeIdx < data.length ? activeIdx : data.findIndex((d) => d.highlight);
  const activeDatum = selectedIdx >= 0 ? data[selectedIdx] : data[data.length - 1];

  return (
    <div class="ibar-container">
      <div class="ibar-status-row">
        <span class="muted">Tap or hover a bar to inspect</span>
        {activeDatum && (
          <span class="ibar-active-pill">
            <strong>{activeDatum.label}</strong> · {activeDatum.valueLabel ?? activeDatum.value}{' '}
            {unitLabel}
          </span>
        )}
      </div>

      <div class="ibar-plot-wrap">
        <div class="ibar-yaxis" aria-hidden="true">
          <span>{maxVal}</span>
          <span>{midVal}</span>
          <span>0</span>
        </div>

        <div class="ibar-grid">
          <div class="ibar-gridline ibar-gridline-top" />
          <div class="ibar-gridline ibar-gridline-mid" />
          <div class="ibar-gridline ibar-gridline-bot" />

          <div class="ibar-bars">
            {data.map((d, i) => {
              const pct = d.value > 0 ? Math.max(8, Math.round((d.value / maxVal) * 100)) : 0;
              const isSelected = selectedIdx === i;
              return (
                <button
                  key={d.label}
                  type="button"
                  class={`ibar-col ${isSelected ? 'ibar-col-active' : ''}`}
                  aria-label={`${d.label}: ${d.valueLabel ?? d.value} ${unitLabel}`}
                  onMouseEnter={() => setActiveIdx(i)}
                  onFocus={() => setActiveIdx(i)}
                  onClick={() => setActiveIdx(i)}
                >
                  <span class={`ibar-tooltip ${isSelected ? 'ibar-tooltip-show' : ''}`}>
                    {d.valueLabel ?? d.value}
                  </span>
                  <div class="ibar-track">
                    <div
                      class={`ibar-fill ${d.highlight || isSelected ? 'ibar-fill-peak' : ''}`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span class="ibar-label">{d.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

/**
 * Interactive Donut Chart with SVG ring + centered HTML readout + hoverable slice/legend.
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
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const activeSeg = segments.find((s) => s.label === activeLabel);
  const displayMain = activeSeg ? activeSeg.value : centerLabel;
  const displaySub = activeSeg
    ? `${activeSeg.label} (${total > 0 ? Math.round((activeSeg.value / total) * 100) : 0}%)`
    : centerSublabel;

  return (
    <div class="donut-stack">
      <div class="donut-center-wrap">
        <div class="donut-box" role="img" aria-label={`${displayMain} ${displaySub}`}>
          <svg viewBox="0 0 140 140" class="donut-svg">
            <circle cx="70" cy="70" r={radius} fill="none" stroke="#edeaff" stroke-width="16" />
            {total > 0 &&
              segments
                .filter((s) => s.value > 0)
                .map((s) => {
                  const dash = (s.value / total) * circumference;
                  const currentOffset = offset;
                  offset += dash;
                  const isActive = activeLabel === s.label;
                  const isDimmed = activeLabel !== null && !isActive;
                  return (
                    <circle
                      key={s.label}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={s.color}
                      stroke-width={isActive ? '20' : '16'}
                      stroke-dasharray={`${dash} ${circumference - dash}`}
                      stroke-dashoffset={-currentOffset}
                      transform="rotate(-90 70 70)"
                      style={{
                        cursor: 'pointer',
                        opacity: isDimmed ? 0.4 : 1,
                        transition: 'stroke-width 150ms ease, opacity 150ms ease',
                      }}
                      onMouseEnter={() => setActiveLabel(s.label)}
                      onMouseLeave={() => setActiveLabel(null)}
                      onClick={() => setActiveLabel((cur) => (cur === s.label ? null : s.label))}
                    />
                  );
                })}
          </svg>
          <div class="donut-overlay">
            <strong class="donut-value">{displayMain}</strong>
            <span class="donut-sub">{displaySub}</span>
          </div>
        </div>
      </div>

      <div class="donut-legend-list">
        {segments.map((s) => {
          const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
          const isActive = activeLabel === s.label;
          return (
            <button
              key={s.label}
              type="button"
              class={`donut-legend-row ${isActive ? 'donut-legend-row-active' : ''}`}
              onMouseEnter={() => setActiveLabel(s.label)}
              onMouseLeave={() => setActiveLabel(null)}
              onClick={() => setActiveLabel((cur) => (cur === s.label ? null : s.label))}
            >
              <span class="chart-legend-item">
                <span class="chart-dot" style={{ backgroundColor: s.color }} />
                <span>{s.label}</span>
              </span>
              <strong>
                {s.value} <span class="muted">({pct}%)</span>
              </strong>
            </button>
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
  const [hovered, setHovered] = useState<string | null>(null);
  if (rows.length === 0) return <p class="muted">{emptyText}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));

  return (
    <div class="rank-list">
      {rows.map((r, idx) => {
        const active = hovered === r.label;
        return (
          <div
            key={r.label}
            class={`rank-row ${active ? 'rank-row-active' : ''}`}
            onMouseEnter={() => setHovered(r.label)}
            onMouseLeave={() => setHovered(null)}
          >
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
                  backgroundColor: idx === 0 || active ? '#635bff' : '#a5a0ff',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
