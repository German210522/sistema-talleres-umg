import apiClient from './apiClient';
import type { AuthUser } from './authService';

export async function getProfile() {
  const response = await apiClient.get<AuthUser>('/auth/me');
  return response.data;
}