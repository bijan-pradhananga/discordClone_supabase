import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import serversReducer from './slices/serversSlice';
import channelsReducer from './slices/channelsSlice';
import messagesReducer from './slices/messagesSlice';
import membersReducer from './slices/membersSlice';
import uiReducer from './slices/uiSlice';
import usersReducer from './slices/userSlice';
import friendsReducer from './slices/friendsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    servers: serversReducer,
    channels: channelsReducer,
    messages: messagesReducer,
    members: membersReducer,
    users: usersReducer,
    ui: uiReducer,
    friends: friendsReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware(),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
