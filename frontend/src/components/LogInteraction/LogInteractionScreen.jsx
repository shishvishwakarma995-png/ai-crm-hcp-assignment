import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardList,
  MessageCircle,
  Bot,
  Sparkles,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';
import StructuredForm from './StructuredForm';
import ChatInterface from './ChatInterface';
import { fetchHCPs } from '../../store/slices/hcpSlice';
import { clearLastCreated } from '../../store/slices/interactionSlice';

const MODES = [
  {
    id: 'form',
    icon: ClipboardList,
    label: 'Structured Form',
    description: 'Fill out fields step-by-step',
    color: '#2563EB',
    bg: '#EFF6FF'
  },
  {
    id: 'chat',
    icon: MessageCircle,
    label: 'AI Chat',
    description: 'Talk naturally with ARIA',
    color: '#7C3AED',
    bg: '#F5F3FF'
  }
];

export default function LogInteractionScreen() {
  const dispatch = useDispatch();
  const [mode, setMode] = useState('form');
  const [successData, setSuccessData] = useState(null);
  
  const { items: hcps } = useSelector(state => state.hcps);

  useEffect(() => {
    if (hcps.length === 0) {
      dispatch(fetchHCPs({ limit: 100 }));
    }
    dispatch(clearLastCreated());
  }, [dispatch, hcps.length]);

  const handleSuccess = (data) => {
    setSuccessData(data);
    setTimeout(() => setSuccessData(null), 5000);
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        marginBottom: 24
      }}>
        <div>
          <h2 style={{
            fontSize: 22,
            fontWeight: 700,
            color: 'var(--gray-900)',
            marginBottom: 4
          }}>
            Log HCP Interaction
          </h2>
          <p style={{ color: 'var(--gray-500)', fontSize: 14 }}>
            Record your interaction with a Healthcare Professional via structured form or AI chat
          </p>
        </div>
        
        {/* AI Badge */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          background: 'linear-gradient(135deg, #EFF6FF, #F5F3FF)',
          border: '1px solid #DBEAFE',
          borderRadius: 'var(--radius-full)',
          fontSize: 12,
          fontWeight: 500,
          color: '#2563EB'
        }}>
          <Bot size={14} />
          Powered by ARIA · gemma2-9b-it
          <Sparkles size={12} color="#7C3AED" />
        </div>
      </div>

      {/* Success Banner */}
      <AnimatePresence>
        {successData && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              padding: '14px 16px',
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              borderRadius: 'var(--radius-md)',
              marginBottom: 20
            }}
          >
            <CheckCircle2 size={20} color="#10B981" style={{ flexShrink: 0, marginTop: 1 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, color: '#065F46', fontSize: 14 }}>
                Interaction Logged Successfully! #{successData.interaction_id}
              </div>
              <div style={{ color: '#047857', fontSize: 13, marginTop: 2 }}>
                {successData.summary}
              </div>
              {successData.sentiment && (
                <div style={{ marginTop: 6, display: 'flex', gap: 6 }}>
                  <span className={`badge badge-${successData.sentiment}`}>
                    Sentiment: {successData.sentiment}
                  </span>
                  {successData.action_items?.length > 0 && (
                    <span className="badge badge-primary">
                      {successData.action_items.length} Action Items
                    </span>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mode Selector */}
      <div style={{
        display: 'flex',
        gap: 12,
        marginBottom: 24
      }}>
        {MODES.map(m => {
          const Icon = m.icon;
          const isActive = mode === m.id;
          return (
            <motion.button
              key={m.id}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => setMode(m.id)}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '16px 20px',
                background: isActive ? m.bg : 'white',
                border: isActive
                  ? `2px solid ${m.color}`
                  : '2px solid var(--gray-200)',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease',
                fontFamily: 'Inter, sans-serif'
              }}
            >
              <div style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: isActive ? m.color : 'var(--gray-100)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Icon size={22} color={isActive ? 'white' : 'var(--gray-400)'} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontWeight: 600,
                  fontSize: 14,
                  color: isActive ? m.color : 'var(--gray-700)',
                  marginBottom: 2
                }}>
                  {m.label}
                </div>
                <div style={{
                  fontSize: 12,
                  color: 'var(--gray-400)'
                }}>
                  {m.description}
                </div>
              </div>
              {isActive && (
                <ArrowRight size={16} color={m.color} />
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={mode}
          initial={{ opacity: 0, x: mode === 'form' ? -20 : 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: mode === 'form' ? 20 : -20 }}
          transition={{ duration: 0.2 }}
        >
          {mode === 'form' ? (
            <StructuredForm hcps={hcps} onSuccess={handleSuccess} />
          ) : (
            <ChatInterface hcps={hcps} onSuccess={handleSuccess} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}