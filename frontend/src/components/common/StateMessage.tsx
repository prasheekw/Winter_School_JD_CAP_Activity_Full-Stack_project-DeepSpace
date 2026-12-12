import type { ReactNode } from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { ConstellationDiagram } from './ObservatoryMotifs';

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-surface-elevated)] px-6 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-[var(--ds-charcoal)] text-[var(--ds-lime)]">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
      <div className="space-y-1">
        <p className="font-mono text-[11px] tracking-[0.14em] text-[var(--ds-muted)] uppercase">
          Processing
        </p>
        <p className="text-sm font-medium text-[var(--ds-charcoal)]">{message}</p>
      </div>
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load content',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3.5 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-surface-elevated)] px-6 py-10 text-center"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-[var(--ds-charcoal)] text-[var(--ds-lime)]">
        <AlertCircle className="h-5 w-5" />
      </div>
      <div className="max-w-md space-y-1.5">
        <p className="font-mono text-[10px] tracking-[0.16em] text-[var(--ds-muted)] uppercase">
          System Notice
        </p>
        <h3 className="font-serif text-lg font-medium text-[var(--ds-charcoal)]">{title}</h3>
        <p className="text-sm leading-relaxed text-[var(--ds-text-secondary)]">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 inline-flex items-center gap-2 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-charcoal)] px-4 py-2 text-xs font-semibold text-[var(--ds-paper)] transition hover:bg-[var(--ds-lime)] hover:text-[var(--ds-charcoal)]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3.5 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-surface-elevated)] px-6 py-12 text-center">
      <ConstellationDiagram />
      {icon && (
        <div className="flex h-10 w-10 items-center justify-center rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] text-[var(--ds-charcoal)]">
          {icon}
        </div>
      )}
      <div className="max-w-md space-y-1.5">
        <h3 className="font-serif text-lg font-medium text-[var(--ds-charcoal)]">{title}</h3>
        {description && (
          <p className="text-sm leading-relaxed text-[var(--ds-text-secondary)]">{description}</p>
        )}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
