import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import {
  Send, Bot, User, Trash2, Sparkles,
  CheckCircle, XCircle, Wrench, Minimize2,
  ChevronDown, Zap
} from 'lucide-react';
import {
  sendChatMessage,
  addUserMessage,
  clearConversation,
  selectChatMessages,
  selectIsTyping,
  selectToolResults,
  selectCurrentHcpId
} from '../../store/slices/chatSlice';

const SUGGESTED_PROMPTS = [
  "Log a visit with Dr. Sarah Chen today about Cardiomax",
  "Get profile and engagement for HCP ID 1",
  "Schedule a follow-up call with HCP 1 next Monday",
  "Analyze engagement for HCP ID 2 over last 90 days",
  "Edit the notes on interaction #1"
];

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', gap: 4, padding: '8px 4px', alignItems: 'center' }}>
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          style={{
            width: 8, height: 8,
            borderRadius: '50%',
            background: 'var(--gray-300)'
          }}
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </div>
  );
}

function ToolResultBadge({ results }) {
  if (!results || results.length === 0) return null;

  return (
    <div style={{ marginTop: 8 }}>
      {results.map((result, idx) => {
        const isSuccess = result.result?.success !== false;
        return (
          <div key={idx} style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 6,
            padding: '6px 10px',
            background: isSuccess ? '#F0FDF4' : '#FFF1F2',
            border: `1px solid ${isSuccess ? '#A7F3D0' : '#FECDD3'}`,
            borderRadius: 6,
            marginTop: 4,
            fontSize: 11
          }}>
            <Wrench size={11} color={isSuccess ? '#16A34A' : '#DC2626'} style={{ marginTop: 1, flexShrink: 0 }} />
            <div>
              <span style={{
                fontWeight: 600,
                color: isSuccess ? '#15803D' : '#B91C1C',
                marginRight: 4
              }}>
                {result.tool_name || 'Tool'}:
              </span>
              <span style={{ color: isSuccess ? '#166534' : '#991B1B' }}>
                {result.result?.message || (isSuccess ? 'Success' : 'Failed')}
              </span>
              {result.result?.interaction_id && (
                <span style={{
                  marginLeft: 6,
                  padding: '1px 5px',
                  background: '#D1FAE5',
                  borderRadius: 3,
                  color: '#065F46'
                }}>
                  #{result.result.interaction_id}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ChatMessage({ message }) {
  const isUser = message.role === 'user';
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        display: 'flex',
        gap: 10,
        flexDirection: isUser ? 'row-reverse' : 'row',
        alignItems: 'flex-start',
        marginBottom: 16,
      }}
    >
      {/* Avatar */}
      <div style={{
        width: 32,
        height: 32,
        borderRadius: '50%',
        background: isUser
          ? 'linear-gradient(135deg, #2563EB, #1D4ED8)'
          : 'linear-gradient(135deg, #7C3AED, #5B21B6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: 'var(--shadow-sm)'
      }}>
        {isUser
          ? <User size={16} color="white" />
          : <Bot size={16} color="white" />
        }
      </div>

      {/* Bubble */}
      <div style={{ maxWidth: '78%', minWidth: 80 }}>
        <div style={{
          padding: '10px 14px',
          borderRadius: isUser
            ? '16px 4px 16px 16px'
            : '4px 16px 16px 16px',
          background: isUser
            ? 'linear-gradient(135deg, #2563EB, #1D4ED8)'
            : message.isError ? '#FFF1F2' : 'white',
          color: isUser ? 'white' : message.isError ? '#991B1B' : 'var(--gray-800)',
          border: isUser
            ? 'none'
            : message.isError
              ? '1px solid #FECDD3'
              : '1px solid var(--gray-200)',
          fontSize: 14,
          lineHeight: 1.6,
          boxShadow: 'var(--shadow-sm)'
        }}>
          {isUser ? (
            <span>{message.content}</span>
          ) : (
            <ReactMarkdown
              components={{
                p: ({ children }) => <p style={{ margin: '0 0 8px', lineHeight: 1.6 }}>{children}</p>,
                ul: ({ children }) => <ul style={{ margin: '4px 0', paddingLeft: 16 }}>{children}</ul>,
                li: ({ children }) => <li style={{ marginBottom: 2 }}>{children}</li>,
                strong: ({ children }) => <strong style={{ fontWeight: 600 }}>{children}</strong>,
                code: ({ children }) => (
                  <code style={{
                    background: 'var(--gray-100)',
                    padding: '1px 4px',
                    borderRadius: 3,
                    fontSize: 12,
                    fontFamily: 'monospace'
                  }}>{children}</code>
                )
              }}
            >
              {message.content}
            </ReactMarkdown>
          )}
        </div>
        
        {/* Tool Results */}
        {!isUser && message.toolResults && message.toolResults.length > 0 && (
          <ToolResultBadge results={message.toolResults} />
        )}
        
        {/* Timestamp */}
        <div style={{
          fontSize: 10,
          color: 'var(--gray-400)',
          marginTop: 4,
          textAlign: isUser ? 'right' : 'left',
          paddingLeft: isUser ? 0 : 4
        }}>
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: '2-digit', minute: '2-digit'
          })}
        </div>
      </div>
    </motion.div>
  );
}

