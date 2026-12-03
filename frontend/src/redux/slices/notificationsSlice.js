import { createSlice } from '@reduxjs/toolkit';

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: { items: [] },
  reducers: {
    setNotifications(state, action) {
      state.items = action.payload;
    },
    updateNotification(state, action) {
      const notification = action.payload;
      state.items = state.items.map((item) =>
        item._id === notification._id ? notification : item
      );
    },
    markAllNotificationsRead(state) {
      state.items = state.items.map((item) => ({ ...item, read: true }));
    }
  }
});

export const { setNotifications, updateNotification, markAllNotificationsRead } =
  notificationsSlice.actions;
export default notificationsSlice.reducer;
