import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, Loader2, LogIn, Search } from 'lucide-react';
import { paperService } from '../services/paperService';
import type { Paper } from '../types/api';
import { parseApiError } from '../utils/errors';
import { getCanonicalArxivId } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { useSavedPapers } from '../context/SavedPapersContext';
import { PaperCard } from '../components/papers/PaperCard';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateMessage';
import { LoginPromptModal } from '../components/common/LoginPromptModal';
import { CoordinateRule, SectionEyebrow } from '../components/common/ObservatoryMotifs';

const PAGE_STEP = 15;
const SUGGESTED_TOPICS = [
  'black holes',
  'exoplanet atmospheres',
  'dark matter',
  'gravitational waves',
];

export function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const [queryInput, setQueryInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [papers, setPapers] = useState<Paper[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [maxResults, setMaxResults] = useState(PAGE_STEP);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<{ message: string; isUnauthorized: boolean } | null>(null);
  const [hasSearched, setHasSearched] = useState(Boolean(initialQuery.trim()));
  const [saveErrors, setSaveErrors] = useState<Record<string, string>>({});
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  const { isAuthenticated, login } = useAuth();
  const { getSavedEntry, savePaper, savingIds } = useSavedPapers();

  const runSearch = useCallback(async (searchQuery: string, limit: number, append = false) => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }
    setError(null);
    setHasSearched(true);

    try {
      const data = await paperService.discoverPapers({
        q: trimmed,
        pageSize: Math.min(limit, 100),
        maxResults: limit,
      });
      setPapers(data.papers ?? []);
      setTotalResults(data.total_results ?? 0);
      setMaxResults(limit);
    } catch (err) {
      const parsed = parseApiError(err, 'Unable to search arXiv right now.');
      setError({
        message: parsed.isUnauthorized
          ? 'Paper discovery currently requires signing in on this backend.'
          : parsed.message,
        isUnauthorized: parsed.isUnauthorized,
      });
      if (!append) {
        setPapers([]);
        setTotalResults(0);
      }
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    const urlQuery = (searchParams.get('q') ?? '').trim();
    if (urlQuery) {
      setQueryInput(urlQuery);
      setActiveQuery(urlQuery);
      void runSearch(urlQuery, PAGE_STEP, false);
    }
  }, [searchParams, runSearch]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = queryInput.trim();
    if (!trimmed) return;

    setActiveQuery(trimmed);
    setSearchParams({ q: trimmed });
  };

  const handleTopicClick = (topic: string) => {
    setQueryInput(topic);
    setActiveQuery(topic);
    setSearchParams({ q: topic });
  };

  const handleLoadMore = () => {
    if (!activeQuery || isLoadingMore) return;
    const nextLimit = Math.min(maxResults + PAGE_STEP, 100);
    void runSearch(activeQuery, nextLimit, true);
  };

  const handleSavePaper = async (paper: Paper) => {
    if (!isAuthenticated) {
      setLoginPromptOpen(true);
      return;
    }

    const canonicalId = getCanonicalArxivId(paper);
    setSaveErrors((prev) => {
      const next = { ...prev };
      delete next[canonicalId];
      return next;
    });

    const result = await savePaper(canonicalId);
    if (!result.ok && result.error) {
      setSaveErrors((prev) => ({ ...prev, [canonicalId]: result.error! }));
    }
  };

  const canLoadMore = papers.length > 0 && papers.length < totalResults && maxResults < 100;

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <SectionEyebrow code="OBS-01" label="arXiv Literature Discovery" rightSlot="SOURCE: ARXIV.ORG" />
        <div className="space-y-1.5">
          <h1 className="font-serif text-3xl font-medium tracking-tight text-[var(--ds-charcoal)] sm:text-4xl">
            Discover Papers
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--ds-text-secondary)]">
            Query scientific preprints and astrophysics research directly from the arXiv archive, inspect abstracts, and save papers to your observatory library.
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-charcoal)] p-4 text-[var(--ds-paper)]"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ds-muted)]" />
            <input
              type="text"
              value={queryInput}
              onChange={(event) => setQueryInput(event.target.value)}
              maxLength={300}
              placeholder="Search arXiv by topic, method, or keyword (e.g. exoplanet atmospheres)..."
              aria-label="Search arXiv papers"
              className="w-full rounded-sm border border-[var(--ds-muted)]/50 bg-[var(--ds-paper)] py-2.5 pr-4 pl-10 text-sm text-[var(--ds-charcoal)] placeholder-[var(--ds-muted)] transition focus:border-[var(--ds-lime)] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || !queryInput.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-sm bg-[var(--ds-lime)] px-5 py-2.5 text-sm font-semibold text-[var(--ds-charcoal)] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Searching...
              </>
            ) : (
              'Search Archive'
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-[10px] tracking-[0.14em] text-[var(--ds-muted)] uppercase">
            Index Queries:
          </span>
          {SUGGESTED_TOPICS.map((topic) => {
            const isActiveTopic = activeQuery.toLowerCase() === topic.toLowerCase();
            return (
              <button
                key={topic}
                type="button"
                onClick={() => handleTopicClick(topic)}
                className={`rounded-sm border px-2.5 py-1 font-mono text-[11px] transition ${
                  isActiveTopic
                    ? 'border-[var(--ds-lime)] bg-[var(--ds-lime)] font-semibold text-[var(--ds-charcoal)]'
                    : 'border-[var(--ds-muted)]/40 text-[var(--ds-paper)]/85 hover:border-[var(--ds-lime)] hover:text-[var(--ds-lime)]'
                }`}
              >
                {topic}
              </button>
            );
          })}
        </div>
      </form>

      {isLoading ? (
        <LoadingState message="Searching arXiv..." />
      ) : error ? (
        error.isUnauthorized ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-surface-elevated)] px-6 py-10 text-center">
            <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--ds-muted)] uppercase">
              AUTH // PROTECTED CATALOGUE
            </span>
            <h3 className="font-serif text-lg font-medium text-[var(--ds-charcoal)]">
              Authentication required by backend
            </h3>
            <p className="max-w-md text-sm text-[var(--ds-text-secondary)]">{error.message}</p>
            <div className="mt-1 flex items-center gap-3">
              <button
                type="button"
                onClick={() => login(`/?q=${encodeURIComponent(activeQuery)}`)}
                className="inline-flex items-center gap-2 rounded-sm bg-[var(--ds-lime)] px-4 py-2 text-sm font-semibold text-[var(--ds-charcoal)] ring-1 ring-[var(--ds-charcoal)]/25 transition hover:brightness-95"
              >
                <LogIn className="h-4 w-4" />
                Sign in with Google
              </button>
              <button
                type="button"
                onClick={() => void runSearch(activeQuery, maxResults, false)}
                className="rounded-sm border border-[var(--ds-charcoal)]/40 px-4 py-2 text-sm font-medium text-[var(--ds-charcoal)] transition hover:border-[var(--ds-charcoal)]"
              >
                Retry
              </button>
            </div>
          </div>
        ) : (
          <ErrorState
            title="Search failed"
            message={error.message}
            onRetry={() => void runSearch(activeQuery, maxResults, false)}
          />
        )
      ) : !hasSearched ? (
        <EmptyState
          icon={<Compass className="h-5 w-5" />}
          title="Explore scientific literature"
          description="Enter a research topic or keyword above to retrieve matching arXiv papers with abstracts and PDF links."
        />
      ) : papers.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No research papers found. Try another search."
          description={`No arXiv matches were returned for "${activeQuery}".`}
        />
      ) : (
        <section className="space-y-4">
          <CoordinateRule
            label={`RESULTS // ${papers.length} OF ${totalResults.toLocaleString()} FOR "${activeQuery}"`}
          />

          <div className="space-y-4">
            {papers.map((paper) => {
              const canonicalId = getCanonicalArxivId(paper);
              const isSaved = Boolean(getSavedEntry(canonicalId));
              const isSaving = Boolean(savingIds[canonicalId]);

              return (
                <PaperCard
                  key={paper.versioned_id || canonicalId}
                  paper={paper}
                  isSaved={isSaved}
                  isSaving={isSaving}
                  onSaveClick={(item) => void handleSavePaper(item)}
                  saveError={saveErrors[canonicalId] ?? null}
                />
              );
            })}
          </div>

          {canLoadMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={isLoadingMore}
                onClick={handleLoadMore}
                className="inline-flex items-center gap-2 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-charcoal)] px-5 py-2.5 text-sm font-semibold text-[var(--ds-paper)] transition hover:bg-[var(--ds-lime)] hover:text-[var(--ds-charcoal)] disabled:opacity-60"
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading more papers...
                  </>
                ) : (
                  'Load more papers'
                )}
              </button>
            </div>
          )}
        </section>
      )}

      <LoginPromptModal
        open={loginPromptOpen}
        onClose={() => setLoginPromptOpen(false)}
        redirectPath={activeQuery ? `/?q=${encodeURIComponent(activeQuery)}` : '/'}
      />
    </div>
  );
}
