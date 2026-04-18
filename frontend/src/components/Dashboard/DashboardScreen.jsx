import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, MessageSquarePlus, TrendingUp, Calendar,
  Bot, ArrowRight, Activity, Target, Clock
} from 'lucide-react';
import { fetchHCPs } from '../../store/slices/hcpSlice';
import { fetchInteractions } from '../../store/slices/interactionSlice';

const StatCard = ({ icon: Icon, label, value, color, trend, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="card"
    style={{ padding: '20px', cursor: 'default' }}
  >
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
      <div>
        <div style={{ fontSize: 12, color: 'var(--gray-400)', fontWeight: 500, marginBottom: 8 }}>
          {label}
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--gray-900)' }}>
          {value}
        </div>
        {trend && (
          <div style={{ fontSize: 12, color: 'var(--success)', marginTop: 4, fontWeight: 500 }}>
            {trend}
          </div>
        )}
      </div>
      <div style={{
        width: 44,
        height: 44,
        borderRadius: 12,
        background: `${color}15`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <Icon size={22} color={color} />
      </div>
    </div>
  </motion.div>
);

export default function DashboardScreen() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items: hcps } = useSelector(state => state.hcps);
  const { items: interactions } = useSelector(state => state.interactions);

  useEffect(() => {
    dispatch(fetchHCPs({ limit: 50 }));
    dispatch(fetchInteractions({ limit: 10 }));
  }, [dispatch]);

  const positiveCount = interactions.filter(i => i.sentiment === 'positive').length;
  const todayCount = interactions.filter(i => {
    const today = new Date().toDateString();
    return new Date(i.interaction_date).toDateString() === today;
  }).length;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)',
          borderRadius: 'var(--radius-lg)',
          padding: '28px 32px',
          marginBottom: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        <div style={{
          position: 'absolute', right: 0, top: 0, bottom: 0, width: 300,
          background: 'linear-gradient(135deg, rgba(37,99,235,0.3), rgba(124,58,237,0.3))',
          borderRadius: '50% 0 0 50%',
        }} />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 6
          }}>
            <Bot size={18} color="#93C5FD" />
            <span style={{ color: '#93C5FD', fontSize: 13, fontWeight: 500 }}>
              ARIA Online · LangGraph Agent Active
            </span>
          </div>
          <h1 style={{
            color: 'white',
            fontSize: 24,
            fontWeight: 700,
            marginBottom: 6
          }}>
            Good {new Date().getHours() < 12 ? 'Morning' : 'Afternoon'}, Alex! 👋
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>
            You have {todayCount} interaction{todayCount !== 1 ? 's' : ''} logged today. 
            Keep up the great engagement!
          </p>
        </div>
        <button
          onClick={() => navigate('/log-interaction')}
          className="btn"
          style={{
            position: 'relative',
            zIndex: 1,
            background: 'white',
            color: '#0F172A',
            fontWeight: 600,
            padding: '10px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <MessageSquarePlus size={16} />
          Log Interaction
          <ArrowRight size={14} />
        </button>
      </motion.div>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: 16,
        marginBottom: 24
      }}>
        <StatCard
          icon={Users}
          label="Total HCPs"
          value={hcps.length}
          color="#2563EB"
          trend="Active directory"
          delay={0}
        />
        <StatCard
          icon={Activity}
          label="Interactions (All)"
          value={interactions.length}
          color="#7C3AED"
          trend={`${todayCount} today`}
          delay={0.05}
        />
        <StatCard
          icon={TrendingUp}
          label="Positive Sentiment"
          value={positiveCount}
          color="#10B981"
          trend={interactions.length > 0 ? `${Math.round(positiveCount/interactions.length*100)}% positive rate` : '—'}
          delay={0.1}
        />
        <StatCard
          icon={Target}
          label="High Tier HCPs"
          value={hcps.filter(h => h.tier === 'Tier 1').length}
          color="#F59E0B"
          trend="Tier 1 KOLs"
          delay={0.15}
        />
      </div>

      {/* Recent Interactions + Quick Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>
        {/* Recent Interactions */}
        <div className="card">
          <div className="card-header">
            <span style={{ fontWeight: 600, fontSize: 14 }}>Recent Interactions</span>
            <button
              onClick={() => navigate('/interactions')}
              className="btn btn-ghost btn-sm"
              style={{ fontSize: 12 }}
            >
              View All <ArrowRight size={12} />
            </button>
          </div>
          <div>
            {interactions.slice(0, 6).map((interaction, idx) => (
              <motion.div
                key={interaction.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: '14px 20px',
                  borderBottom: '1px solid var(--gray-100)',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease'
                }}
                onHoverStart={e => e.target.style && (e.target.style.background = 'var(--gray-50)')}
              >
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: `hsl(${(interaction.hcp_id * 60) % 360}, 70%, 90%)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: 14,
                  color: `hsl(${(interaction.hcp_id * 60) % 360}, 70%, 35%)`,
                  flexShrink: 0
                }}>
                  {(interaction.hcp_name || 'U')[0]}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontWeight: 600,
                    fontSize: 13,
                    color: 'var(--gray-800)',
                    marginBottom: 2
                  }}>
                    Dr. {interaction.hcp_name}
                  </div>
                  <div style={{
                    fontSize: 12,
                    color: 'var(--gray-500)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {interaction.summary || 'No summary available'}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <span className={`badge badge-${interaction.sentiment || 'neutral'}`} style={{ marginBottom: 4 }}>
                    {interaction.sentiment || 'neutral'}
                  </span>
                  <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 2 }}>
                    {new Date(interaction.interaction_date).toLocaleDateString()}
                  </div>
                </div>
              </motion.div>
            ))}
            {interactions.length === 0 && (
              <div style={{
                padding: 40,
                textAlign: 'center',
                color: 'var(--gray-400)',
                fontSize: 14
              }}>
                No interactions logged yet.<br />
                <button
                  onClick={() => navigate('/log-interaction')}
                  style={{
                    color: 'var(--primary)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    marginTop: 8,
                    fontFamily: 'Inter',
                    fontWeight: 500
                  }}
                >
                  Log your first interaction →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card">
            <div className="card-header">
              <span style={{ fontWeight: 600, fontSize: 14 }}>Quick Actions</span>
            </div>
            <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { icon: MessageSquarePlus, label: 'Log New Interaction', path: '/log-interaction', color: '#2563EB' },
                { icon: Users, label: 'View HCP Directory', path: '/hcps', color: '#7C3AED' },
                { icon: Activity, label: 'All Interactions', path: '/interactions', color: '#10B981' },
              ].map(item => (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    background: `${item.color}08`,
                    border: `1px solid ${item.color}20`,
                    borderRadius: 8,
                    cursor: 'pointer',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: 13,
                    fontWeight: 500,
                    color: item.color,
                    textAlign: 'left',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <item.icon size={16} />
                  {item.label}
                  <ArrowRight size={12} style={{ marginLeft: 'auto' }} />
                </button>
              ))}
            </div>
          </div>

          {/* AI Agent Status */}
          <div className="card" style={{ background: 'linear-gradient(135deg, #0F172A, #1E293B)' }}>
            <div style={{ padding: '16px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 12
              }}>
                <div style={{
                  width: 8, height: 8,
                  borderRadius: '50%',
                  background: '#10B981',
                }}>
                  <div style={{
                    width: 8, height: 8,
                    borderRadius: '50%',
                    background: '#10B981',
                    animation: 'pulse 2s infinite'
                  }} />
                </div>
                <span style={{ color: '#10B981', fontWeight: 600, fontSize: 13 }}>
                  ARIA Agent Online
                </span>
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 }}>
                <div>🤖 Model: gemma2-9b-it (Groq)</div>
                <div>🔗 Framework: LangGraph</div>
                <div>🛠️ Tools: 5 active</div>
                <div>✅ PDMA compliant mode</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}