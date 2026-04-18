import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export const fetchHCPs = createAsyncThunk(
  'hcps/fetchAll',
  async ({ search, specialty, territory, tier, limit = 20 } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (specialty) params.append('specialty', specialty);
      if (territory) params.append('territory', territory);
      if (tier) params.append('tier', tier);
      params.append('limit', limit);

      const response = await axios.get(`${API_BASE}/api/hcps?${params}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchHCPById = createAsyncThunk(
  'hcps/fetchById',
  async (hcpId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_BASE}/api/hcps/${hcpId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchHCPEngagement = createAsyncThunk(
  'hcps/fetchEngagement',
  async ({ hcpId, periodDays = 90 }, { rejectWithValue }) => {
    try {
      const response = await axios.get(
        `${API_BASE}/api/hcps/${hcpId}/engagement?period_days=${periodDays}`
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const createHCP = createAsyncThunk(
  'hcps/create',
  async (hcpData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE}/api/hcps`, hcpData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

const hcpSlice = createSlice({
  name: 'hcps',
  initialState: {
    items: [],
    selectedHCP: null,
    engagementData: null,
    loading: false,
    creating: false,
    error: null,
    searchQuery: '',
  },
  reducers: {
    clearError: (state) => { state.error = null; },
    setSelectedHCP: (state, action) => { state.selectedHCP = action.payload; },
    setSearchQuery: (state, action) => { state.searchQuery = action.payload; },
    clearSelectedHCP: (state) => { 
      state.selectedHCP = null; 
      state.engagementData = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHCPs.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchHCPs.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchHCPs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchHCPById.fulfilled, (state, action) => {
        state.selectedHCP = action.payload;
      })
      .addCase(fetchHCPEngagement.fulfilled, (state, action) => {
        state.engagementData = action.payload;
      })
      .addCase(createHCP.fulfilled, (state, action) => {
        state.creating = false;
      });
  }
});

export const { clearError, setSelectedHCP, setSearchQuery, clearSelectedHCP } = hcpSlice.actions;

export const selectHCPs = (state) => state.hcps.items;
export const selectSelectedHCP = (state) => state.hcps.selectedHCP;
export const selectHCPEngagement = (state) => state.hcps.engagementData;
export const selectHCPsLoading = (state) => state.hcps.loading;

export default hcpSlice.reducer;