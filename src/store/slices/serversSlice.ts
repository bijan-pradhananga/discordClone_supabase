import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { supabase } from "@/lib/supabase";

export interface Channel {
  id: string;
  name: string;
  type: string;
  server_id: string;
}

export interface ServerMember {
  id: string;
  username: string;
  avatar: string;
}

export interface Server {
  id: string;
  name: string;
  owner_id: string;
  icon: string;
  members: ServerMember[];
  channels: Channel[];
}

interface ServerState {
  servers: Server[];
  loading: boolean;
  error: string | null;
  currentServer?: Server | null;
}

const initialState: ServerState = {
  servers: [],
  loading: false,
  error: null,
  currentServer: null,
};

// Transform raw Supabase row into the Server shape the UI expects
const transformServer = (data: any): Server => ({
  id: data.id,
  name: data.name,
  owner_id: data.owner_id,
  icon: data.icon || '',
  channels: (data.channels || []).map((c: any) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    server_id: c.server_id,
  })),
  members: (data.server_members || [])
    .map((sm: any) => sm.users)
    .filter(Boolean),
});

const SERVER_SELECT = '*, channels(*), server_members(user_id, users(id, username, avatar))';

// ─── Thunks ──────────────────────────────────────────────────────────────────

export const fetchServers = createAsyncThunk(
  "servers/fetchServers",
  async (_, { rejectWithValue }) => {
    const { data, error } = await supabase
      .from('servers')
      .select(SERVER_SELECT)
      .order('created_at', { ascending: true });

    if (error) return rejectWithValue(error.message);
    return (data || []).map(transformServer) as Server[];
  }
);

export const createServer = createAsyncThunk<
  Server,
  { name: string; iconFile?: File },
  { rejectValue: string }
>(
  "servers/createServer",
  async ({ name, iconFile }, { rejectWithValue }) => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) return rejectWithValue('Not authenticated');

    const { data: server, error: serverError } = await supabase
      .from('servers')
      .insert({ name, owner_id: authUser.id })
      .select()
      .single();

    if (serverError) return rejectWithValue(serverError.message);

    // Create default "general" text channel
    await supabase
      .from('channels')
      .insert({ name: 'general', type: 'text', server_id: server.id });

    // Upload icon if provided
    if (iconFile) {
      const ext = iconFile.name.split('.').pop();
      const filePath = `${server.id}/icon.${ext}`;
      console.log(iconFile);
      
      const { error: uploadError } = await supabase.storage
        .from('server-icons')
        .upload(filePath, iconFile);
      
      
      if (!uploadError) {
        const { data: urlData } = supabase.storage.from('server-icons').getPublicUrl(filePath);
        await supabase.from('servers').update({ icon: urlData.publicUrl }).eq('id', server.id);
      }
    }

    const { data, error } = await supabase
      .from('servers')
      .select(SERVER_SELECT)
      .eq('id', server.id)
      .single();

    if (error) return rejectWithValue(error.message);
    return transformServer(data);
  }
);

export const getServerById = createAsyncThunk<
  Server,
  string,
  { rejectValue: string }
>("servers/getServerById", async (serverId, { rejectWithValue }) => {
  const { data, error } = await supabase
    .from('servers')
    .select(SERVER_SELECT)
    .eq('id', serverId)
    .single();

  if (error) return rejectWithValue(error.message);
  return transformServer(data);
});

export const editServer = createAsyncThunk<
  Server,
  { serverId: string; name?: string; iconFile?: File },
  { rejectValue: string }
>(
  "servers/editServer",
  async ({ serverId, name, iconFile }, { rejectWithValue }) => {
    const updates: { name?: string; icon?: string } = {};
    if (name) updates.name = name;

    if (iconFile) {
      const ext = iconFile.name.split('.').pop();
      const filePath = `${serverId}/icon.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('server-icons')
        .upload(filePath, iconFile, { upsert: true });

      if (uploadError) return rejectWithValue(uploadError.message);

      const { data: urlData } = supabase.storage.from('server-icons').getPublicUrl(filePath);
      updates.icon = urlData.publicUrl;
    }

    const { error: updateError } = await supabase
      .from('servers')
      .update(updates)
      .eq('id', serverId);

    if (updateError) return rejectWithValue(updateError.message);

    const { data, error } = await supabase
      .from('servers')
      .select(SERVER_SELECT)
      .eq('id', serverId)
      .single();

    if (error) return rejectWithValue(error.message);
    return transformServer(data);
  }
);

export const inviteUserToServer = createAsyncThunk(
  "servers/inviteUserToServer",
  async (
    { serverId, userId }: { serverId: string; userId: string },
    { rejectWithValue }
  ) => {
    const { error } = await supabase
      .from('server_members')
      .insert({ server_id: serverId, user_id: userId });

    if (error) return rejectWithValue(error.message);

    // Re-fetch the updated server
    const { data, error: fetchError } = await supabase
      .from('servers')
      .select(SERVER_SELECT)
      .eq('id', serverId)
      .single();

    if (fetchError) return rejectWithValue(fetchError.message);
    return transformServer(data) as Server;
  }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const serverSlice = createSlice({
  name: "servers",
  initialState,
  reducers: {
    resetServers: (state) => {
      state.servers = [];
      state.loading = false;
      state.error = null;
    },
    resetCurrentServer: (state) => {
      state.currentServer = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchServers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchServers.fulfilled, (state, action: PayloadAction<Server[]>) => {
        state.loading = false;
        state.servers = action.payload;
      })
      .addCase(fetchServers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      .addCase(createServer.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createServer.fulfilled, (state, action: PayloadAction<Server>) => {
        state.loading = false;
        state.servers.push(action.payload);
      })
      .addCase(createServer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      .addCase(getServerById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getServerById.fulfilled, (state, action: PayloadAction<Server>) => {
        state.loading = false;
        state.currentServer = action.payload;
        const index = state.servers.findIndex((s) => s.id === action.payload.id);
        if (index !== -1) {
          state.servers[index] = action.payload;
        } else {
          state.servers.push(action.payload);
        }
      })
      .addCase(getServerById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      .addCase(editServer.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editServer.fulfilled, (state, action: PayloadAction<Server>) => {
        state.loading = false;
        const index = state.servers.findIndex((s) => s.id === action.payload.id);
        if (index !== -1) state.servers[index] = action.payload;
      })
      .addCase(editServer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      .addCase(inviteUserToServer.pending, (state) => {
        state.loading = true;
      })
      .addCase(inviteUserToServer.fulfilled, (state, action: PayloadAction<Server>) => {
        state.loading = false;
        const index = state.servers.findIndex((s) => s.id === action.payload.id);
        if (index !== -1) state.servers[index] = action.payload;
      })
      .addCase(inviteUserToServer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { resetServers, resetCurrentServer } = serverSlice.actions;
export default serverSlice.reducer;
