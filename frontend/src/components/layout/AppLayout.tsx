import { useEffect, useState, type ReactNode } from 'react';
import { Menu } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DeepSpaceLogo, Sidebar } from '../navigation/Sidebar';
import { useAuth } from '../../context/AuthContext';

const CHAT_ROUTES = new Set(['/assistant', '/talk-to-papers']);

export function AppLayout({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, isLoading, consumePostLoginRedirect } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isChatRoute = CHAT_ROUTES.has(location.pathname);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      const target = consumePostLoginRedirect();
      if (target && (location.pathname === '/' || location.pathname === '/login')) {
        navigate(target, { replace: true });
      }
    }
  }, [isAuthenticated, isLoading, consumePostLoginRedirect, location.pathname, navigate]);

  return (
    <div
      className={`flex bg-[var(--ds-paper)] text-[var(--ds-charcoal)] ${
        isChatRoute ? 'h-dvh overflow-hidden' : 'min-h-screen'
      }`}
    >
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div
        className={`ds-observatory-grid flex min-w-0 flex-1 flex-col ${
          isChatRoute ? 'min-h-0 overflow-hidden' : ''
        }`}
      >
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--ds-charcoal)] bg-[var(--ds-charcoal)] px-4 text-[var(--ds-paper)] lg:hidden">
          <DeepSpaceLogo variant="dark" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation"
            className="rounded-sm border border-[var(--ds-muted)]/50 p-2 text-[var(--ds-paper)] transition hover:border-[var(--ds-lime)] hover:text-[var(--ds-lime)]"
          >
            <Menu className="h-4 w-4" />
          </button>
        </header>

        <div className="hidden shrink-0 border-b border-[var(--ds-border-subtle)] bg-[var(--ds-paper)]/90 px-8 py-2 lg:block">
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between font-mono text-[10px] tracking-[0.16em] text-[var(--ds-muted)] uppercase">
            <span>DEEPSPACE // SCIENTIFIC LITERATURE OBSERVATORY</span>
            <span className="flex items-center gap-3">
              <span>CATALOGUE: ARXIV</span>
              <span aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1.5 text-[var(--ds-charcoal)]">
                <span className="h-1.5 w-1.5 bg-[var(--ds-lime)] ring-1 ring-[var(--ds-charcoal)]/40" aria-hidden="true" />
                SYSTEM READY
              </span>
            </span>
          </div>
        </div>

        <main
          className={
            isChatRoute
              ? 'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-4 py-4 sm:px-8 sm:py-6'
              : 'flex-1 px-4 py-6 sm:px-8 sm:py-8'
          }
        >
          <div
            className={
              isChatRoute
                ? 'mx-auto flex min-h-0 min-w-0 w-full max-w-5xl flex-1 flex-col'
                : 'mx-auto w-full max-w-5xl'
            }
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
