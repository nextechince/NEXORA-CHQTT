import { apiClient } from './client';

export const authApi = {
  sendOTP: async (phoneNumber: string) => {
    const response = await apiClient.post('/auth/register', { phoneNumber });
    return response.data;
  },

  verifyOTP: async (phoneNumber: string, otp: string) => {
    const response = await apiClient.post('/auth/verify-otp', { phoneNumber, otp });
    return response.data.data;
  },

  login: async (phoneNumber: string, otp: string) => {
    const response = await apiClient.post('/auth/login', { phoneNumber, otp });
    return response.data.data;
  },

  register: async (data: { phoneNumber: string; username: string; firstName?: string; lastName?: string }) => {
    const response = await apiClient.post('/auth/register', data);
    return response.data;
  },

  logout: async (refreshToken: string) => {
    const response = await apiClient.post('/auth/logout', { refreshToken });
    return response.data;
  },

  refreshToken: async (refreshToken: string) => {
    const response = await apiClient.post('/auth/refresh-token', { refreshToken });
    return response.data.data;
  },

  getProfile: async () => {
    const response = await apiClient.get('/users/profile');
    return response.data.data;
  },

  updateProfile: async (data: any) => {
    const response = await apiClient.put('/users/profile', data);
    return response.data.data;
  },

  forgotAccount: async (phoneNumber: string) => {
    const response = await apiClient.post('/auth/forgot-account', { phoneNumber });
    return response.data;
  },

  recoverAccount: async (phoneNumber: string, otp: string, newUsername?: string) => {
    const response = await apiClient.post('/auth/recover-account', { phoneNumber, otp, newUsername });
    return response.data;
  },
};