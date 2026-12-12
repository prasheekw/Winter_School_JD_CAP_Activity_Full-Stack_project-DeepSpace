import type { Paper } from '../types/api';

export function formatDate(isoDate: string | undefined | null): string {
  if (!isoDate) return 'Date unavailable';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Date unavailable';

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}

export function formatAuthors(authors: string[] | undefined, maxVisible = 3): string {
  if (!authors || authors.length === 0) return 'Unknown authors';
  if (authors.length <= maxVisible) {
    return authors.join(', ');
  }
  return `${authors.slice(0, maxVisible).join(', ')} +${authors.length - maxVisible} more`;
}

export function truncateText(text: string | undefined | null, maxLength = 260): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}…`;
}

export function getCanonicalArxivId(paper: Pick<Paper, 'canonical_arxiv_id' | 'arxiv_id' | 'versioned_id'>): string {
  if (paper.canonical_arxiv_id && paper.canonical_arxiv_id.trim()) {
    return paper.canonical_arxiv_id.trim();
  }
  if (paper.versioned_id && paper.versioned_id.trim()) {
    return paper.versioned_id.replace(/v\d+$/, '').trim();
  }
  return paper.arxiv_id.trim();
}

export function getPaperDetailsPath(paper: Pick<Paper, 'canonical_arxiv_id' | 'arxiv_id' | 'versioned_id'>): string {
  const canonicalId = getCanonicalArxivId(paper);
  return `/papers/${encodeURIComponent(canonicalId)}`;
}

export function getUserInitials(name: string | undefined | null): string {
  if (!name) return 'DS';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
