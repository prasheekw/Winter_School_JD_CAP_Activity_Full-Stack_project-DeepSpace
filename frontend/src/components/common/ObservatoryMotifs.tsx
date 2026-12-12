import type { ReactNode } from 'react';

interface DeepSpaceMarkProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md';
}

export function DeepSpaceMark({ variant = 'dark', size = 'md' }: DeepSpaceMarkProps) {
  const boxClass =
    size === 'sm'
      ? 'h-8 w-8'
      : 'h-9 w-9';

  const frameClass =
    variant === 'dark'
      ? 'border-[var(--ds-muted)]/50 bg-[var(--ds-charcoal)] text-[var(--ds-paper)]'
      : 'border-[var(--ds-charcoal)]/25 bg-[var(--ds-paper)] text-[var(--ds-charcoal)]';

  return (
    <div className={`relative flex shrink-0 items-center justify-center rounded-sm border ${boxClass} ${frameClass}`}>
      <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden="true">
        <line x1="14" y1="2" x2="14" y2="26" stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.8" />
        <line x1="2" y1="14" x2="26" y2="14" stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.8" />
        <ellipse
          cx="14"
          cy="14"
          rx="10.5"
          ry="4.5"
          transform="rotate(-28 14 14)"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <circle cx="14" cy="14" r="2.2" fill="currentColor" />
        <circle cx="21.5" cy="9.8" r="2.1" fill="var(--ds-lime)" />
      </svg>
    </div>
  );
}

export function SectionEyebrow({
  code,
  label,
  rightSlot,
}: {
  code: string;
  label: string;
  rightSlot?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ds-border-subtle)] pb-2.5">
      <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] text-[var(--ds-muted)] uppercase">
        <span className="inline-block h-2 w-2 bg-[var(--ds-lime)] ring-1 ring-[var(--ds-charcoal)]/40" aria-hidden="true" />
        <span className="font-semibold text-[var(--ds-charcoal)]">{code}</span>
        <span aria-hidden="true">//</span>
        <span>{label}</span>
      </div>
      {rightSlot && <div className="font-mono text-[11px] text-[var(--ds-muted)]">{rightSlot}</div>}
    </div>
  );
}

export function ConstellationDiagram({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 56"
      className={`h-12 w-28 ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <circle cx="60" cy="28" r="24" stroke="var(--ds-muted)" strokeOpacity="0.35" strokeDasharray="2 3" strokeWidth="1" />
      <ellipse
        cx="60"
        cy="28"
        rx="44"
        ry="13"
        transform="rotate(-14 60 28)"
        stroke="var(--ds-muted)"
        strokeOpacity="0.55"
        strokeWidth="1"
      />
      <polyline
        points="20,38 42,24 66,30 92,16 104,26"
        stroke="var(--ds-charcoal)"
        strokeOpacity="0.55"
        strokeWidth="1"
      />
      <circle cx="20" cy="38" r="2" fill="var(--ds-charcoal)" />
      <circle cx="42" cy="24" r="2.2" fill="var(--ds-charcoal)" />
      <circle cx="66" cy="30" r="2" fill="var(--ds-muted)" />
      <circle cx="92" cy="16" r="3.2" fill="var(--ds-lime)" stroke="var(--ds-charcoal)" strokeWidth="1" />
      <circle cx="104" cy="26" r="1.8" fill="var(--ds-charcoal)" />
    </svg>
  );
}

export function CoordinateRule({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-1" aria-hidden="true">
      <span className="h-1.5 w-1.5 border border-[var(--ds-muted)]" />
      <div className="h-px flex-1 bg-[var(--ds-border-subtle)]" />
      {label && (
        <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--ds-muted)] uppercase">
          {label}
        </span>
      )}
      <div className="h-px flex-1 bg-[var(--ds-border-subtle)]" />
      <span className="h-1.5 w-1.5 bg-[var(--ds-lime)] ring-1 ring-[var(--ds-charcoal)]/30" />
    </div>
  );
}
