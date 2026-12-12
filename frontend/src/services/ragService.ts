import { apiClient } from './apiClient';
import type { RagIngestResponse, RagQueryRequest, RagQueryResponse } from '../types/api';

export const ragService = {
  async ingestSavedPaper(savedPaperId: number): Promise<RagIngestResponse> {
    const response = await apiClient.post<RagIngestResponse>(`/rag/ingest/${savedPaperId}`);
    return response.data;
  },

  async askSavedPapers(query: string): Promise<RagQueryResponse> {
    const payload: RagQueryRequest = { query };
    const response = await apiClient.post<RagQueryResponse>('/rag/ask', payload);
    return response.data;
  },
};
