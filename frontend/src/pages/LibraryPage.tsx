import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  Calendar,
  CheckCircle2,
  Compass,
  Cpu,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  MessageSquareText,
  Trash2,
} from 'lucide-react';
import { useSavedPapers } from '../context/SavedPapersContext';
import {
  formatAuthors,
  formatDate,
  getCanonicalArxivId,
  getPaperDetailsPath,
  truncateText,
} from '../utils/formatters';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateMessage';
import { SectionEyebrow } from '../components/common/ObservatoryMotifs';

export function LibraryPage() {
  const {
    savedPapers,
    count,
    isLoading,
    error,
    removingIds,
    ingestionStates,
    refreshSavedPapers,
    removeSavedPaper,
    ingestSavedPaper,
  } = useSavedPapers();

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const handleRemove = async (savedPaperId: number, title: string) => {
    setStatusMessage(null);
    setRemoveError(null);

    const result = await removeSavedPaper(savedPaperId);
    if (result.ok) {
      setStatusMessage(`Removed "${truncateText(title, 60)}" from your library.`);
    } else if (result.error) {
      setRemoveError(result.error);
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <SectionEyebrow
          code="OBS-02"
          label="Personal Research Archive"
          rightSlot={
            !isLoading && !error ? (
              <span className="inline-flex items-center gap-1.5 rounded-sm bg-[var(--ds-charcoal)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ds-paper)]">
                <span className="h-1.5 w-1.5 bg-[var(--ds-lime)]" aria-hidden="true" />
                {count} {count === 1 ? 'SAVED PAPER' : 'SAVED PAPERS'}
              </span>
            ) : undefined
          }
        />

        <div className="space-y-1.5">
          <h1 className="font-serif text-3xl font-medium tracking-tight text-[var(--ds-charcoal)] sm:text-4xl">
            My Library
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--ds-text-secondary)]">
            Manage saved arXiv papers and prepare individual PDFs for AI chat. Prepared papers are indexed into your library so Talk to Papers can search across all processed papers.
          </p>
        </div>
      </header>

      {statusMessage && (
        <div
          role="status"
          className="ds-lime-rail flex items-center gap-2.5 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-surface-elevated)] px-4 py-3 text-sm text-[var(--ds-charcoal)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ds-charcoal)]" />
          <span>{statusMessage}</span>
        </div>
      )}

      {removeError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-surface-elevated)] px-4 py-3 text-sm text-[var(--ds-charcoal)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{removeError}</span>
        </div>
      )}

      {isLoading ? (
        <LoadingState message="Loading saved papers..." />
      ) : error ? (
        <ErrorState
          title="Could not load your library"
          message={error}
          onRetry={() => void refreshSavedPapers()}
        />
      ) : savedPapers.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-5 w-5" />}
          title="You haven't saved any papers yet."
          description="Search arXiv in Discover Papers and bookmark papers to build your personal research library."
          action={
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-sm bg-[var(--ds-lime)] px-4 py-2 text-sm font-semibold text-[var(--ds-charcoal)] ring-1 ring-[var(--ds-charcoal)]/25 transition hover:brightness-95"
            >
              <Compass className="h-4 w-4" />
              Discover Papers
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {savedPapers.map((entry) => {
            const { paper } = entry;
            const canonicalId = getCanonicalArxivId(paper);
            const detailsPath = getPaperDetailsPath(paper);
            const isRemoving = Boolean(removingIds[entry.saved_paper_id]);
            const ingestion = ingestionStates[entry.saved_paper_id];
            const isIngesting = ingestion?.status === 'ingesting';

            return (
              <article
                key={entry.saved_paper_id}
                className="rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-surface-elevated)] p-5 transition hover:border-[var(--ds-charcoal)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {paper.primary_category && (
                      <span className="rounded-sm bg-[var(--ds-charcoal)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--ds-lime)]">
                        {paper.primary_category}
                      </span>
                    )}
                    <span className="rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] px-2 py-0.5 font-mono text-[11px] text-[var(--ds-charcoal)]">
                      arXiv:{canonicalId}
                    </span>
                    <span className="rounded-sm border border-[var(--ds-border-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--ds-muted)]">
                      LIB-{entry.saved_paper_id}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--ds-muted)]">
                      <Calendar className="h-3 w-3" />
                      {formatDate(paper.published)}
                    </span>
                    {entry.saved_at && (
                      <span className="font-mono text-[11px] text-[var(--ds-muted)]">
                        • Saved {formatDate(entry.saved_at)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isRemoving || isIngesting}
                    onClick={() => void handleRemove(entry.saved_paper_id, paper.title)}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] px-3 py-1.5 text-xs font-medium text-[var(--ds-charcoal)] transition hover:border-[var(--ds-charcoal)] hover:bg-[var(--ds-charcoal)] hover:text-[var(--ds-paper)] disabled:opacity-50"
                  >
                    {isRemoving ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Removing...
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </>
                    )}
                  </button>
                </div>

                <h2 className="mt-3.5 font-serif text-xl font-medium leading-snug text-[var(--ds-charcoal)]">
                  <Link
                    to={detailsPath}
                    state={{ paper }}
                    className="underline decoration-transparent decoration-2 underline-offset-4 transition hover:decoration-[var(--ds-lime)]"
                  >
                    {paper.title}
                  </Link>
                </h2>

                <p className="mt-1.5 text-xs font-medium text-[var(--ds-text-secondary)]">
                  {formatAuthors(paper.authors, 4)}
                </p>

                {paper.abstract && (
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ds-charcoal)]/90">
                    {truncateText(paper.abstract, 260)}
                  </p>
                )}

                {ingestion?.status === 'completed' && ingestion.result && (
                  <div
                    role="status"
                    className="ds-lime-rail mt-4 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] px-3.5 py-2.5 text-xs text-[var(--ds-charcoal)]"
                  >
                    <div className="flex items-center gap-2">
                      {ingestion.result.chunks_processed > 0 ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ds-charcoal)]" />
                      ) : (
                        <Info className="h-4 w-4 shrink-0 text-[var(--ds-charcoal)]" />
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
                    <span className="font-mono text-[11px] text-[var(--ds-muted)]">
                      arXiv:{ingestion.result.arxiv_id}
                    </span>
                  </div>
                )}

                {ingestion?.status === 'error' && ingestion.error && (
                  <div
                    role="alert"
                    className="mt-4 flex items-center gap-2 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-paper)] px-3.5 py-2.5 text-xs text-[var(--ds-charcoal)]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{ingestion.error}</span>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ds-border-subtle)] pt-3.5">
                  <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
                    <Link
                      to={detailsPath}
                      state={{ paper }}
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--ds-charcoal)] underline decoration-[var(--ds-lime)] decoration-2 underline-offset-4 transition hover:bg-[var(--ds-lime)]/35"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Open details
                    </Link>

                    {paper.pdf_url && (
                      <a
                        href={paper.pdf_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[var(--ds-text-secondary)] transition hover:text-[var(--ds-charcoal)]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open PDF
                      </a>
                    )}

                    <Link
                      to="/talk-to-papers"
                      state={{ selectedSavedPaperId: entry.saved_paper_id }}
                      className="inline-flex items-center gap-1.5 text-[var(--ds-charcoal)] transition hover:underline hover:decoration-[var(--ds-lime)] hover:decoration-2 hover:underline-offset-4"
                    >
                      <MessageSquareText className="h-3.5 w-3.5" />
                      Talk to Papers
                    </Link>
                  </div>

                  <button
                    type="button"
                    disabled={isIngesting || isRemoving}
                    onClick={() => void ingestSavedPaper(entry.saved_paper_id)}
                    className="inline-flex items-center gap-1.5 rounded-sm bg-[var(--ds-lime)] px-3 py-1.5 text-xs font-semibold text-[var(--ds-charcoal)] ring-1 ring-[var(--ds-charcoal)]/30 transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isIngesting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Preparing for AI chat...
                      </>
                    ) : (
                      <>
                        <Cpu className="h-3.5 w-3.5" />
                        Prepare for AI chat
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
