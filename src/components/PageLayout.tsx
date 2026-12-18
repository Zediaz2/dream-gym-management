import type { ComponentChildren } from 'preact';
import { MiniSparkline } from './Charts';

export function BentoGrid({
  children,
  className = '',
}: {
  children: ComponentChildren;
  className?: string;
}) {
  return <div class={`bento-12 ${className}`}>{children}</div>;
}

export function HeroPrimaryCard({
  tag,
  title,
  highlightText,
  subtitle,
  children,
}: {
  tag: string;
  title: string;
  highlightText?: string;
  subtitle: string;
  children?: ComponentChildren;
}) {
  return (
    <section class="hero-banner-card bento-span-hero">
      <div class="hero-banner-bg-art" aria-hidden="true">
        <svg width="180" height="108" viewBox="0 0 200 120" fill="none">
          <rect x="24" y="42" width="16" height="36" rx="4" fill="currentColor" />
          <rect x="44" y="30" width="20" height="60" rx="5" fill="currentColor" />
          <rect x="64" y="52" width="72" height="16" rx="4" fill="currentColor" />
          <rect x="136" y="30" width="20" height="60" rx="5" fill="currentColor" />
          <rect x="160" y="42" width="16" height="36" rx="4" fill="currentColor" />
        </svg>
      </div>
      <div class="hero-violet-top">
        <span class="hero-pill-tag">{tag}</span>
        <h2 class="hero-big-title">
          {title}
          {highlightText && <span class="hero-highlight"> {highlightText}</span>}
        </h2>
        <div class="hero-banner-accent" aria-hidden="true" />
        <p class="muted">{subtitle}</p>
      </div>
      {children && <div class="hero-violet-footer">{children}</div>}
    </section>
  );
}

export function HeroGaugeCard({
  title,
  badge,
  children,
  metrics,
}: {
  title: string;
  badge: string;
  children: ComponentChildren;
  metrics: Array<{ value: string | number; label: string }>;
}) {
  return (
    <section class="hero-dark-card bento-span-aside">
      <div class="list-row-plain">
        <strong>{title}</strong>
        <span class="muted">{badge}</span>
      </div>
      {children}
      <div class="hero-dark-metrics">
        {metrics.map((m) => (
          <div key={m.label}>
            <strong>{m.value}</strong>
            <span>{m.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function KpiCard({
  icon,
  label,
  value,
  subtext,
  sparkValues,
  sparkColor = '#723EC3',
}: {
  icon: string;
  label: string;
  value: string | number;
  subtext: string;
  sparkValues?: number[];
  sparkColor?: string;
}) {
  return (
    <div class="mini-kpi-card">
      <div class="mini-kpi-left">
        <div class="mini-kpi-top">
          <span class="mini-kpi-icon">{icon}</span>
          <span class="muted">{label}</span>
        </div>
        <div class="mini-kpi-val">{value}</div>
        <span class="mini-kpi-sub">{subtext}</span>
      </div>
      {sparkValues && <MiniSparkline values={sparkValues} color={sparkColor} />}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: ComponentChildren;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div class="empty-state">
      <div class="empty-state-icon" aria-hidden="true">
        {icon}
      </div>
      <strong class="empty-state-title">{title}</strong>
      <p class="muted empty-state-desc">{description}</p>
      {actionLabel && onAction && (
        <button type="button" class="btn btn-primary btn-sm btn-pill" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
