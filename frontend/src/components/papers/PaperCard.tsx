import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, Calendar, ExternalLink, FileText, Loader2 } from 'lucide-react';
import type { Paper } from '../../types/api';
import {
  formatAuthors,
  formatDate,
  getCanonicalArxivId,
  getPaperDetailsPath,
  truncateText,
} from '../../utils/formatters';

interface PaperCardProps {
  paper: Paper;
  isSaved?: boolean;
  isSaving?: boolean;
  onSaveClick?: (paper: Paper) => void;
  saveError?: string | null;
}

export function PaperCard({
  paper,
  isSaved = false,
  isSaving = false,
  onSaveClick,
  saveError,
}: PaperCardProps) {
  const canonicalId = getCanonicalArxivId(paper);
  const detailsPath = getPaperDetailsPath(paper);

  return (
    <article className="rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-surface-elevated)] p-5 transition hover:border-[var(--ds-charcoal)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {paper.primary_category && (
            <span className="rounded-sm bg-[var(--ds-charcoal)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--ds-lime)]">
              {paper.primary_category}
            </span>
          )}
          {canonicalId && (
            <span className="rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] px-2 py-0.5 font-mono text-[11px] text-[var(--ds-charcoal)]">
              arXiv:{canonicalId}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--ds-muted)]">
            <Calendar className="h-3 w-3" />
            {formatDate(paper.published)}
          </span>
        </div>

        {onSaveClick && (
          <button
            type="button"
            disabled={isSaving || isSaved}
            onClick={() => onSaveClick(paper)}
            className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-semibold transition ${
              isSaved
                ? 'border-[var(--ds-charcoal)]/40 bg-[var(--ds-lime)] text-[var(--ds-charcoal)]'
                : 'border-[var(--ds-charcoal)]/35 bg-[var(--ds-paper)] text-[var(--ds-charcoal)] hover:border-[var(--ds-charcoal)] hover:bg-[var(--ds-charcoal)] hover:text-[var(--ds-paper)]'
            } disabled:cursor-default disabled:opacity-95`}
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Saving...
              </>
            ) : isSaved ? (
              <>
                <BookmarkCheck className="h-3.5 w-3.5" />
                Saved
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" />
                Save paper
              </>
            )}
          </button>
        )}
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
          {truncateText(paper.abstract, 280)}
        </p>
      )}

      {saveError && (
        <p className="mt-2.5 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-paper)] px-2.5 py-1.5 font-mono text-xs text-[var(--ds-charcoal)]" role="alert">
          {saveError}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-5 border-t border-[var(--ds-border-subtle)] pt-3 text-xs font-medium">
        <Link
          to={detailsPath}
          state={{ paper }}
          className="inline-flex items-center gap-1.5 font-semibold text-[var(--ds-charcoal)] underline decoration-[var(--ds-lime)] decoration-2 underline-offset-4 transition hover:bg-[var(--ds-lime)]/35"
        >
          <FileText className="h-3.5 w-3.5" />
          View details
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
      </div>
    </article>
  );
}
