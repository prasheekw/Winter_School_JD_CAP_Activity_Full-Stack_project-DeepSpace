import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  ChevronUp,
  Compass,
  LogIn,
  LogOut,
  MessageSquareText,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSavedPapers } from '../../context/SavedPapersContext';
import { getUserInitials } from '../../utils/formatters';
import { DeepSpaceMark } from '../common/ObservatoryMotifs';

interface NavItem {
  code: string;
  label: string;
  to: string;
  icon: typeof Compass;
  matchPaths: string[];
}

const NAV_ITEMS: NavItem[] = [
  {
    code: '01',
    label: 'Discover Papers',
    to: '/',
    icon: Compass,
    matchPaths: ['/', '/discover'],
  },
  {
    code: '02',
    label: 'My Library',
    to: '/library',
    icon: Bookmark,
    matchPaths: ['/library'],
  },
  {
    code: '03',
    label: 'AI Assistant',
    to: '/assistant',
    icon: Sparkles,
    matchPaths: ['/assistant'],
  },
  {
    code: '04',
    label: 'Talk to Papers',
    to: '/talk-to-papers',
    icon: MessageSquareText,
    matchPaths: ['/talk-to-papers'],
  },
];

export function DeepSpaceLogo({ variant = 'dark' }: { variant?: 'dark' | 'light' }) {
  const titleColor = variant === 'dark' ? 'text-[var(--ds-paper)]' : 'text-[var(--ds-charcoal)]';
  const subColor = variant === 'dark' ? 'text-[var(--ds-muted)]' : 'text-[var(--ds-text-secondary)]';

  return (
    <div className="flex items-center gap-3">
      <DeepSpaceMark variant={variant} />
      <div>
        <span className={`block font-serif text-base font-medium tracking-tight ${titleColor}`}>
          DeepSpace
        </span>
        <span className={`block font-mono text-[10px] tracking-[0.14em] uppercase ${subColor}`}>
          Observatory // Archive
        </span>
      </div>
    </div>
  );
}

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({ mobileOpen = false, onCloseMobile }: SidebarProps) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const { count } = useSavedPapers();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setImageError(false);
  }, [user?.profile_picture]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setMenuOpen(false);
      onCloseMobile?.();
      navigate('/');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleSignInClick = () => {
    onCloseMobile?.();
    const current = `${location.pathname}${location.search}`;
    if (current && current !== '/login') {
      navigate(`/login?next=${encodeURIComponent(current)}`);
    } else {
      navigate('/login');
    }
  };

  const sidebarContent = (
    <aside className="flex h-full w-68 flex-col border-r border-[var(--ds-charcoal)] bg-[var(--ds-charcoal)] text-[var(--ds-paper)]">
      <div className="flex h-18 items-center justify-between border-b border-[var(--ds-muted)]/30 px-5">
        <NavLink to="/" onClick={onCloseMobile} className="focus:outline-none">
          <DeepSpaceLogo variant="dark" />
        </NavLink>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="rounded-sm border border-[var(--ds-muted)]/40 p-1.5 text-[var(--ds-paper)] transition hover:border-[var(--ds-lime)] hover:text-[var(--ds-lime)] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="border-b border-[var(--ds-muted)]/25 px-5 py-2.5">
        <p className="font-mono text-[10px] tracking-[0.16em] text-[var(--ds-muted)] uppercase">
          Navigation Index
        </p>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.matchPaths.includes(location.pathname);

          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onCloseMobile}
              className={`group flex items-center justify-between rounded-sm border px-3 py-2.5 text-sm transition ${
                isActive
                  ? 'border-[var(--ds-lime)]/70 bg-[var(--ds-lime)] text-[var(--ds-charcoal)] font-semibold'
                  : 'border-transparent text-[var(--ds-paper)]/85 hover:border-[var(--ds-muted)]/40 hover:bg-[var(--ds-paper)]/5 hover:text-[var(--ds-paper)]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`font-mono text-[10px] ${
                    isActive ? 'text-[var(--ds-charcoal)]/80 font-semibold' : 'text-[var(--ds-muted)]'
                  }`}
                >
                  {item.code}
                </span>
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[var(--ds-charcoal)]' : 'text-[var(--ds-muted)] group-hover:text-[var(--ds-lime)]'
                  }`}
                />
                <span>{item.label}</span>
              </span>

              {item.to === '/library' && isAuthenticated && count > 0 && (
                <span
                  className={`rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                    isActive
                      ? 'bg-[var(--ds-charcoal)] text-[var(--ds-lime)]'
                      : 'border border-[var(--ds-muted)]/40 text-[var(--ds-paper)]/90'
                  }`}
                >
                  {count}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="mx-3 mb-3 rounded-sm border border-[var(--ds-muted)]/30 bg-[var(--ds-paper)]/5 px-3 py-2.5">
        <div className="flex items-center justify-between font-mono text-[10px] tracking-wider text-[var(--ds-muted)] uppercase">
          <span>Telemetry</span>
          <span className="inline-flex items-center gap-1.5 text-[var(--ds-lime)]">
            <span className="h-1.5 w-1.5 bg-[var(--ds-lime)]" aria-hidden="true" />
            ARXIV + RAG
          </span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-[var(--ds-paper)]/75">
          Prepare saved papers to index full PDFs for cross-library question answering.
        </p>
      </div>

      <div className="border-t border-[var(--ds-muted)]/30 p-3" ref={menuRef}>
        {isLoading ? (
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="h-8 w-8 animate-pulse rounded-sm bg-[var(--ds-muted)]/30" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 w-24 animate-pulse rounded-sm bg-[var(--ds-muted)]/30" />
              <div className="h-2.5 w-32 animate-pulse rounded-sm bg-[var(--ds-muted)]/20" />
            </div>
          </div>
        ) : isAuthenticated && user ? (
          <div className="relative">
            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 bottom-full left-0 mb-2 rounded-sm border border-[var(--ds-muted)]/50 bg-[var(--ds-charcoal)] p-1 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  disabled={isLoggingOut}
                  onClick={() => void handleLogout()}
                  className="flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-left text-sm text-[var(--ds-paper)] transition hover:bg-[var(--ds-lime)] hover:text-[var(--ds-charcoal)] disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex w-full items-center gap-3 rounded-sm border border-[var(--ds-muted)]/30 px-2.5 py-2 text-left transition hover:border-[var(--ds-lime)]/60"
            >
              {user.profile_picture && !imageError ? (
                <img
                  src={user.profile_picture}
                  alt={user.name}
                  onError={() => setImageError(true)}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 shrink-0 rounded-sm border border-[var(--ds-muted)]/50 object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-[var(--ds-lime)] font-mono text-xs font-semibold text-[var(--ds-charcoal)]">
                  {getUserInitials(user.name)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[var(--ds-paper)]">{user.name}</p>
                <p className="truncate font-mono text-[11px] text-[var(--ds-muted)]">{user.email}</p>
              </div>
              <ChevronUp
                className={`h-4 w-4 shrink-0 text-[var(--ds-muted)] transition-transform ${
                  menuOpen ? 'rotate-180 text-[var(--ds-lime)]' : ''
                }`}
              />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleSignInClick}
            className="flex w-full items-center justify-center gap-2 rounded-sm bg-[var(--ds-lime)] px-3 py-2.5 text-sm font-semibold text-[var(--ds-charcoal)] transition hover:brightness-95"
          >
            <LogIn className="h-4 w-4" />
            <span>Sign in with Google</span>
          </button>
        )}
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh lg:w-68 lg:shrink-0">{sidebarContent}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[var(--ds-charcoal)]/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
