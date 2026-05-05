import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UIState {
  selectedServerId: number;
  selectedChannelId: number;
  isMemberListVisible: boolean;
}

const initialState: UIState = {
  selectedServerId: 1,
  selectedChannelId: 1,
  isMemberListVisible: true,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setSelectedServer: (state, action: PayloadAction<number>) => {
      state.selectedServerId = action.payload;
    },
    setSelectedChannel: (state, action: PayloadAction<number>) => {
      state.selectedChannelId = action.payload;
    },
    toggleMemberList: (state) => {
      state.isMemberListVisible = !state.isMemberListVisible;
    },
    setMemberListVisible: (state, action: PayloadAction<boolean>) => {
      state.isMemberListVisible = action.payload;
    },
  },
});

export const { setSelectedServer, setSelectedChannel, toggleMemberList, setMemberListVisible } = uiSlice.actions;
export default uiSlice.reducer;
