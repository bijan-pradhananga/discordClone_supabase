import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface Message {
  id: string;
  author: {
    id: string;
    username: string;
    avatar?: string;
  };
  content: string;
  channel_id?: string | null;
  conversation_id?: string | null;
  created_at: string;
  updated_at: string;
}

interface MessagesState {
  messages: Message[];
  loading: boolean;
  error: string | null;
  currentChannelId: string | null;
  currentConversationId: string | null;
}

const initialState: MessagesState = {
  messages: [],
  loading: false,
  error: null,
  currentChannelId: null,
  currentConversationId: null,
};

const messagesSlice = createSlice({
  name: "messages",
  initialState,
  reducers: {
    setMessages: (state, action: PayloadAction<Message[]>) => {
      state.messages = action.payload;
      state.loading = false;
      state.error = null;
    },
    addMessage: (state, action: PayloadAction<Message>) => {
      const { channel_id, conversation_id } = action.payload;

      const belongsHere =
        (state.currentChannelId && channel_id === state.currentChannelId) ||
        (state.currentConversationId && conversation_id === state.currentConversationId);

      if (belongsHere) {
        // Avoid duplicates from optimistic updates
        const exists = state.messages.some((m) => m.id === action.payload.id);
        if (!exists) state.messages.push(action.payload);
      }
    },
    clearMessages: (state) => {
      state.messages = [];
    },
    setActiveChat: (
      state,
      action: PayloadAction<{ channelId?: string; conversationId?: string }>
    ) => {
      state.currentChannelId = action.payload.channelId || null;
      state.currentConversationId = action.payload.conversationId || null;
      state.messages = [];
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

export const {
  setMessages,
  addMessage,
  clearMessages,
  setActiveChat,
  setLoading,
  setError,
} = messagesSlice.actions;

export default messagesSlice.reducer;
