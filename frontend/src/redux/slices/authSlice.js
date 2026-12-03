import { createSlice } from '@reduxjs/toolkit';

const savedUser = localStorage.getItem('hiresphere_user');
const savedToken = localStorage.getItem('hiresphere_token');

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: savedUser ? JSON.parse(savedUser) : null,
    token: savedToken || null
  },
  reducers: {
    setAuth(state, action) {
      state.user = action.payload.user;
      state.token = action.payload.token;
    },
    updateUser(state, action) {
      state.user = action.payload;
    },
    clearAuth(state) {
      state.user = null;
      state.token = null;
    }
  }
});

export const { setAuth, updateUser, clearAuth } = authSlice.actions;
export default authSlice.reducer;
