import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Search, Plus, Filter, TrendingUp, TrendingDown,
  Minus, Phone, Mail, MapPin, ExternalLink,
  Activity, Star
} from 'lucide-react';
import { fetchHCPs } from '../../store/slices/hcpSlice';

const TIER_COLORS = {
  'Tier 1': { bg: '#FEF3C7', color: '#92400E' },
  'Tier 2': { bg: '#DBEAFE', color: '#1E40AF' },
  'Tier 3': { bg: '#F3F4F6', color: '#4B5563' },
};

const TrendIcon = ({ trend }) => {
  if (trend === 'increasing') return <TrendingUp size={13} color="#10B981" />;
  if (trend === 'decreasing') return <TrendingDown size={13} color="#EF4444" />;
  return <Minus size={13} color="#9CA3AF" />;
};

export default function HCPListScreen() {
  const dispatch = useDispatch();
  const { items: hcps, loading } = useSelector(state => state.hcps);
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('');

  useEffect(() => {
    dispatch(fetchHCPs({ search, specialty, limit: 50 }));
  }, [dispatch, search, specialty]);

  const specialties = [...new Set(hcps.map(h => h.specialty))];

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20
      }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--gray-900)' }}>
            HCP Directory
          </h2>
          <p style={{ color: 'var(--gray-500)', fontSize: 14 }}>
            {hcps.length} healthcare professionals in your territory
          </p>
        </div>
        <button className="btn btn-primary">
          <Plus size={16} />
          Add HCP
        </button>
      </div>

      {/* Filters */}
      <div style={{
        display: 'flex',
        gap: 10,
        marginBottom: 20
      }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 320 }}>
          <Search size={14} style={{
            position: 'absolute', left: 10, top: '50%',
            transform: 'translateY(-50%)', color: 'var(--gray-400)'
          }} />
          <input
            type="text"
            className="form-input"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, institution..."
            style={{ paddingLeft: 32 }}
          />
        </div>
        <select
          className="form-select"
          value={specialty}
          onChange={e => setSpecialty(e.target.value)}
          style={{ width: 200 }}
        >
          <option value="">All Specialties</option>
          {specialties.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* HCP Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--gray-400)' }}>
          <div className="spinner-primary" style={{ width: 32, height: 32, margin: '0 auto 12px' }} />
          Loading HCPs...
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
          gap: 16
        }}>
          {hcps.map((hcp, idx) => {
            const tierStyle = TIER_COLORS[hcp.tier] || TIER_COLORS['Tier 3'];
            return (
              <motion.div
                key={hcp.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="card"
                style={{ cursor: 'pointer' }}
                whileHover={{ y: -2, boxShadow: 'var(--shadow-md)' }}
              >
                <div style={{ padding: '16px' }}>
                  {/* HCP Header */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      background: `hsl(${(hcp.id * 60) % 360}, 65%, 55%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontWeight: 700,
                      fontSize: 18,
                      flexShrink: 0
                    }}>
                      {hcp.name[0]}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--gray-900)' }}>
                        Dr. {hcp.name}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--gray-500)' }}>
                        {hcp.specialty}
                      </div>
                      {hcp.institution && (
                        <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 1 }}>
                          {hcp.institution}
                        </div>
                      )}
                    </div>
                    <span style={{
                      padding: '2px 8px',
                      background: tierStyle.bg,
                      color: tierStyle.color,
                      borderRadius: 'var(--radius-full)',
                      fontSize: 11,
                      fontWeight: 600
                    }}>
                      {hcp.tier}
                    </span>
                  </div>

                  {/* Engagement Score */}
                  {hcp.engagement_score != null && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 10,
                      padding: '6px 8px',
                      background: 'var(--gray-50)',
                      borderRadius: 6
                    }}>
                      <Activity size={12} color="var(--gray-400)" />
                      <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>Engagement</span>
                      <div style={{
                        flex: 1,
                        height: 4,
                        background: 'var(--gray-200)',
                        borderRadius: 2
                      }}>
                        <div style={{
                          width: `${hcp.engagement_score}%`,
                          height: '100%',
                          background: hcp.engagement_score >= 70
                            ? 'var(--success)'
                            : hcp.engagement_score >= 40
                              ? 'var(--warning)'
                              : 'var(--danger)',
                          borderRadius: 2
                        }} />
                      </div>
                      <span style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: hcp.engagement_score >= 70
                          ? 'var(--success)'
                          : hcp.engagement_score >= 40
                            ? 'var(--warning)'
                            : 'var(--danger)'
                      }}>
                        {Math.round(hcp.engagement_score)}
                      </span>
                      <TrendIcon trend={hcp.engagement_trend} />
                    </div>
                  )}

                  {/* Stats Row */}
                  <div style={{
                    display: 'flex',
                    gap: 12,
                    fontSize: 11,
                    color: 'var(--gray-400)',
                    borderTop: '1px solid var(--gray-100)',
                    paddingTop: 10
                  }}>
                    <span>
                      <strong style={{ color: 'var(--gray-700)' }}>
                        {hcp.interaction_count || 0}
                      </strong> interactions
                    </span>
                    {hcp.last_interaction_date && (
                      <span>
                        Last: {new Date(hcp.last_interaction_date).toLocaleDateString()}
                      </span>
                    )}
                    {hcp.territory && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <MapPin size={10} />
                        {hcp.territory}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}