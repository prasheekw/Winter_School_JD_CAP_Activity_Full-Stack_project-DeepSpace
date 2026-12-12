import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ExternalLink, Loader2, Send, Sparkles } from 'lucide-react';
import { useConversations } from '../context/ConversationContext';
import { MarkdownRenderer } from '../components/common/MarkdownRenderer';
import { ErrorState } from '../components/common/StateMessage';
import { ConstellationDiagram, SectionEyebrow } from '../components/common/ObservatoryMotifs';

const MAX_QUERY_LENGTH = 200;

const EXAMPLE_QUESTIONS = [
  'How do James Webb observations constrain exoplanet atmospheres?',
  'Recent approaches to detecting primordial black holes',
  'Tell me about Saturn ring dynamics',
];

export function AssistantPage() {
  const {
    assistantTurns,
    isAssistantGenerating,
    assistantActiveQuery,
    assistantError,
    assistantFailedQuery,
    submitAssistantQuestion,
  } = useConversations();

  const [queryInput, setQueryInput] = useState('');
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const hasAutoScrolledRef = useRef(false);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const behavior: ScrollBehavior = hasAutoScrolledRef.current ? 'smooth' : 'auto';
    container.scrollTo({ top: container.scrollHeight, behavior });
    hasAutoScrolledRef.current = true;
  }, [assistantTurns.length, isAssistantGenerating, assistantError]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = queryInput.trim();
    if (!trimmed || isAssistantGenerating) return;

    setQueryInput('');
    const ok = await submitAssistantQuestion(trimmed);
    if (!ok) {
      setQueryInput(trimmed);
    }
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
      <header className="shrink-0 space-y-2.5">
        <SectionEyebrow code="OBS-03" label="arXiv Synthesis Engine" rightSlot="MAX 200 CHARS" />
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-medium tracking-tight text-[var(--ds-charcoal)] sm:text-4xl">
            AI Research Assistant
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--ds-text-secondary)]">
            Ask a scientific question. DeepSpace searches arXiv for relevant papers and compiles a structured research report.
          </p>
        </div>
      </header>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-surface-elevated)]">
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--ds-border-subtle)] px-5 py-3">
          <span className="font-mono text-xs font-semibold tracking-[0.12em] text-[var(--ds-charcoal)] uppercase">
            Synthesis Dialogue
          </span>
          <span className="font-mono text-[11px] text-[var(--ds-muted)]">
            {assistantTurns.length} {assistantTurns.length === 1 ? 'EXCHANGE' : 'EXCHANGES'}
          </span>
        </div>

        <div
          ref={messagesContainerRef}
          className="min-h-0 min-w-0 flex-1 space-y-5 overflow-x-hidden overflow-y-auto p-5"
        >
          {assistantTurns.length === 0 && !isAssistantGenerating && !assistantError ? (
            <div className="flex flex-col items-center justify-center gap-3.5 py-8 text-center">
              <ConstellationDiagram />
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-[var(--ds-charcoal)] text-[var(--ds-lime)]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="max-w-md space-y-1.5">
                <h2 className="font-serif text-lg font-medium text-[var(--ds-charcoal)]">
                  Ready for your research question
                </h2>
                <p className="text-sm leading-relaxed text-[var(--ds-text-secondary)]">
                  Submit a question below to retrieve relevant arXiv papers and generate a concise research synthesis.
                </p>
              </div>
            </div>
          ) : (
            <div className="min-w-0 space-y-6">
              {assistantTurns.map((turn) => {
                const item = turn.response;
                return (
                  <article
                    key={turn.id}
                    className="min-w-0 space-y-4 border-b border-[var(--ds-border-subtle)] pb-6 last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-charcoal)] px-4 py-3 text-[var(--ds-paper)]">
                      <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-[var(--ds-lime)] uppercase">
                        <span className="h-1.5 w-1.5 bg-[var(--ds-lime)]" aria-hidden="true" />
                        <span>Research Query</span>
                      </div>
                      <h2 className="mt-1 break-words font-serif text-lg font-medium text-[var(--ds-paper)]">
                        {item.query}
                      </h2>
                    </div>

                    <div className="min-w-0 space-y-2">
                      <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--ds-muted)] uppercase">
                        Synthesis Report
                      </span>
                      <div className="ds-lime-rail min-w-0 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] p-4 sm:p-5">
                        <MarkdownRenderer content={item.report} />
                      </div>
                    </div>

                    {item.papers && item.papers.length > 0 && (
                      <div className="min-w-0 space-y-2.5 border-t border-[var(--ds-border-subtle)] pt-4">
                        <h3 className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[var(--ds-muted)] uppercase">
                          Referenced arXiv Papers ({item.papers.length})
                        </h3>
                        <ul className="min-w-0 space-y-2">
                          {item.papers.map((paper, paperIdx) => (
                            <li
                              key={`${paper.abstract_url}-${paperIdx}`}
                              className="flex min-w-0 flex-col justify-between gap-2 rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-paper)] px-4 py-3 sm:flex-row sm:items-center"
                            >
                              <span className="min-w-0 break-words text-sm font-medium text-[var(--ds-charcoal)]">
                                {paper.title}
                              </span>
                              <div className="flex shrink-0 items-center gap-3 text-xs font-medium">
                                <a
                                  href={paper.abstract_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-[var(--ds-charcoal)] underline decoration-[var(--ds-lime)] decoration-2 underline-offset-4 transition hover:bg-[var(--ds-lime)]/35"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  Abstract
                                </a>
                                {paper.pdf_url && (
                                  <a
                                    href={paper.pdf_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[var(--ds-text-secondary)] transition hover:text-[var(--ds-charcoal)]"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    PDF
                                  </a>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {isAssistantGenerating && assistantActiveQuery && (
            <div className="min-w-0 space-y-3 rounded-sm border border-[var(--ds-charcoal)] bg-[var(--ds-paper)] p-4">
              <div className="border-b border-[var(--ds-border-subtle)] pb-2.5">
                <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--ds-muted)] uppercase">
                  Active Query
                </span>
                <p className="mt-1 break-words font-serif text-base font-medium text-[var(--ds-charcoal)]">
                  {assistantActiveQuery}
                </p>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-[var(--ds-charcoal)]">
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                <span>Generating research report from arXiv papers...</span>
              </div>
            </div>
          )}

          {assistantError && (
            <ErrorState
              title="Research report failed"
              message={assistantError}
              onRetry={
                assistantFailedQuery
                  ? () => void submitAssistantQuestion(assistantFailedQuery)
                  : undefined
              }
            />
          )}
        </div>

        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="shrink-0 space-y-2.5 border-t border-[var(--ds-border-subtle)] bg-[var(--ds-charcoal)] p-4 text-[var(--ds-paper)]"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={queryInput}
              onChange={(event) => setQueryInput(event.target.value)}
              maxLength={MAX_QUERY_LENGTH}
              disabled={isAssistantGenerating}
              placeholder="Ask a scientific research question..."
              aria-label="Research question"
              className="min-w-0 flex-1 rounded-sm border border-[var(--ds-muted)]/50 bg-[var(--ds-paper)] px-3.5 py-2.5 text-sm text-[var(--ds-charcoal)] placeholder-[var(--ds-muted)] transition focus:border-[var(--ds-lime)] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isAssistantGenerating || !queryInput.trim()}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-sm bg-[var(--ds-lime)] px-5 py-2.5 text-sm font-semibold text-[var(--ds-charcoal)] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isAssistantGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Ask Assistant
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] tracking-[0.14em] text-[var(--ds-muted)] uppercase">
                Examples:
              </span>
              {EXAMPLE_QUESTIONS.map((example) => (
                <button
                  key={example}
                  type="button"
                  disabled={isAssistantGenerating}
                  onClick={() => setQueryInput(example)}
                  className="max-w-full truncate rounded-sm border border-[var(--ds-muted)]/40 px-2 py-0.5 text-left text-[11px] text-[var(--ds-paper)]/85 transition hover:border-[var(--ds-lime)] hover:text-[var(--ds-lime)] disabled:opacity-50"
                >
                  {example}
                </button>
              ))}
            </div>
            <span className="shrink-0 font-mono text-[11px] text-[var(--ds-muted)]">
              {queryInput.length}/{MAX_QUERY_LENGTH}
            </span>
          </div>
        </form>
      </section>
    </div>
  );
}
