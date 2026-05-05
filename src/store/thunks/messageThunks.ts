import { createAsyncThunk } from "@reduxjs/toolkit";
import { supabase } from "@/lib/supabase";
import { setMessages, setLoading, setError } from "../slices/messagesSlice";
import type { Message } from "../slices/messagesSlice";

const MESSAGE_SELECT = '*, author:users!author_id(id, username, avatar)';

export const fetchChannelMessages = createAsyncThunk(
  "messages/fetchChannelMessages",
  async (channelId: string, { dispatch, rejectWithValue }) => {
    try {
      dispatch(setLoading(true));
      const { data, error } = await supabase
        .from('messages')
        .select(MESSAGE_SELECT)
        .eq('channel_id', channelId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      dispatch(setMessages((data || []) as Message[]));
      return data;
    } catch (err: any) {
      dispatch(setError(err.message || "Failed to load messages"));
      dispatch(setLoading(false));
      return rejectWithValue(err.message);
    }
  }
);

export const fetchConversationMessages = createAsyncThunk(
  "messages/fetchConversationMessages",
  async (conversationId: string, { dispatch, rejectWithValue }) => {
    try {
      dispatch(setLoading(true));
      const { data, error } = await supabase
        .from('messages')
        .select(MESSAGE_SELECT)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      dispatch(setMessages((data || []) as Message[]));
      return data;
    } catch (err: any) {
      dispatch(setError(err.message || "Failed to load messages"));
      dispatch(setLoading(false));
      return rejectWithValue(err.message);
    }
  }
);

// Get or create a 1-to-1 DM conversation between the current user and another user
export const getOrCreateConversation = createAsyncThunk<
  { conversationId: string },
  string, // otherUserId
  { rejectValue: string }
>(
  "messages/getOrCreateConversation",
  async (otherUserId, { rejectWithValue }) => {
    const { data, error } = await supabase.rpc('create_or_get_direct_conversation', {
      p_other_user_id: otherUserId,
    });

    if (error) return rejectWithValue(error.message);
    return { conversationId: data as string };
  }
);
