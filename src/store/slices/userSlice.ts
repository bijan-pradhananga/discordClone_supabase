import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { supabase } from "@/lib/supabase";
import { setAuth } from "./authSlice";

export interface User {
  id: string;
  username: string;
  email?: string;
  avatar?: string;
}

interface UserState {
  searchResults: User[];
  selectedUser: User | null;
  loading: boolean;
  updating: boolean;
  error: string | null;
}

const initialState: UserState = {
  searchResults: [],
  selectedUser: null,
  loading: false,
  updating: false,
  error: null,
};

// Search all users by username (excludes current user)
export const searchUsers = createAsyncThunk(
  "users/searchUsers",
  async (query: string, { rejectWithValue }) => {
    const { data: { user: authUser } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('users')
      .select('id, username, avatar')
      .ilike('username', `%${query}%`)
      .neq('id', authUser?.id ?? '')
      .limit(20);

    if (error) return rejectWithValue(error.message);
    return (data || []) as User[];
  }
);

export const updateProfile = createAsyncThunk(
  "users/updateProfile",
  async (formData: FormData, { dispatch, rejectWithValue }) => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) return rejectWithValue('Not authenticated');

    const updates: { username?: string; avatar?: string } = {};

    const username = formData.get('username') as string | null;
    if (username) updates.username = username.trim();

    const avatarFile = formData.get('avatar') as File | null;
    console.log(avatarFile);
    
    if (avatarFile) {
      const ext = avatarFile.name.split('.').pop();
      const filePath = `${authUser.id}/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, avatarFile, { upsert: true });

      if (uploadError) return rejectWithValue(uploadError.message);

      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
      updates.avatar = urlData.publicUrl;
    }

    if (formData.get('removeAvatar') === 'true') {
      updates.avatar = '';
    }

    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', authUser.id)
      .select('id, username, email, avatar')
      .single();

    if (error) return rejectWithValue(error.message);

    dispatch(setAuth({ user: data }));
    return data as User;
  }
);

export const getUserById = createAsyncThunk(
  "users/getUserById",
  async (id: string, { rejectWithValue }) => {
    const { data, error } = await supabase
      .from('users')
      .select('id, username, email, avatar')
      .eq('id', id)
      .single();

    if (error) return rejectWithValue(error.message);
    return data as User;
  }
);

const userSlice = createSlice({
  name: "users",
  initialState,
  reducers: {
    clearSearchResults: (state) => {
      state.searchResults = [];
      state.error = null;
    },
    clearSelectedUser: (state) => {
      state.selectedUser = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(searchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(searchUsers.fulfilled, (state, action: PayloadAction<User[]>) => {
        state.loading = false;
        state.searchResults = action.payload;
      })
      .addCase(searchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      .addCase(updateProfile.pending, (state) => {
        state.updating = true;
        state.error = null;
      })
      .addCase(updateProfile.fulfilled, (state) => {
        state.updating = false;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.updating = false;
        state.error = action.payload as string;
      })

      .addCase(getUserById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getUserById.fulfilled, (state, action: PayloadAction<User>) => {
        state.loading = false;
        state.selectedUser = action.payload;
      })
      .addCase(getUserById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearSearchResults, clearSelectedUser } = userSlice.actions;
export default userSlice.reducer;
