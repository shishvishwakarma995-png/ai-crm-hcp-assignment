import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export const sendChatMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ message, hcp_id, rep_id, rep_name, history, sessionContext }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE}/api/chat`, {
        message,
        hcp_id,
        rep_id: rep_id || 'rep_001',
        rep_name: rep_name || 'Field Representative',
        conversation_history: history || [],
        session_context: sessionContext || {}
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    messages: [],
    loading: false,
    error: null,
    currentHcpId: null,
    currentInteractionId: null,
    toolResults: [],
    sessionContext: {},
    isTyping: false,
  },
  reducers: {
    addUserMessage: (state, action) => {
      state.messages.push({
        id: Date.now(),
        role: 'user',
        content: action.payload,
        timestamp: new Date().toISOString()
      });
    },
    clearConversation: (state) => {
      state.messages = [];
      state.toolResults = [];
      state.error = null;
      state.currentHcpId = null;
      state.currentInteractionId = null;
    },
    setCurrentHcpId: (state, action) => {
      state.currentHcpId = action.payload;
    },
    setTyping: (state, action) => {
      state.isTyping = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendChatMessage.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.isTyping = true;
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.loading = false;
        state.isTyping = false;
        
        // Add AI response
        state.messages.push({
          id: Date.now(),
          role: 'assistant',
          content: action.payload.response,
          timestamp: new Date().toISOString(),
          toolResults: action.payload.tool_results || [],
          success: action.payload.success
        });

        // Update context
        if (action.payload.current_hcp_id) {
          state.currentHcpId = action.payload.current_hcp_id;
        }
        if (action.payload.current_interaction_id) {
          state.currentInteractionId = action.payload.current_interaction_id;
        }
        if (action.payload.tool_results) {
          state.toolResults = [
            ...state.toolResults,
            ...action.payload.tool_results
          ].slice(-20); // Keep last 20
        }
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.loading = false;
        state.isTyping = false;
        state.error = action.payload;
        
        state.messages.push({
          id: Date.now(),
          role: 'assistant',
          content: "I encountered an error. Please try again.",
          timestamp: new Date().toISOString(),
          isError: true
        });
      });
  }
});

export const {
  addUserMessage, clearConversation,
  setCurrentHcpId, setTyping, clearError
} = chatSlice.actions;

export const selectChatMessages = (state) => state.chat.messages;
export const selectChatLoading = (state) => state.chat.loading;
export const selectChatError = (state) => state.chat.error;
export const selectIsTyping = (state) => state.chat.isTyping;
export const selectToolResults = (state) => state.chat.toolResults;
export const selectCurrentHcpId = (state) => state.chat.currentHcpId;

export default chatSlice.reducer;