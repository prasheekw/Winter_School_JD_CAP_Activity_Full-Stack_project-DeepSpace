import { LogIn, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface LoginPromptModalProps {
  open: boolean;
  title?: string;
  description?: string;
  redirectPath?: string;
  onClose: () => void;
}

export function LoginPromptModal({
  open,
  title = 'Sign in to continue',
  description = 'Sign in with your Google account to save research papers to your personal library and use AI research tools.',
  redirectPath,
  onClose,
}: LoginPromptModalProps) {
  const { login } = useAuth();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ds-charcoal)]/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-prompt-title"
    >
      <div className="w-full max-w-md rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-paper)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--ds-charcoal)] bg-[var(--ds-charcoal)] px-5 py-3 text-[var(--ds-paper)]">
          <span className="font-mono text-[11px] tracking-[0.14em] uppercase">
            AUTH // ACCESS REQUIRED
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prompt"
            className="rounded-sm p-1 text-[var(--ds-muted)] transition hover:text-[var(--ds-lime)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <h2 id="login-prompt-title" className="font-serif text-xl font-medium text-[var(--ds-charcoal)]">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ds-text-secondary)]">{description}</p>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-[var(--ds-border-subtle)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-sm border border-[var(--ds-muted)]/60 px-4 py-2 text-sm font-medium text-[var(--ds-charcoal)] transition hover:border-[var(--ds-charcoal)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => login(redirectPath)}
              className="inline-flex items-center gap-2 rounded-sm bg-[var(--ds-lime)] px-4 py-2 text-sm font-semibold text-[var(--ds-charcoal)] ring-1 ring-[var(--ds-charcoal)]/25 transition hover:brightness-95"
            >
              <LogIn className="h-4 w-4" />
              Sign in with Google
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
