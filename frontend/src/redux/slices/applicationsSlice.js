import { createSlice } from '@reduxjs/toolkit';

const applicationsSlice = createSlice({
  name: 'applications',
  initialState: { items: [] },
  reducers: {
    setApplications(state, action) {
      state.items = action.payload;
    },
    updateApplication(state, action) {
      const updated = action.payload;
      state.items = state.items.map((application) =>
        application._id === updated._id ? { ...application, ...updated } : application
      );
    }
  }
});

export const { setApplications, updateApplication } = applicationsSlice.actions;
export default applicationsSlice.reducer;
