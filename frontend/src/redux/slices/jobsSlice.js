import { createSlice } from '@reduxjs/toolkit';

const jobsSlice = createSlice({
  name: 'jobs',
  initialState: {
    items: [],
    savedIds: [],
    savedItems: [],
    pagination: { page: 1, limit: 8, total: 0, pages: 1 },
    stats: null
  },
  reducers: {
    setJobs(state, action) {
      state.items = action.payload;
    },
    setSavedJobs(state, action) {
      state.savedItems = action.payload.filter((item) => typeof item === 'object');
      state.savedIds = action.payload.map((item) => (typeof item === 'string' ? item : item._id));
    },
    setJobSaved(state, action) {
      const { jobId, saved, job } = action.payload;
      state.savedIds = saved
        ? [...new Set([...state.savedIds, jobId])]
        : state.savedIds.filter((id) => id !== jobId);
      state.savedItems = saved
        ? [...state.savedItems.filter((item) => item._id !== jobId), ...(job ? [job] : [])]
        : state.savedItems.filter((item) => item._id !== jobId);
    },
    setJobPagination(state, action) {
      state.pagination = action.payload;
    },
    setJobStats(state, action) {
      state.stats = action.payload;
    }
  }
});

export const { setJobs, setSavedJobs, setJobSaved, setJobPagination, setJobStats } =
  jobsSlice.actions;
export default jobsSlice.reducer;
