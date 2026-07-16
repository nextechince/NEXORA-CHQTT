import { apiClient } from './client';

export const messageApi = {
  getMessages: async (chatId: string, params?: { limit?: number; offset?: number; before?: string }) => {
    const response = await apiClient.get(`/messages/chat/${chatId}`, { params });
    return response.data;
  },

  sendMessage: async (chatId: string, data: { content: string; type?: string; replyToId?: string; metadata?: any }) => {
    const response = await apiClient.post(`/messages/chat/${chatId}`, data);
    return response.data.data;
  },

  sendMediaMessage: async (chatId: string, formData: FormData) => {
    const response = await apiClient.post(`/messages/chat/${chatId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  },

  editMessage: async (messageId: string, content: string) => {
    const response = await apiClient.put(`/messages/${messageId}`, { content });
    return response.data.data;
  },

  deleteMessage: async (messageId: string, forEveryone: boolean = false) => {
    const response = await apiClient.delete(`/messages/${messageId}`, { data: { forEveryone } });
    return response.data;
  },

  forwardMessage: async (messageId: string, chatId: string) => {
    const response = await apiClient.post(`/messages/${messageId}/forward`, { chatId });
    return response.data.data;
  },

  scheduleMessage: async (chatId: string, data: { content: string; scheduledFor: string; type?: string }) => {
    const response = await apiClient.post(`/messages/${chatId}/schedule`, data);
    return response.data.data;
  },

  reactToMessage: async (messageId: string, emoji: string) => {
    const response = await apiClient.post(`/messages/${messageId}/react`, { emoji });
    return response.data;
  },

  getMessageReactions: async (messageId: string) => {
    const response = await apiClient.get(`/messages/${messageId}/reactions`);
    return response.data.data;
  },

  pinMessage: async (messageId: string) => {
    const response = await apiClient.post(`/messages/${messageId}/pin`);
    return response.data;
  },

  unpinMessage: async (messageId: string) => {
    const response = await apiClient.post(`/messages/${messageId}/unpin`);
    return response.data;
  },

  starMessage: async (messageId: string) => {
    const response = await apiClient.post(`/messages/${messageId}/star`);
    return response.data;
  },

  unstarMessage: async (messageId: string) => {
    const response = await apiClient.post(`/messages/${messageId}/unstar`);
    return response.data;
  },

  getStarredMessages: async () => {
    const response = await apiClient.get('/messages/starred');
    return response.data.data;
  },

  searchMessages: async (chatId: string, query: string) => {
    const response = await apiClient.get('/messages/search', { params: { chatId, query } });
    return response.data.data;
  },

  getMediaMessages: async (chatId: string) => {
    const response = await apiClient.get(`/messages/${chatId}/media`);
    return response.data.data;
  },

  getVoiceMessages: async (chatId: string) => {
    const response = await apiClient.get(`/messages/${chatId}/voice`);
    return response.data.data;
  },
};