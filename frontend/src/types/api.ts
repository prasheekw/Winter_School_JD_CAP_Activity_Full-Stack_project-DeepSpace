export interface UserProfile {
  id: number;
  email: string;
  name: string;
  profile_picture: string | null;
  email_verified?: boolean;
}

export interface Paper {
  arxiv_id: string;
  versioned_id: string;
  version_number: number | null;
  title: string;
  abstract: string;
  authors: string[];
  published: string;
  updated: string;
  categories: string[];
  primary_category: string | null;
  abstract_url: string;
  pdf_url: string | null;
  canonical_arxiv_id?: string;
  paper_id?: number;
}

export interface DiscoverPapersResponse {
  total_results: number;
  papers: Paper[];
}

export interface PaperSearchResponse {
  total_results: number;
  page: number;
  page_size: number;
  total_pages: number;
  papers: Paper[];
}

export interface SavePaperRequest {
  canonical_arxiv_id: string;
}

export interface SavePaperResponse {
  message: string;
  saved_paper_id: number;
  paper_id: number;
  arxiv_id: string;
  canonical_arxiv_id: string;
  saved_at: string;
}

export interface SavedPaperEntry {
  saved_paper_id: number;
  saved_at: string;
  paper: Paper & {
    paper_id: number;
    canonical_arxiv_id: string;
  };
}

export interface SavedPapersListResponse {
  count: number;
  saved_papers: SavedPaperEntry[];
}

export interface UnsavePaperResponse {
  message: string;
  saved_paper_id: number;
  paper_id: number;
  metadata_deleted: boolean;
}

export interface AssistantRequest {
  query: string;
}

export interface AssistantPaperLink {
  title: string;
  abstract_url: string;
  pdf_url: string | null;
}

export interface AssistantResponse {
  query: string;
  report: string;
  papers: AssistantPaperLink[];
}

export interface RagQueryRequest {
  query: string;
}

export interface RagSource {
  title: string;
  arxiv_id: string;
  page_number: number | null;
}

export interface RagQueryResponse {
  query: string;
  answer: string;
  sources: RagSource[];
}

export interface RagIngestResponse {
  message: string;
  saved_paper_id: number;
  arxiv_id: string;
  chunks_processed: number;
}
