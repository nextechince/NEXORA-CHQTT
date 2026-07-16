import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface Chat {
  id: string;
  type: string;
  name?: string;
  avatar?: string;
  lastMessage?: any;
  lastMessageAt?: string;
  unreadCount?: number;
  participants?: any[];
  isArchived?: boolean;
  isPinned?: boolean;
}

interface ChatState {
  chats: Chat[];
  selectedChat: Chat | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: ChatState = {
  chats: [],
  selectedChat: null,
  isLoading: false,
  error: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setChats: (state, action: PayloadAction<Chat[]>) => {
      state.chats = action.payload;
      state.isLoading = false;
    },
    addChat: (state, action: PayloadAction<Chat>) => {
      state.chats.unshift(action.payload);
    },
    updateChat: (state, action: PayloadAction<Chat>) => {
      const index = state.chats.findIndex(c => c.id === action.payload.id);
      if (index !== -1) {
        state.chats[index] = action.payload;
      }
    },
    removeChat: (state, action: PayloadAction<string>) => {
      state.chats = state.chats.filter(c => c.id !== action.payload);
    },
    selectChat: (state, action: PayloadAction<Chat | null>) => {
      state.selectedChat = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    updateUnreadCount: (state, action: PayloadAction<{ chatId: string; count: number }>) => {
      const chat = state.chats.find(c => c.id === action.payload.chatId);
      if (chat) {
        chat.unreadCount = action.payload.count;
      }
    },
  },
});

export const {
  setChats,
  addChat,
  updateChat,
  removeChat,
  selectChat,
  setLoading,
  setError,
  updateUnreadCount,
} = chatSlice.actions;

export default chatSlice.reducer;