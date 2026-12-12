import { API_BASE_URL, apiClient } from './apiClient';
import type { UserProfile } from '../types/api';

export const authService = {
  getGoogleLoginUrl(): string {
    return `${API_BASE_URL}/auth/login`;
  },

  initiateGoogleLogin(): void {
    window.location.assign(this.getGoogleLoginUrl());
  },

  async getCurrentUser(): Promise<UserProfile> {
    const response = await apiClient.get<UserProfile>('/auth/me');
    return response.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },
};
