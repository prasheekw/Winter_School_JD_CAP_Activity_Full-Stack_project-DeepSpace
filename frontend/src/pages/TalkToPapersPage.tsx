import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Compass,
  Cpu,
  ExternalLink,
  Info,
  Layers,
  Loader2,
  MessageSquareText,
  Send,
} from 'lucide-react';
import { useSavedPapers } from '../context/SavedPapersContext';
import { useConversations } from '../context/ConversationContext';
import { getCanonicalArxivId, truncateText } from '../utils/formatters';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateMessage';
import { MarkdownRenderer } from '../components/common/MarkdownRenderer';
import { ConstellationDiagram, SectionEyebrow } from '../components/common/ObservatoryMotifs';

const MAX_QUERY_LENGTH = 200;

interface LocationState {
  selectedSavedPaperId?: number;
}

const SUGGESTED_PROMPTS = [
  'What methodology do my saved papers use?',
  'Summarize the main observational findings.',
  'Compare conclusions across the saved papers.',
];

export function TalkToPapersPage() {
  const {
    savedPapers,
    isLoading,
    error,
    ingestionStates,
    refreshSavedPapers,
    ingestSavedPaper,
  } = useSavedPapers();

  const {
    ragTurns,
    isRagQuerying,
    ragActiveQuery,
    ragError,
    ragFailedQuery,
    submitRagQuestion,
    setRagValidationError,
  } = useConversations();

  const location = useLocation();
  const focusedSavedPaperId = (location.state as LocationState | null)?.selectedSavedPaperId;

  const [questionInput, setQuestionInput] = useState('');
  const [mobileLibraryOpen, setMobileLibraryOpen] = useState(Boolean(focusedSavedPaperId));

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const hasAutoScrolledRef = useRef(false);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const behavior: ScrollBehavior = hasAutoScrolledRef.current ? 'smooth' : 'auto';
    container.scrollTo({ top: container.scrollHeight, behavior });
    hasAutoScrolledRef.current = true;
  }, [ragTurns.length, isRagQuerying, ragError]);

  const handleAsk = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = questionInput.trim();
    if (!trimmed || isRagQuerying || savedPapers.length === 0) return;

    if (trimmed.length > MAX_QUERY_LENGTH) {
      setRagValidationError(`Questions cannot exceed ${MAX_QUERY_LENGTH} characters.`);
      return;
    }

    setQuestionInput('');
    const ok = await submitRagQuestion(trimmed);
    if (!ok) {
      setQuestionInput(trimmed);
    }
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
      <header className="shrink-0 space-y-2.5">
        <SectionEyebrow
          code="OBS-04"
          label="Library RAG Observatory"
          rightSlot={`TOP-5 PASSAGE RETRIEVAL // MAX ${MAX_QUERY_LENGTH} CHARS`}
        />
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-medium tracking-tight text-[var(--ds-charcoal)] sm:text-4xl">
            Talk to Papers
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--ds-text-secondary)]">
            Ask grounded questions across the full text of processed research papers in your saved library.
          </p>
        </div>
      </header>

      <div className="shrink-0 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-charcoal)] px-4 py-3 text-[var(--ds-paper)]">
        <div className="flex items-start gap-3">
          <span className="mt-1 h-2 w-2 shrink-0 bg-[var(--ds-lime)]" aria-hidden="true" />
          <div className="min-w-0 space-y-0.5 text-xs leading-relaxed">
            <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[var(--ds-lime)] uppercase">
              Library-Wide Retrieval Scope
            </p>
            <p className="text-[var(--ds-paper)]/90">
              AI chat automatically searches the top 5 most relevant passages across{' '}
              <strong className="font-semibold text-[var(--ds-paper)]">
                all processed papers in your saved library
              </strong>
              , not just a single selected paper. Use{' '}
              <span className="font-mono text-[var(--ds-lime)]">Prepare for AI chat</span> on any saved paper below to index its PDF before asking questions.
            </p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <LoadingState message="Loading saved papers..." />
        </div>
      ) : error ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ErrorState
            title="Could not load saved papers"
            message={error}
            onRetry={() => void refreshSavedPapers()}
          />
        </div>
      ) : savedPapers.length === 0 ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <EmptyState
            icon={<MessageSquareText className="h-5 w-5" />}
            title="Save some research papers to start asking questions about them."
            description="Bookmark papers from Discover Papers into My Library, prepare them for AI chat, and return here to ask questions across your processed collection."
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
        </div>
      ) : (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 lg:grid lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] lg:gap-6">
          {/* Saved Library Preparation Panel */}
          <aside className="flex shrink-0 flex-col rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-surface-elevated)] p-4 lg:col-span-5 lg:min-h-0 lg:min-w-0">
            <div className="flex shrink-0 items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-mono text-xs font-semibold tracking-[0.12em] text-[var(--ds-charcoal)] uppercase">
                  Saved Library ({savedPapers.length})
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ds-text-secondary)]">
                  Prepare individual papers for cross-library search
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Layers className="hidden h-4 w-4 text-[var(--ds-muted)] lg:block" />
                <button
                  type="button"
                  onClick={() => setMobileLibraryOpen((prev) => !prev)}
                  aria-expanded={mobileLibraryOpen}
                  className="inline-flex items-center gap-1 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] px-2 py-1 font-mono text-[11px] font-medium text-[var(--ds-charcoal)] lg:hidden"
                >
                  <span>{mobileLibraryOpen ? 'Hide' : 'Show'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      mobileLibraryOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
            </div>

            <ul
              className={`mt-3 min-h-0 space-y-2.5 overflow-y-auto border-t border-[var(--ds-border-subtle)] pt-3 pr-1 ${
                mobileLibraryOpen ? 'max-h-48 lg:max-h-none lg:flex-1' : 'hidden lg:block lg:flex-1'
              }`}
            >
              {savedPapers.map((entry) => {
                const canonicalId = getCanonicalArxivId(entry.paper);
                const ingestion = ingestionStates[entry.saved_paper_id];
                const isIngesting = ingestion?.status === 'ingesting';
                const isFocused = focusedSavedPaperId === entry.saved_paper_id;

                return (
                  <li
                    key={entry.saved_paper_id}
                    className={`min-w-0 rounded-sm border p-3 transition ${
                      isFocused
                        ? 'ds-lime-rail border-[var(--ds-charcoal)] bg-[var(--ds-paper)]'
                        : 'border-[var(--ds-border-subtle)] bg-[var(--ds-paper)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        {isFocused && (
                          <span className="mb-1 inline-block rounded-sm bg-[var(--ds-lime)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--ds-charcoal)] uppercase">
                            Focused from library
                          </span>
                        )}
                        <p className="break-words font-serif text-sm font-medium leading-snug text-[var(--ds-charcoal)]">
                          {truncateText(entry.paper.title, 95)}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--ds-muted)]">
                          <span>arXiv:{canonicalId}</span>
                          <span>•</span>
                          <span>LIB-{entry.saved_paper_id}</span>
                        </div>
                      </div>
                    </div>

                    {ingestion?.status === 'completed' && ingestion.result && (
                      <div
                        role="status"
                        className="mt-2.5 flex items-start gap-2 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-surface-elevated)] px-2.5 py-2 text-xs text-[var(--ds-charcoal)]"
                      >
                        {ingestion.result.chunks_processed > 0 ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="min-w-0 break-words">
                          <strong className="font-mono font-semibold">
                            {ingestion.result.chunks_processed} chunks processed
                          </strong>{' '}
                          {ingestion.result.chunks_processed === 0
                            ? '— No new chunks were added.'
                            : `— ${ingestion.result.message}`}
                        </span>
                      </div>
                    )}

                    {ingestion?.status === 'error' && ingestion.error && (
                      <div
                        role="alert"
                        className="mt-2.5 flex items-start gap-2 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-surface-elevated)] px-2.5 py-2 text-xs text-[var(--ds-charcoal)]"
                      >
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span className="min-w-0 break-words">{ingestion.error}</span>
                      </div>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--ds-border-subtle)] pt-2.5">
                      <button
                        type="button"
                        disabled={isIngesting}
                        onClick={() => void ingestSavedPaper(entry.saved_paper_id)}
                        className="inline-flex items-center gap-1.5 rounded-sm bg-[var(--ds-lime)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ds-charcoal)] ring-1 ring-[var(--ds-charcoal)]/30 transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isIngesting ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Preparing...
                          </>
                        ) : (
                          <>
                            <Cpu className="h-3.5 w-3.5" />
                            Prepare for AI chat
                          </>
                        )}
                      </button>

                      {entry.paper.pdf_url && (
                        <a
                          href={entry.paper.pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ds-text-secondary)] transition hover:text-[var(--ds-charcoal)]"
                        >
                          <ExternalLink className="h-3 w-3" />
                          PDF
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Conversation & Sources Panel */}
          <section className="flex min-h-0 min-w-0 flex-1 flex-col rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-surface-elevated)] lg:col-span-7">
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--ds-border-subtle)] px-5 py-3">
              <span className="font-mono text-xs font-semibold tracking-[0.12em] text-[var(--ds-charcoal)] uppercase">
                Research Dialogue
              </span>
              <span className="font-mono text-[11px] text-[var(--ds-muted)]">
                {ragTurns.length} {ragTurns.length === 1 ? 'EXCHANGE' : 'EXCHANGES'}
              </span>
            </div>

            <div
              ref={messagesContainerRef}
              className="min-h-0 min-w-0 flex-1 space-y-5 overflow-x-hidden overflow-y-auto p-5"
            >
              {ragTurns.length === 0 && !isRagQuerying ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <ConstellationDiagram />
                  <h2 className="mt-3 font-serif text-lg font-medium text-[var(--ds-charcoal)]">
                    Ask across your processed papers
                  </h2>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--ds-text-secondary)]">
                    Questions retrieve up to 5 relevant passages across all prepared papers in your saved library and return grounded answers with source page citations.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {SUGGESTED_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => setQuestionInput(prompt)}
                        className="rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] px-2.5 py-1 text-xs text-[var(--ds-charcoal)] transition hover:border-[var(--ds-charcoal)] hover:bg-[var(--ds-lime)]/35"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="min-w-0 space-y-6">
                  {ragTurns.map((turn) => (
                    <div
                      key={turn.id}
                      className="min-w-0 space-y-4 border-b border-[var(--ds-border-subtle)] pb-6 last:border-b-0 last:pb-0"
                    >
                      <div className="min-w-0 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-charcoal)] px-4 py-3 text-[var(--ds-paper)]">
                        <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--ds-lime)] uppercase">
                          Question
                        </span>
                        <p className="mt-1 break-words text-sm leading-relaxed">
                          {turn.response.query || turn.query}
                        </p>
                      </div>

                      <div className="ds-lime-rail min-w-0 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] p-4">
                        <span className="mb-1 block font-mono text-[10px] tracking-[0.16em] text-[var(--ds-muted)] uppercase">
                          Grounded Answer
                        </span>
                        <MarkdownRenderer content={turn.response.answer} />
                      </div>

                      {turn.response.sources.length > 0 ? (
                        <div className="min-w-0 space-y-2">
                          <h3 className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[var(--ds-muted)] uppercase">
                            Source References ({turn.response.sources.length})
                          </h3>
                          <ul className="min-w-0 space-y-2">
                            {turn.response.sources.map((source, sourceIdx) => (
                              <li
                                key={`${source.arxiv_id}-${source.page_number ?? 'na'}-${sourceIdx}`}
                                className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] px-3.5 py-2.5"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="break-words font-serif text-sm font-medium text-[var(--ds-charcoal)]">
                                    {source.title}
                                  </p>
                                  <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--ds-muted)]">
                                    <a
                                      href={`https://arxiv.org/abs/${source.arxiv_id
                                        .split('/')
                                        .map(encodeURIComponent)
                                        .join('/')}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 break-all font-medium text-[var(--ds-charcoal)] underline decoration-[var(--ds-lime)] decoration-2 underline-offset-2 transition hover:bg-[var(--ds-lime)]/35"
                                    >
                                      arXiv:{source.arxiv_id}
                                      <ExternalLink className="h-3 w-3 shrink-0" />
                                    </a>
                                    <span aria-hidden="true">•</span>
                                    <span>
                                      {source.page_number !== null && source.page_number !== undefined
                                        ? `Page ${source.page_number}`
                                        : 'Page unavailable'}
                                    </span>
                                  </div>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] px-3.5 py-2.5 text-xs text-[var(--ds-text-secondary)]">
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ds-charcoal)]" />
                          <span>
                            No source citations were returned. If your saved papers have not been prepared yet, use{' '}
                            <strong className="font-semibold text-[var(--ds-charcoal)]">Prepare for AI chat</strong>{' '}
                            in the Saved Library panel.
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {isRagQuerying && ragActiveQuery && (
                <div className="min-w-0 space-y-3 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-paper)] p-4">
                  <p className="break-words text-xs font-medium text-[var(--ds-charcoal)]">
                    {ragActiveQuery}
                  </p>
                  <div className="flex items-center gap-2.5 text-sm text-[var(--ds-charcoal)]">
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                    <span>Searching processed library passages and generating answer...</span>
                  </div>
                </div>
              )}

              {ragError && (
                <div
                  role="alert"
                  className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-paper)] px-4 py-3 text-xs text-[var(--ds-charcoal)]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span className="break-words">{ragError}</span>
                  </div>
                  {ragFailedQuery && (
                    <button
                      type="button"
                      onClick={() => void submitRagQuestion(ragFailedQuery)}
                      className="shrink-0 rounded-sm bg-[var(--ds-charcoal)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--ds-paper)] transition hover:bg-[var(--ds-lime)] hover:text-[var(--ds-charcoal)]"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}
            </div>

            <form
              onSubmit={(event) => void handleAsk(event)}
              className="shrink-0 space-y-2 border-t border-[var(--ds-border-subtle)] bg-[var(--ds-charcoal)] p-4 text-[var(--ds-paper)]"
            >
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="text"
                  value={questionInput}
                  onChange={(event) => setQuestionInput(event.target.value)}
                  maxLength={MAX_QUERY_LENGTH}
                  disabled={isRagQuerying}
                  placeholder="Ask a question across your processed library papers..."
                  aria-label="Ask a question about saved papers"
                  className="min-w-0 flex-1 rounded-sm border border-[var(--ds-muted)]/50 bg-[var(--ds-paper)] px-3.5 py-2.5 text-sm text-[var(--ds-charcoal)] placeholder-[var(--ds-muted)] transition focus:border-[var(--ds-lime)] focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={isRagQuerying || !questionInput.trim()}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-sm bg-[var(--ds-lime)] px-4 py-2.5 text-sm font-semibold text-[var(--ds-charcoal)] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  Ask Library
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--ds-muted)]">
                <span className="truncate">Searches across all prepared papers in your saved library</span>
                <span className="shrink-0">
                  {questionInput.length}/{MAX_QUERY_LENGTH}
                </span>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
