import { apiClient } from './client';

export const groupApi = {
  getGroups: async (params?: { limit?: number; offset?: number }) => {
    const response = await apiClient.get('/groups', { params });
    return response.data;
  },

  getGroup: async (groupId: string) => {
    const response = await apiClient.get(`/groups/${groupId}`);
    return response.data.data;
  },

  createGroup: async (data: { name: string; description?: string; memberIds: string[]; isPublic?: boolean }) => {
    const response = await apiClient.post('/groups', data);
    return response.data.data;
  },

  updateGroup: async (groupId: string, data: { name?: string; description?: string; isPublic?: boolean }) => {
    const response = await apiClient.put(`/groups/${groupId}`, data);
    return response.data.data;
  },

  deleteGroup: async (groupId: string) => {
    const response = await apiClient.delete(`/groups/${groupId}`);
    return response.data;
  },

  getGroupMembers: async (groupId: string) => {
    const response = await apiClient.get(`/groups/${groupId}/members`);
    return response.data.data;
  },

  addGroupMembers: async (groupId: string, userIds: string[]) => {
    const response = await apiClient.post(`/groups/${groupId}/members`, { userIds });
    return response.data;
  },

  removeGroupMember: async (groupId: string, userId: string) => {
    const response = await apiClient.delete(`/groups/${groupId}/members/${userId}`);
    return response.data;
  },

  updateMemberRole: async (groupId: string, userId: string, role: string) => {
    const response = await apiClient.put(`/groups/${groupId}/members/${userId}/role`, { role });
    return response.data;
  },

  getGroupInvites: async (groupId: string) => {
    const response = await apiClient.get(`/groups/${groupId}/invites`);
    return response.data.data;
  },

  sendGroupInvite: async (groupId: string, userId: string) => {
    const response = await apiClient.post(`/groups/${groupId}/invite`, { userId });
    return response.data;
  },

  acceptGroupInvite: async (inviteId: string) => {
    const response = await apiClient.post(`/groups/invite/${inviteId}/accept`);
    return response.data;
  },

  declineGroupInvite: async (inviteId: string) => {
    const response = await apiClient.post(`/groups/invite/${inviteId}/decline`);
    return response.data;
  },

  getJoinRequests: async (groupId: string) => {
    const response = await apiClient.get(`/groups/${groupId}/requests`);
    return response.data.data;
  },

  createJoinRequest: async (groupId: string, message?: string) => {
    const response = await apiClient.post(`/groups/${groupId}/request`, { message });
    return response.data;
  },

  approveJoinRequest: async (groupId: string, requestId: string) => {
    const response = await apiClient.post(`/groups/${groupId}/request/${requestId}/approve`);
    return response.data;
  },

  rejectJoinRequest: async (groupId: string, requestId: string) => {
    const response = await apiClient.post(`/groups/${groupId}/request/${requestId}/reject`);
    return response.data;
  },

  getGroupLink: async (groupId: string) => {
    const response = await apiClient.get(`/groups/${groupId}/link`);
    return response.data.data;
  },

  regenerateGroupLink: async (groupId: string) => {
    const response = await apiClient.post(`/groups/${groupId}/link/regenerate`);
    return response.data.data;
  },

  createPoll: async (groupId: string, data: { question: string; options: string[]; isMultiple?: boolean; endsAt?: string }) => {
    const response = await apiClient.post(`/groups/${groupId}/polls`, data);
    return response.data.data;
  },

  votePoll: async (groupId: string, pollId: string, optionIndex: number) => {
    const response = await apiClient.post(`/groups/${groupId}/polls/${pollId}/vote`, { optionIndex });
    return response.data;
  },

  getPolls: async (groupId: string) => {
    const response = await apiClient.get(`/groups/${groupId}/polls`);
    return response.data.data;
  },

  createEvent: async (groupId: string, data: { title: string; description?: string; location?: string; startTime: string; endTime: string; isAllDay?: boolean }) => {
    const response = await apiClient.post(`/groups/${groupId}/events`, data);
    return response.data.data;
  },

  updateEvent: async (groupId: string, eventId: string, data: any) => {
    const response = await apiClient.put(`/groups/${groupId}/events/${eventId}`, data);
    return response.data.data;
  },

  deleteEvent: async (groupId: string, eventId: string) => {
    const response = await apiClient.delete(`/groups/${groupId}/events/${eventId}`);
    return response.data;
  },

  getEvents: async (groupId: string) => {
    const response = await apiClient.get(`/groups/${groupId}/events`);
    return response.data.data;
  },

  attendEvent: async (groupId: string, eventId: string, status: string) => {
    const response = await apiClient.post(`/groups/${groupId}/events/${eventId}/attend`, { status });
    return response.data;
  },
};