export default function ChatInterface({ hcps, onSuccess }) {
  const dispatch = useDispatch();
  const messages = useSelector(selectChatMessages);
  const isTyping = useSelector(selectIsTyping);
  const toolResults = useSelector(selectToolResults);
  const currentHcpId = useSelector(selectCurrentHcpId);
  
  const [input, setInput] = useState('');
  const [selectedHcpId, setSelectedHcpId] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, scrollToBottom]);

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || isTyping) return;

    setInput('');
    dispatch(addUserMessage(msg));

    const history = messages.map(m => ({
      role: m.role,
      content: m.content
    }));

    const result = await dispatch(sendChatMessage({
      message: msg,
      hcp_id: parseInt(selectedHcpId) || currentHcpId || null,
      rep_id: 'rep_001',
      rep_name: 'Alex Johnson',
      history
    })).unwrap();

    // Check for successful tool results
    if (result?.tool_results) {
      const logResult = result.tool_results.find(
        r => r.result?.interaction_id && r.result?.success
      );
      if (logResult) {
        onSuccess?.(logResult.result);
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    dispatch(clearConversation());
  };

  const handleSuggestion = (prompt) => {
    setInput(prompt);
    inputRef.current?.focus();
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20 }}>
      {/* Chat Window */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 680 }}>
        {/* Header */}
        <div style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--gray-100)',
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}>
          <div style={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #7C3AED, #5B21B6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Bot size={18} color="white" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>
              ARIA — AI Representative Intelligence Assistant
            </div>
            <div style={{ fontSize: 12, color: 'var(--gray-400)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{
                width: 6, height: 6, borderRadius: '50%',
                background: 'var(--success)',
                display: 'inline-block'
              }} />
              gemma2-9b-it · LangGraph · 5 tools available
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {messages.length > 0 && (
              <button
                onClick={handleClear}
                className="btn btn-ghost btn-sm"
                title="Clear conversation"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>

        {/* HCP Context Selector */}
        <div style={{
          padding: '8px 16px',
          background: 'var(--gray-50)',
          borderBottom: '1px solid var(--gray-100)',
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          <span style={{ fontSize: 12, color: 'var(--gray-500)', whiteSpace: 'nowrap' }}>
            HCP Context:
          </span>
          <select
            value={selectedHcpId}
            onChange={e => setSelectedHcpId(e.target.value)}
            style={{
              flex: 1,
              padding: '4px 8px',
              border: '1px solid var(--gray-200)',
              borderRadius: 6,
              fontSize: 12,
              fontFamily: 'Inter, sans-serif',
              background: 'white',
              outline: 'none'
            }}
          >
            <option value="">— Set active HCP (optional) —</option>
            {hcps.map(h => (
              <option key={h.id} value={h.id}>
                {h.id}. Dr. {h.name} · {h.specialty}
              </option>
            ))}
          </select>
          {(selectedHcpId || currentHcpId) && (
            <span style={{
              padding: '2px 8px',
              background: 'var(--primary-light)',
              color: 'var(--primary)',
              borderRadius: 'var(--radius-full)',
              fontSize: 11,
              fontWeight: 500,
              whiteSpace: 'nowrap'
            }}>
              Active: #{selectedHcpId || currentHcpId}
            </span>
          )}
        </div>

        {/* Messages Area */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 16px 8px',
        }}>
          {messages.length === 0 ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              gap: 16,
              color: 'var(--gray-400)',
              textAlign: 'center'
            }}>
              <div style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.1), rgba(37, 99, 235, 0.1))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Sparkles size={28} color="#7C3AED" />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--gray-700)', marginBottom: 4 }}>
                  Hello! I'm ARIA 👋
                </div>
                <div style={{ fontSize: 13 }}>
                  I can help you log HCP interactions, retrieve profiles,<br />
                  schedule follow-ups, and analyze engagement patterns.
                </div>
              </div>
              <div style={{ width: '100%', marginTop: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--gray-500)', marginBottom: 8 }}>
                  Try asking:
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {SUGGESTED_PROMPTS.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestion(prompt)}
                      style={{
                        padding: '8px 12px',
                        background: 'white',
                        border: '1px solid var(--gray-200)',
                        borderRadius: 8,
                        fontSize: 12,
                        color: 'var(--primary)',
                        cursor: 'pointer',
                        textAlign: 'left',
                        fontFamily: 'Inter, sans-serif',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseOver={e => e.target.style.background = 'var(--primary-light)'}
                      onMouseOut={e => e.target.style.background = 'white'}
                    >
                      <Zap size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              {messages.map(msg => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              {isTyping && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}
                >
                  <div style={{
                    width: 32, height: 32, borderRadius: '50%',
                    background: 'linear-gradient(135deg, #7C3AED, #5B21B6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Bot size={16} color="white" />
                  </div>
                  <div style={{
                    padding: '10px 14px',
                    background: 'white',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '4px 16px 16px 16px',
                    boxShadow: 'var(--shadow-sm)'
                  }}>
                    <TypingIndicator />
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Area */}
        <div style={{
          padding: '12px 16px',
          borderTop: '1px solid var(--gray-100)',
          background: 'var(--gray-50)'
        }}>
          <div style={{
            display: 'flex',
            gap: 8,
            alignItems: 'flex-end',
            background: 'white',
            border: '1px solid var(--gray-300)',
            borderRadius: 12,
            padding: '8px 8px 8px 14px',
            boxShadow: 'var(--shadow-sm)',
            transition: 'border-color 0.15s ease'
          }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
              disabled={isTyping}
              rows={1}
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                resize: 'none',
                fontSize: 14,
                fontFamily: 'Inter, sans-serif',
                lineHeight: 1.5,
                background: 'transparent',
                maxHeight: 100,
                color: 'var(--gray-800)'
              }}
              onInput={e => {
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px';
              }}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: input.trim() && !isTyping
                  ? 'linear-gradient(135deg, #7C3AED, #2563EB)'
                  : 'var(--gray-200)',
                border: 'none',
                cursor: input.trim() && !isTyping ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                transition: 'all 0.15s ease'
              }}
            >
              {isTyping ? (
                <div className="spinner" style={{ width: 14, height: 14 }} />
              ) : (
                <Send size={15} color={input.trim() ? 'white' : 'var(--gray-400)'} />
              )}
            </button>
          </div>
          <div style={{
            marginTop: 6,
            fontSize: 11,
            color: 'var(--gray-400)',
            textAlign: 'center'
          }}>
            ARIA uses LangGraph with gemma2-9b-it · All interactions are PDMA compliant
          </div>
        </div>
      </div>

      {/* Tool Status Panel */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Tool Cards */}
        <div className="card">
          <div className="card-header" style={{ padding: '12px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13 }}>
              <Wrench size={14} color="var(--primary)" />
              LangGraph Tools
            </div>
          </div>
          <div style={{ padding: '8px 14px 14px' }}>
            {[
              { name: 'log_interaction', label: 'Log Interaction', color: '#10B981', desc: 'AI summarization & entity extraction' },
              { name: 'edit_interaction', label: 'Edit Interaction', color: '#F59E0B', desc: 'Modify existing records' },
              { name: 'get_hcp_profile', label: 'Get HCP Profile', color: '#3B82F6', desc: 'Retrieve full profile & history' },
              { name: 'schedule_followup', label: 'Schedule Follow-up', color: '#8B5CF6', desc: 'AI-suggested scheduling' },
              { name: 'analyze_engagement', label: 'Analyze Engagement', color: '#EF4444', desc: 'Score & trend analysis' },
            ].map(tool => {
              const wasUsed = toolResults.some(r =>
                r.tool_name === tool.name && r.result?.success
              );
              return (
                <div key={tool.name} style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  padding: '8px 0',
                  borderBottom: '1px solid var(--gray-100)'
                }}>
                  <div style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: wasUsed ? tool.color : 'var(--gray-300)',
                    marginTop: 4,
                    flexShrink: 0,
                    transition: 'all 0.3s ease'
                  }} />
                  <div>
                    <div style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: wasUsed ? tool.color : 'var(--gray-600)',
                      fontFamily: 'monospace'
                    }}>
                      {tool.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 1 }}>
                      {tool.desc}
                    </div>
                  </div>
                  {wasUsed && (
                    <CheckCircle size={12} color={tool.color} style={{ marginLeft: 'auto', flexShrink: 0 }} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Tool Results */}
        {toolResults.length > 0 && (
          <div className="card">
            <div className="card-header" style={{ padding: '12px 14px' }}>
              <span style={{ fontWeight: 600, fontSize: 13 }}>Recent Activity</span>
            </div>
            <div style={{ padding: '8px 14px 12px', maxHeight: 200, overflowY: 'auto' }}>
              {toolResults.slice(-5).reverse().map((r, i) => (
                <div key={i} style={{
                  fontSize: 11,
                  padding: '5px 0',
                  borderBottom: '1px solid var(--gray-100)',
                  color: r.result?.success !== false ? 'var(--success)' : 'var(--danger)'
                }}>
                  <div style={{ fontWeight: 600 }}>
                    {r.result?.success !== false ? '✓' : '✗'} {r.tool_name}
                  </div>
                  <div style={{ color: 'var(--gray-400)', marginTop: 1 }}>
                    {r.result?.message?.slice(0, 60) || 'Completed'}...
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}