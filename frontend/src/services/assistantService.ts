import { apiClient } from './apiClient';
import type { AssistantRequest, AssistantResponse } from '../types/api';

export const assistantService = {
  async askAssistant(query: string): Promise<AssistantResponse> {
    const payload: AssistantRequest = { query };
    const response = await apiClient.post<AssistantResponse>('/assistant/ask', payload);
    return response.data;
  },
};
