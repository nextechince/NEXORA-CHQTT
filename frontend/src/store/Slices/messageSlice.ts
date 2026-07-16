import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  type: string;
  status: 'sending' | 'sent' | 'delivered' | 'read';
  createdAt: string;
  media?: any[];
  reactions?: any[];
  replyTo?: any;
  isEdited?: boolean;
  isDeleted?: boolean;
}

interface MessageState {
  messages: { [chatId: string]: Message[] };
  isLoading: boolean;
  error: string | null;
  hasMore: { [chatId: string]: boolean };
}

const initialState: MessageState = {
  messages: {},
  isLoading: false,
  error: null,
  hasMore: {},
};

const messageSlice = createSlice({
  name: 'message',
  initialState,
  reducers: {
    setMessages: (state, action: PayloadAction<{ chatId: string; messages: Message[]; append?: boolean }>) => {
      const { chatId, messages, append } = action.payload;
      if (append) {
        state.messages[chatId] = [...(state.messages[chatId] || []), ...messages];
      } else {
        state.messages[chatId] = messages;
      }
      state.isLoading = false;
    },
    addMessage: (state, action: PayloadAction<Message>) => {
      const message = action.payload;
      if (!state.messages[message.chatId]) {
        state.messages[message.chatId] = [];
      }
      state.messages[message.chatId].push(message);
    },
    updateMessage: (state, action: PayloadAction<Message>) => {
      const message = action.payload;
      const chatMessages = state.messages[message.chatId];
      if (chatMessages) {
        const index = chatMessages.findIndex(m => m.id === message.id);
        if (index !== -1) {
          chatMessages[index] = message;
        }
      }
    },
    updateMessageStatus: (state, action: PayloadAction<{ messageId: string; status: Message['status'] }>) => {
      const { messageId, status } = action.payload;
      for (const chatId in state.messages) {
        const message = state.messages[chatId].find(m => m.id === messageId);
        if (message) {
          message.status = status;
          break;
        }
      }
    },
    deleteMessage: (state, action: PayloadAction<{ chatId: string; messageId: string }>) => {
      const { chatId, messageId } = action.payload;
      if (state.messages[chatId]) {
        state.messages[chatId] = state.messages[chatId].filter(m => m.id !== messageId);
      }
    },
    setHasMore: (state, action: PayloadAction<{ chatId: string; hasMore: boolean }>) => {
      state.hasMore[action.payload.chatId] = action.payload.hasMore;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    clearMessages: (state, action: PayloadAction<string>) => {
      delete state.messages[action.payload];
    },
  },
});

export const {
  setMessages,
  addMessage,
  updateMessage,
  updateMessageStatus,
  deleteMessage,
  setHasMore,
  setLoading,
  setError,
  clearMessages,
} = messageSlice.actions;

export default messageSlice.reducer;