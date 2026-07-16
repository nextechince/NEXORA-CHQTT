import { apiClient } from './client';

export const chatApi = {
  getChats: async (params?: { limit?: number; offset?: number }) => {
    const response = await apiClient.get('/chats', { params });
    return response.data;
  },

  getChat: async (chatId: string) => {
    const response = await apiClient.get(`/chats/${chatId}`);
    return response.data.data;
  },

  createPrivateChat: async (userId: string) => {
    const response = await apiClient.post('/chats/private', { userId });
    return response.data.data;
  },

  createGroupChat: async (data: { name: string; description?: string; memberIds: string[]; isPublic?: boolean }) => {
    const response = await apiClient.post('/chats/group', data);
    return response.data.data;
  },

  updateChat: async (chatId: string, data: { name?: string; avatar?: string }) => {
    const response = await apiClient.put(`/chats/${chatId}`, data);
    return response.data.data;
  },

  deleteChat: async (chatId: string) => {
    const response = await apiClient.delete(`/chats/${chatId}`);
    return response.data;
  },

  archiveChat: async (chatId: string) => {
    const response = await apiClient.post(`/chats/${chatId}/archive`);
    return response.data;
  },

  unarchiveChat: async (chatId: string) => {
    const response = await apiClient.post(`/chats/${chatId}/unarchive`);
    return response.data;
  },

  pinChat: async (chatId: string) => {
    const response = await apiClient.post(`/chats/${chatId}/pin`);
    return response.data;
  },

  unpinChat: async (chatId: string) => {
    const response = await apiClient.post(`/chats/${chatId}/unpin`);
    return response.data;
  },

  muteChat: async (chatId: string) => {
    const response = await apiClient.post(`/chats/${chatId}/mute`);
    return response.data;
  },

  unmuteChat: async (chatId: string) => {
    const response = await apiClient.post(`/chats/${chatId}/unmute`);
    return response.data;
  },

  getChatParticipants: async (chatId: string) => {
    const response = await apiClient.get(`/chats/${chatId}/participants`);
    return response.data.data;
  },

  addParticipant: async (chatId: string, userId: string) => {
    const response = await apiClient.post(`/chats/${chatId}/participants`, { userId });
    return response.data;
  },

  removeParticipant: async (chatId: string, userId: string) => {
    const response = await apiClient.delete(`/chats/${chatId}/participants/${userId}`);
    return response.data;
  },

  leaveChat: async (chatId: string) => {
    const response = await apiClient.post(`/chats/${chatId}/leave`);
    return response.data;
  },

  searchChats: async (query: string) => {
    const response = await apiClient.get('/chats/search', { params: { query } });
    return response.data.data;
  },
};