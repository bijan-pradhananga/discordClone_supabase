import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { supabase } from "@/lib/supabase";

export interface Channel {
  id: string;
  name: string;
  type: string;
  server_id: string;
}

interface ChannelState {
  channels: Channel[];
  loading: boolean;
  error: string | null;
}

const initialState: ChannelState = {
  channels: [],
  loading: false,
  error: null,
};

export const fetchChannels = createAsyncThunk(
  "channels/fetchChannels",
  async (serverId: string, { rejectWithValue }) => {
    const { data, error } = await supabase
      .from('channels')
      .select('id, name, type, server_id')
      .eq('server_id', serverId)
      .order('created_at', { ascending: true });

    if (error) return rejectWithValue(error.message);
    return (data || []) as Channel[];
  }
);

export const createChannel = createAsyncThunk(
  "channels/createChannel",
  async (
    { name, type, serverId }: { name: string; type: string; serverId: string },
    { rejectWithValue }
  ) => {
    const { data, error } = await supabase
      .from('channels')
      .insert({ name, type, server_id: serverId })
      .select('id, name, type, server_id')
      .single();

    if (error) return rejectWithValue(error.message);
    return data as Channel;
  }
);

export const deleteChannel = createAsyncThunk(
  "channels/deleteChannel",
  async (channelId: string, { rejectWithValue }) => {
    const { error } = await supabase
      .from('channels')
      .delete()
      .eq('id', channelId);

    if (error) return rejectWithValue(error.message);
    return channelId;
  }
);

const channelSlice = createSlice({
  name: "channels",
  initialState,
  reducers: {
    clearChannels: (state) => {
      state.channels = [];
      state.error = null;
      state.loading = false;
    },
    addChannel: (state, action: PayloadAction<Channel>) => {
      const exists = state.channels.some((c) => c.id === action.payload.id);
      if (!exists) state.channels.push(action.payload);
    },
    removeChannel: (state, action: PayloadAction<string>) => {
      state.channels = state.channels.filter((c) => c.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchChannels.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchChannels.fulfilled, (state, action: PayloadAction<Channel[]>) => {
        state.loading = false;
        state.channels = action.payload;
      })
      .addCase(fetchChannels.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      .addCase(createChannel.fulfilled, (state, action: PayloadAction<Channel>) => {
        const exists = state.channels.some((c) => c.id === action.payload.id);
        if (!exists) state.channels.push(action.payload);
      })
      .addCase(createChannel.rejected, (state, action) => {
        state.error = action.payload as string;
      })

      .addCase(deleteChannel.fulfilled, (state, action: PayloadAction<string>) => {
        state.channels = state.channels.filter((c) => c.id !== action.payload);
      })
      .addCase(deleteChannel.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { clearChannels, addChannel, removeChannel } = channelSlice.actions;
export default channelSlice.reducer;
