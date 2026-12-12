import { apiClient } from './apiClient';
import type { DiscoverPapersResponse, Paper } from '../types/api';

export interface DiscoverPapersParams {
  q: string;
  pageSize?: number;
  maxResults?: number;
}

export const paperService = {
  async discoverPapers({
    q,
    pageSize = 20,
    maxResults = 20,
  }: DiscoverPapersParams): Promise<DiscoverPapersResponse> {
    const response = await apiClient.get<DiscoverPapersResponse>('/papers/discover', {
      params: {
        q,
        page_size: pageSize,
        max_results: maxResults,
      },
    });
    return response.data;
  },

  async getPaperByArxivId(canonicalArxivId: string): Promise<Paper> {
    const response = await apiClient.get<Paper>(`/papers/${canonicalArxivId}`);
    return response.data;
  },
};
