import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { supabase } from "@/lib/supabase";

export interface Friend {
  id: string;
  username: string;
  avatar: string;
}

export interface FriendRequest {
  id: string;
  from: Friend;
  to: Friend;
  status: "pending" | "accepted" | "rejected";
}

interface FriendsState {
  friends: Friend[];
  requests: FriendRequest[];
  searchResults: Friend[];
  loading: boolean;
  error: string | null;
}

const initialState: FriendsState = {
  friends: [],
  requests: [],
  searchResults: [],
  loading: false,
  error: null,
};

// ─── Thunks ──────────────────────────────────────────────────────────────────

export const getFriends = createAsyncThunk(
  "friends/getFriends",
  async (_, { rejectWithValue }) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return rejectWithValue('Not authenticated');

    const { data: rows, error } = await supabase
      .from('friends')
      .select('user_id, friend_id')
      .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`);

    if (error) return rejectWithValue(error.message);

    const friendIds = (rows || []).map((r) =>
      r.user_id === user.id ? r.friend_id : r.user_id
    );

    if (friendIds.length === 0) return [] as Friend[];

    const { data: profiles, error: profileError } = await supabase
      .from('users')
      .select('id, username, avatar')
      .in('id', friendIds);

    if (profileError) return rejectWithValue(profileError.message);
    return (profiles || []) as Friend[];
  }
);

export const getFriendRequests = createAsyncThunk(
  "friends/getFriendRequests",
  async (_, { rejectWithValue }) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return rejectWithValue('Not authenticated');

    const { data, error } = await supabase
      .from('friend_requests')
      .select('id, status, from:users!from_user_id(id, username, avatar), to:users!to_user_id(id, username, avatar)')
      .eq('to_user_id', user.id)
      .eq('status', 'pending');

    if (error) return rejectWithValue(error.message);
    return (data || []) as FriendRequest[];
  }
);

export const sendFriendRequest = createAsyncThunk(
  "friends/sendFriendRequest",
  async (toUserId: string, { rejectWithValue }) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return rejectWithValue('Not authenticated');

    const { error } = await supabase
      .from('friend_requests')
      .insert({ from_user_id: user.id, to_user_id: toUserId });

    if (error) return rejectWithValue(error.message);
  }
);

export const acceptFriendRequest = createAsyncThunk(
  "friends/acceptFriendRequest",
  async (fromUserId: string, { rejectWithValue }) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return rejectWithValue('Not authenticated');

    // Update request status
    const { error: updateError } = await supabase
      .from('friend_requests')
      .update({ status: 'accepted' })
      .eq('from_user_id', fromUserId)
      .eq('to_user_id', user.id)
      .eq('status', 'pending');

    if (updateError) return rejectWithValue(updateError.message);

    // Insert into friends (ordered: smaller UUID first)
    const [userId, friendId] = [fromUserId, user.id].sort();
    const { error: friendError } = await supabase
      .from('friends')
      .insert({ user_id: userId, friend_id: friendId });

    if (friendError) return rejectWithValue(friendError.message);
  }
);

export const rejectFriendRequest = createAsyncThunk(
  "friends/rejectFriendRequest",
  async (fromUserId: string, { rejectWithValue }) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return rejectWithValue('Not authenticated');

    const { error } = await supabase
      .from('friend_requests')
      .update({ status: 'rejected' })
      .eq('from_user_id', fromUserId)
      .eq('to_user_id', user.id)
      .eq('status', 'pending');

    if (error) return rejectWithValue(error.message);
  }
);

// Search among current user's friends by username
export const searchFriends = createAsyncThunk(
  "friends/searchFriends",
  async (query: string, { rejectWithValue }) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return rejectWithValue('Not authenticated');

    const { data: rows, error } = await supabase
      .from('friends')
      .select('user_id, friend_id')
      .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`);

    if (error) return rejectWithValue(error.message);

    const friendIds = (rows || []).map((r) =>
      r.user_id === user.id ? r.friend_id : r.user_id
    );

    if (friendIds.length === 0) return [] as Friend[];

    const { data: profiles, error: profileError } = await supabase
      .from('users')
      .select('id, username, avatar')
      .in('id', friendIds)
      .ilike('username', `%${query}%`);

    if (profileError) return rejectWithValue(profileError.message);
    return (profiles || []) as Friend[];
  }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const friendsSlice = createSlice({
  name: "friends",
  initialState,
  reducers: {
    clearFriendSearch: (state) => {
      state.searchResults = [];
      state.error = null;
    },
    addIncomingFriendRequest: (state, action: PayloadAction<FriendRequest>) => {
      const alreadyExists = state.requests.some(
        (req) => req.from.id === action.payload.from.id && req.status === "pending"
      );
      if (!alreadyExists) {
        state.requests.unshift(action.payload);
      }
    },
  },
  extraReducers: (builder) => {
    const setLoadingTrue = (state: FriendsState) => {
      state.loading = true;
      state.error = null;
    };
    const setErrorMsg = (state: FriendsState, action: any) => {
      state.loading = false;
      state.error = action.payload as string;
    };

    builder
      .addCase(getFriends.pending, setLoadingTrue)
      .addCase(getFriends.fulfilled, (state, action: PayloadAction<Friend[]>) => {
        state.loading = false;
        state.friends = action.payload;
      })
      .addCase(getFriends.rejected, setErrorMsg)

      .addCase(getFriendRequests.pending, setLoadingTrue)
      .addCase(getFriendRequests.fulfilled, (state, action: PayloadAction<FriendRequest[]>) => {
        state.loading = false;
        state.requests = action.payload;
      })
      .addCase(getFriendRequests.rejected, setErrorMsg)

      .addCase(searchFriends.pending, setLoadingTrue)
      .addCase(searchFriends.fulfilled, (state, action: PayloadAction<Friend[]>) => {
        state.loading = false;
        state.searchResults = action.payload;
      })
      .addCase(searchFriends.rejected, setErrorMsg)

      .addCase(sendFriendRequest.pending, setLoadingTrue)
      .addCase(sendFriendRequest.fulfilled, (state) => { state.loading = false; })
      .addCase(sendFriendRequest.rejected, setErrorMsg)

      .addCase(acceptFriendRequest.pending, setLoadingTrue)
      .addCase(acceptFriendRequest.fulfilled, (state) => { state.loading = false; })
      .addCase(acceptFriendRequest.rejected, setErrorMsg)

      .addCase(rejectFriendRequest.pending, setLoadingTrue)
      .addCase(rejectFriendRequest.fulfilled, (state) => { state.loading = false; })
      .addCase(rejectFriendRequest.rejected, setErrorMsg);
  },
});

export const { clearFriendSearch, addIncomingFriendRequest } = friendsSlice.actions;
export default friendsSlice.reducer;
