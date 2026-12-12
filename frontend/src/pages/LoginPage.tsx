import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DeepSpaceLogo } from '../components/navigation/Sidebar';
import { ConstellationDiagram } from '../components/common/ObservatoryMotifs';

export function LoginPage() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const nextPath = searchParams.get('next') || '/';

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate(nextPath.startsWith('/') ? nextPath : '/', { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, nextPath]);

  return (
    <div className="flex min-h-[78vh] items-center justify-center">
      <div className="w-full max-w-md rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-surface-elevated)]">
        <div className="flex items-center justify-between border-b border-[var(--ds-charcoal)] bg-[var(--ds-charcoal)] px-6 py-4 text-[var(--ds-paper)]">
          <DeepSpaceLogo variant="dark" />
          <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--ds-lime)] uppercase">
            AUTH // GATE
          </span>
        </div>

        <div className="p-7">
          <div className="flex justify-center border-b border-[var(--ds-border-subtle)] pb-5">
            <ConstellationDiagram />
          </div>

          <div className="mt-5 space-y-2">
            <h1 className="font-serif text-2xl font-medium tracking-tight text-[var(--ds-charcoal)]">
              Sign in to DeepSpace
            </h1>
            <p className="text-sm leading-relaxed text-[var(--ds-text-secondary)]">
              Authenticate with your Google account to save arXiv papers to your personal library, prepare PDFs for AI retrieval, and run research synthesis.
            </p>
          </div>

          <button
            type="button"
            onClick={() => login(nextPath)}
            className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-sm bg-[var(--ds-lime)] px-4 py-3 text-sm font-semibold text-[var(--ds-charcoal)] ring-1 ring-[var(--ds-charcoal)]/30 transition hover:brightness-95"
          >
            <LogIn className="h-4 w-4" />
            Continue with Google
          </button>

          <div className="mt-6 border-t border-[var(--ds-border-subtle)] pt-4 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--ds-text-secondary)] transition hover:text-[var(--ds-charcoal)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Continue browsing Discover Papers as guest
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
