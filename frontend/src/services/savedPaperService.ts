import { apiClient } from './apiClient';
import type {
  SavePaperRequest,
  SavePaperResponse,
  SavedPapersListResponse,
  UnsavePaperResponse,
} from '../types/api';

export const savedPaperService = {
  async listSavedPapers(): Promise<SavedPapersListResponse> {
    const response = await apiClient.get<SavedPapersListResponse>('/saved-papers/list_saved_papers');
    return response.data;
  },

  async savePaper(canonicalArxivId: string): Promise<SavePaperResponse> {
    const payload: SavePaperRequest = { canonical_arxiv_id: canonicalArxivId };
    const response = await apiClient.post<SavePaperResponse>('/saved-papers/', payload);
    return response.data;
  },

  async removeSavedPaper(savedPaperId: number): Promise<UnsavePaperResponse> {
    const response = await apiClient.delete<UnsavePaperResponse>(`/saved-papers/${savedPaperId}`);
    return response.data;
  },
};
