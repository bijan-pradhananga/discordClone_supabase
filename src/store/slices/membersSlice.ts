import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface Member {
  id: string;
  username: string;
  avatar: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
}

interface MembersState {
  members: Member[];
}

const initialState: MembersState = {
  members: [],
};

const membersSlice = createSlice({
  name: 'members',
  initialState,
  reducers: {
    setMembers: (state, action: PayloadAction<Member[]>) => {
      state.members = action.payload;
    },
    addMember: (state, action: PayloadAction<Member>) => {
      state.members.push(action.payload);
    },
    removeMember: (state, action: PayloadAction<string>) => {
      state.members = state.members.filter((m) => m.id !== action.payload);
    },
    updateMemberStatus: (state, action: PayloadAction<{ id: string; status: Member['status'] }>) => {
      const member = state.members.find((m) => m.id === action.payload.id);
      if (member) member.status = action.payload.status;
    },
  },
});

export const { setMembers, addMember, removeMember, updateMemberStatus } = membersSlice.actions;
export default membersSlice.reducer;
