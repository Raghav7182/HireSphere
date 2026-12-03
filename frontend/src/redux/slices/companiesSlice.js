import { createSlice } from '@reduxjs/toolkit';

const companiesSlice = createSlice({
  name: 'companies',
  initialState: { current: null, items: [] },
  reducers: {
    setCurrentCompany(state, action) {
      state.current = action.payload;
    },
    setCompanies(state, action) {
      state.items = action.payload;
    }
  }
});

export const { setCurrentCompany, setCompanies } = companiesSlice.actions;
export default companiesSlice.reducer;
