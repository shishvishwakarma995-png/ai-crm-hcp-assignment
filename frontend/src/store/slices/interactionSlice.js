import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

// =============================================
// ASYNC THUNKS
// =============================================

export const fetchInteractions = createAsyncThunk(
  'interactions/fetchAll',
  async ({ hcp_id, rep_id, status, limit = 20, offset = 0 } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      if (hcp_id) params.append('hcp_id', hcp_id);
      if (rep_id) params.append('rep_id', rep_id);
      if (status) params.append('status', status);
      params.append('limit', limit);
      params.append('offset', offset);

      const response = await axios.get(`${API_BASE}/api/interactions?${params}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchInteractionById = createAsyncThunk(
  'interactions/fetchById',
  async (interactionId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_BASE}/api/interactions/${interactionId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const createInteraction = createAsyncThunk(
  'interactions/create',
  async (interactionData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE}/api/interactions`, interactionData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const updateInteraction = createAsyncThunk(
  'interactions/update',
  async ({ interactionId, fieldToUpdate, newValue, reason }, { rejectWithValue }) => {
    try {
      const response = await axios.patch(
        `${API_BASE}/api/interactions/${interactionId}`,
        {
          field_to_update: fieldToUpdate,
          new_value: String(newValue),
          reason_for_edit: reason || ''
        }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const archiveInteraction = createAsyncThunk(
  'interactions/archive',
  async (interactionId, { rejectWithValue }) => {
    try {
      await axios.delete(`${API_BASE}/api/interactions/${interactionId}`);
      return interactionId;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// =============================================
// SLICE
// =============================================

const initialState = {
  items: [],
  selectedInteraction: null,
  loading: false,
  creating: false,
  updating: false,
  error: null,
  lastCreated: null,
  filters: {
    hcp_id: null,
    rep_id: null,
    status: null,
  },
  pagination: {
    total: 0,
    limit: 20,
    offset: 0,
  }
};

const interactionSlice = createSlice({
  name: 'interactions',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearLastCreated: (state) => {
      state.lastCreated = null;
    },
    setSelectedInteraction: (state, action) => {
      state.selectedInteraction = action.payload;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters: (state) => {
      state.filters = initialState.filters;
    }
  },
  extraReducers: (builder) => {
    // Fetch All
    builder
      .addCase(fetchInteractions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInteractions.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchInteractions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Fetch by ID
    builder
      .addCase(fetchInteractionById.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchInteractionById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedInteraction = action.payload;
      })
      .addCase(fetchInteractionById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Create
    builder
      .addCase(createInteraction.pending, (state) => {
        state.creating = true;
        state.error = null;
      })
      .addCase(createInteraction.fulfilled, (state, action) => {
        state.creating = false;
        state.lastCreated = action.payload;
      })
      .addCase(createInteraction.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload;
      });

    // Update
    builder
      .addCase(updateInteraction.pending, (state) => {
        state.updating = true;
        state.error = null;
      })
      .addCase(updateInteraction.fulfilled, (state, action) => {
        state.updating = false;
        // Update item in list if present
        const idx = state.items.findIndex(
          i => i.id === action.payload.interaction_id
        );
        if (idx !== -1) {
          state.items[idx] = {
            ...state.items[idx],
            [action.payload.field_updated]: action.payload.new_value
          };
        }
      })
      .addCase(updateInteraction.rejected, (state, action) => {
        state.updating = false;
        state.error = action.payload;
      });

    // Archive
    builder
      .addCase(archiveInteraction.fulfilled, (state, action) => {
        state.items = state.items.filter(i => i.id !== action.payload);
        if (state.selectedInteraction?.id === action.payload) {
          state.selectedInteraction = null;
        }
      });
  }
});

export const {
  clearError, clearLastCreated, setSelectedInteraction,
  setFilters, resetFilters
} = interactionSlice.actions;

// Selectors
export const selectInteractions = (state) => state.interactions.items;
export const selectSelectedInteraction = (state) => state.interactions.selectedInteraction;
export const selectInteractionsLoading = (state) => state.interactions.loading;
export const selectInteractionsCreating = (state) => state.interactions.creating;
export const selectInteractionsError = (state) => state.interactions.error;
export const selectLastCreated = (state) => state.interactions.lastCreated;

export default interactionSlice.reducer;