import { Fragment, type ReactNode } from 'react';

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenPattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIndex = 0;

  while ((match = tokenPattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={keyIndex++} className="font-semibold text-[var(--ds-charcoal)]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={keyIndex++}
          className="break-all rounded-sm border border-[var(--ds-border-subtle)] bg-[var(--ds-surface-recessed)] px-1.5 py-0.5 font-mono text-xs text-[var(--ds-charcoal)]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(token);
      if (linkMatch) {
        nodes.push(
          <a
            key={keyIndex++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="break-words font-medium text-[var(--ds-charcoal)] underline decoration-[var(--ds-lime)] decoration-2 underline-offset-2 transition hover:bg-[var(--ds-lime)]/40"
          >
            {linkMatch[1]}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.map((node, index) => <Fragment key={index}>{node}</Fragment>);
}

/**
 * Lightweight, XSS-safe Markdown renderer for structured AI research reports and RAG answers.
 * Supports headings, paragraphs, unordered/ordered lists, bold, inline code, and external links.
 */
export function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h4
          key={index}
          className="mt-4 mb-1.5 font-mono text-xs font-semibold tracking-wider text-[var(--ds-charcoal)] uppercase"
        >
          {renderInline(trimmed.slice(4))}
        </h4>,
      );
      index += 1;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h3
          key={index}
          className="mt-5 mb-2 border-b border-[var(--ds-border-subtle)] pb-1 font-serif text-lg font-medium text-[var(--ds-charcoal)]"
        >
          {renderInline(trimmed.slice(3))}
        </h3>,
      );
      index += 1;
      continue;
    }

    if (trimmed.startsWith('# ')) {
      blocks.push(
        <h2
          key={index}
          className="mt-5 mb-2 font-serif text-xl font-medium tracking-tight text-[var(--ds-charcoal)]"
        >
          {renderInline(trimmed.slice(2))}
        </h2>,
      );
      index += 1;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (index < lines.length && /^[-*]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^[-*]\s+/, ''));
        index += 1;
      }
      blocks.push(
        <ul
          key={`ul-${index}`}
          className="my-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--ds-charcoal)] marker:text-[var(--ds-muted)]"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (index < lines.length && /^\d+\.\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^\d+\.\s+/, ''));
        index += 1;
      }
      blocks.push(
        <ol
          key={`ol-${index}`}
          className="my-2.5 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--ds-charcoal)]"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    const paragraphLines: string[] = [];
    while (
      index < lines.length &&
      lines[index].trim() !== '' &&
      !/^(#{1,3}\s+|[-*]\s+|\d+\.\s+)/.test(lines[index].trim())
    ) {
      paragraphLines.push(lines[index].trim());
      index += 1;
    }

    blocks.push(
      <p key={`p-${index}`} className="my-2.5 text-sm leading-7 text-[var(--ds-charcoal)]">
        {renderInline(paragraphLines.join(' '))}
      </p>,
    );
  }

  return <div className="min-w-0 space-y-1 break-words">{blocks}</div>;
}
