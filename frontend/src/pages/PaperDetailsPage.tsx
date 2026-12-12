import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Info,
  Loader2,
  MessageSquareText,
  Trash2,
} from 'lucide-react';
import { paperService } from '../services/paperService';
import type { Paper } from '../types/api';
import { useAuth } from '../context/AuthContext';
import { useSavedPapers } from '../context/SavedPapersContext';
import { formatDate, getCanonicalArxivId } from '../utils/formatters';
import { parseApiError } from '../utils/errors';
import { ErrorState, LoadingState } from '../components/common/StateMessage';
import { LoginPromptModal } from '../components/common/LoginPromptModal';
import { SectionEyebrow } from '../components/common/ObservatoryMotifs';

interface LocationState {
  paper?: Paper;
}

export function PaperDetailsPage() {
  const params = useParams();
  const rawArxivId = decodeURIComponent(params['*'] ?? params.arxivId ?? '');
  const location = useLocation();
  const navigate = useNavigate();
  const statePaper = (location.state as LocationState | null)?.paper;

  const { isAuthenticated } = useAuth();
  const {
    getSavedEntry,
    savePaper,
    removeSavedPaper,
    ingestSavedPaper,
    savingIds,
    removingIds,
    ingestionStates,
  } = useSavedPapers();

  const savedMatch = rawArxivId ? getSavedEntry(rawArxivId) : undefined;
  const initialPaper = statePaper ?? savedMatch?.paper ?? null;

  const [paper, setPaper] = useState<Paper | null>(initialPaper);
  const [isLoading, setIsLoading] = useState<boolean>(!initialPaper && Boolean(rawArxivId));
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  useEffect(() => {
    if (statePaper) {
      setPaper(statePaper);
      setIsLoading(false);
      setError(null);
      return;
    }

    if (savedMatch?.paper) {
      setPaper(savedMatch.paper);
      setIsLoading(false);
      setError(null);
      return;
    }

    if (!rawArxivId) {
      setIsLoading(false);
      setError('No arXiv identifier was provided.');
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    paperService
      .getPaperByArxivId(rawArxivId)
      .then((fetched) => {
        if (!cancelled) {
          setPaper(fetched);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const parsed = parseApiError(err, 'Unable to load paper details.');
        if (parsed.status === 404) {
          setError(
            'This paper is not stored in the backend database yet. Open paper details directly from Discover Papers results.',
          );
        } else if (parsed.isUnauthorized) {
          setError(
            'Direct paper lookup on this backend currently requires authentication, or open the paper from Discover Papers.',
          );
        } else {
          setError(parsed.message);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [rawArxivId, statePaper, savedMatch]);

  const canonicalId = paper ? getCanonicalArxivId(paper) : rawArxivId;
  const savedEntry = canonicalId ? getSavedEntry(canonicalId) : undefined;
  const isSaving = Boolean(canonicalId && savingIds[canonicalId]);
  const isRemoving = Boolean(savedEntry && removingIds[savedEntry.saved_paper_id]);
  const ingestion = savedEntry ? ingestionStates[savedEntry.saved_paper_id] : undefined;
  const isIngesting = ingestion?.status === 'ingesting';

  const handleSave = async () => {
    if (!isAuthenticated) {
      setLoginPromptOpen(true);
      return;
    }
    if (!canonicalId) return;

    setActionError(null);
    const result = await savePaper(canonicalId);
    if (!result.ok && result.error) {
      setActionError(result.error);
    }
  };

  const handleRemove = async () => {
    if (!savedEntry) return;
    setActionError(null);
    const result = await removeSavedPaper(savedEntry.saved_paper_id);
    if (!result.ok && result.error) {
      setActionError(result.error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 font-mono text-xs font-medium tracking-wider text-[var(--ds-charcoal)] uppercase transition hover:underline hover:decoration-[var(--ds-lime)] hover:decoration-2 hover:underline-offset-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
      </div>

      {isLoading ? (
        <LoadingState message="Loading paper details..." />
      ) : error || !paper ? (
        <div className="space-y-4">
          <ErrorState
            title="Paper details unavailable"
            message={error ?? 'Could not find metadata for this paper.'}
          />
          <div className="flex justify-center">
            <Link
              to="/"
              className="rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-charcoal)] px-4 py-2 text-sm font-medium text-[var(--ds-paper)] transition hover:bg-[var(--ds-lime)] hover:text-[var(--ds-charcoal)]"
            >
              Return to Discover Papers
            </Link>
          </div>
        </div>
      ) : (
        <article className="space-y-6 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-surface-elevated)] p-6 sm:p-8">
          <SectionEyebrow
            code="MONOGRAPH"
            label={`arXiv:${canonicalId}`}
            rightSlot={paper.version_number ? `VERSION v${paper.version_number}` : undefined}
          />

          <div className="flex flex-wrap items-center gap-2">
            {paper.primary_category && (
              <span className="rounded-sm bg-[var(--ds-charcoal)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--ds-lime)]">
                {paper.primary_category}
              </span>
            )}
            <span className="rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] px-2.5 py-1 font-mono text-xs text-[var(--ds-charcoal)]">
              arXiv:{canonicalId}
            </span>
            {paper.version_number && (
              <span className="rounded-sm border border-[var(--ds-border-subtle)] px-2 py-1 font-mono text-xs text-[var(--ds-muted)]">
                v{paper.version_number}
              </span>
            )}
          </div>

          <h1 className="font-serif text-2xl font-medium leading-snug tracking-tight text-[var(--ds-charcoal)] sm:text-3xl">
            {paper.title}
          </h1>

          <div className="space-y-2 border-l-2 border-[var(--ds-muted)]/50 pl-4 text-sm text-[var(--ds-charcoal)]">
            <p className="leading-relaxed">
              <span className="font-mono text-xs tracking-wider text-[var(--ds-muted)] uppercase">
                Authors:{' '}
              </span>
              {paper.authors?.length ? paper.authors.join(', ') : 'Unknown authors'}
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs text-[var(--ds-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Published: {formatDate(paper.published)}
              </span>
              {paper.updated && <span>Updated: {formatDate(paper.updated)}</span>}
            </div>
          </div>

          {paper.categories && paper.categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {paper.categories.map((category) => (
                <span
                  key={category}
                  className="rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] px-2 py-0.5 font-mono text-[11px] text-[var(--ds-text-secondary)]"
                >
                  {category}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 border-y border-[var(--ds-border-subtle)] py-4">
            {paper.pdf_url && (
              <a
                href={paper.pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-sm bg-[var(--ds-charcoal)] px-4 py-2 text-sm font-semibold text-[var(--ds-paper)] transition hover:bg-[var(--ds-lime)] hover:text-[var(--ds-charcoal)]"
              >
                <ExternalLink className="h-4 w-4" />
                Open PDF
              </a>
            )}

            {paper.abstract_url && (
              <a
                href={paper.abstract_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-sm border border-[var(--ds-charcoal)]/40 bg-[var(--ds-paper)] px-4 py-2 text-sm font-medium text-[var(--ds-charcoal)] transition hover:border-[var(--ds-charcoal)]"
              >
                <ExternalLink className="h-4 w-4" />
                arXiv Abstract
              </a>
            )}

            {savedEntry ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--ds-charcoal)]/30 bg-[var(--ds-lime-tint)] px-3.5 py-2 text-sm font-medium text-[var(--ds-charcoal)]">
                  <BookmarkCheck className="h-4 w-4" />
                  Saved in Library
                </span>

                <button
                  type="button"
                  disabled={isIngesting || isRemoving}
                  onClick={() => void ingestSavedPaper(savedEntry.saved_paper_id)}
                  className="inline-flex items-center gap-2 rounded-sm bg-[var(--ds-lime)] px-3.5 py-2 text-sm font-semibold text-[var(--ds-charcoal)] ring-1 ring-[var(--ds-charcoal)]/30 transition hover:brightness-95 disabled:opacity-60"
                >
                  {isIngesting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Preparing for AI chat...
                    </>
                  ) : (
                    <>
                      <Cpu className="h-4 w-4" />
                      Prepare for AI chat
                    </>
                  )}
                </button>

                <Link
                  to="/talk-to-papers"
                  state={{ selectedSavedPaperId: savedEntry.saved_paper_id }}
                  className="inline-flex items-center gap-2 rounded-sm border border-[var(--ds-charcoal)]/40 bg-[var(--ds-paper)] px-3.5 py-2 text-sm font-medium text-[var(--ds-charcoal)] transition hover:border-[var(--ds-charcoal)]"
                >
                  <MessageSquareText className="h-4 w-4" />
                  Talk to Papers
                </Link>

                <button
                  type="button"
                  disabled={isRemoving || isIngesting}
                  onClick={() => void handleRemove()}
                  className="inline-flex items-center gap-2 rounded-sm border border-[var(--ds-border-subtle)] px-3.5 py-2 text-sm font-medium text-[var(--ds-text-secondary)] transition hover:border-[var(--ds-charcoal)] hover:text-[var(--ds-charcoal)] disabled:opacity-60"
                >
                  {isRemoving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  Remove
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-2 rounded-sm bg-[var(--ds-lime)] px-4 py-2 text-sm font-semibold text-[var(--ds-charcoal)] ring-1 ring-[var(--ds-charcoal)]/30 transition hover:brightness-95 disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
                {isSaving ? 'Saving...' : 'Save to Library'}
              </button>
            )}
          </div>

          {ingestion?.status === 'completed' && ingestion.result && (
            <div
              role="status"
              className="ds-lime-rail flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] px-4 py-3 text-sm text-[var(--ds-charcoal)]"
            >
              <div className="flex items-center gap-2">
                {ingestion.result.chunks_processed > 0 ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <Info className="h-4 w-4 shrink-0" />
                )}
                <span>
                  <strong className="font-mono font-semibold">
                    {ingestion.result.chunks_processed} chunks processed
                  </strong>{' '}
                  {ingestion.result.chunks_processed === 0
                    ? '— No new chunks were added.'
                    : `— ${ingestion.result.message}`}
                </span>
              </div>
              <span className="font-mono text-xs text-[var(--ds-muted)]">
                Talk to Papers searches across all processed library papers
              </span>
            </div>
          )}

          {ingestion?.status === 'error' && ingestion.error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-paper)] px-4 py-3 text-sm text-[var(--ds-charcoal)]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{ingestion.error}</span>
            </div>
          )}

          {actionError && (
            <p
              className="rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-paper)] px-3.5 py-2 text-sm text-[var(--ds-charcoal)]"
              role="alert"
            >
              {actionError}
            </p>
          )}

          <section className="space-y-3">
            <h2 className="font-mono text-xs font-semibold tracking-[0.16em] text-[var(--ds-muted)] uppercase">
              Abstract
            </h2>
            <p className="text-[15px] leading-7 text-[var(--ds-charcoal)] whitespace-pre-line">
              {paper.abstract}
            </p>
          </section>
        </article>
      )}

      <LoginPromptModal
        open={loginPromptOpen}
        onClose={() => setLoginPromptOpen(false)}
        redirectPath={location.pathname}
      />
    </div>
  );
}
