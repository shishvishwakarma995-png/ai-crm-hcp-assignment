import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Filter, Search, RefreshCw, Edit2, Archive,
  ChevronRight, FileText, Clock, MapPin, Package,
  CheckCircle, AlertTriangle, MessageCircle,
  Eye, Calendar, User, Lightbulb, X
} from 'lucide-react';
import {
  fetchInteractions,
  archiveInteraction,
  updateInteraction,
  selectInteractions,
  selectInteractionsLoading
} from '../../store/slices/interactionSlice';
import toast from 'react-hot-toast';

const SENTIMENT_CONFIG = {
  positive: { bg: '#D1FAE5', color: '#065F46', label: '😊 Positive' },
  neutral:  { bg: '#F3F4F6', color: '#4B5563', label: '😐 Neutral' },
  negative: { bg: '#FEE2E2', color: '#991B1B', label: '😟 Negative' },
};

const TYPE_ICONS = {
  visit: '🏥', call: '📞', email: '✉️',
  conference: '🎤', webinar: '💻', other: '📋'
};

function EditModal({ interaction, onClose, onSave }) {
  const dispatch = useDispatch();
  const [field, setField] = useState('raw_notes');
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const EDITABLE_FIELDS = [
    { value: 'raw_notes', label: 'Notes' },
    { value: 'interaction_type', label: 'Interaction Type' },
    { value: 'duration_minutes', label: 'Duration (minutes)' },
    { value: 'location', label: 'Location' },
    { value: 'sentiment', label: 'Sentiment' },
    { value: 'status', label: 'Status' },
    { value: 'follow_up_required', label: 'Follow-up Required' },
  ];

  const handleSave = async () => {
    if (!value.trim()) {
      toast.error('Please enter a value');
      return;
    }
    setSaving(true);
    try {
      await dispatch(updateInteraction({
        interactionId: interaction.id,
        fieldToUpdate: field,
        newValue: value,
        reason
      })).unwrap();
      toast.success(`Field "${field}" updated successfully`);
      onSave();
      onClose();
    } catch (err) {
      toast.error('Failed to update interaction');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: 20
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="card"
        style={{ width: '100%', maxWidth: 480, padding: 0 }}
      >
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderBottom: '1px solid var(--gray-100)'
        }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>
            Edit Interaction #{interaction.id}
          </div>
          <button className="btn btn-ghost" style={{ padding: 6 }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Field to Edit</label>
            <select
              className="form-select"
              value={field}
              onChange={e => { setField(e.target.value); setValue(''); }}
            >
              {EDITABLE_FIELDS.map(f => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">New Value</label>
            {field === 'raw_notes' ? (
              <textarea
                className="form-textarea"
                value={value}
                onChange={e => setValue(e.target.value)}
                placeholder="Enter updated notes..."
                style={{ minHeight: 100 }}
              />
            ) : field === 'interaction_type' ? (
              <select className="form-select" value={value} onChange={e => setValue(e.target.value)}>
                <option value="">Select type...</option>
                {['visit','call','email','conference','webinar','other'].map(t => (
                  <option key={t} value={t}>{TYPE_ICONS[t]} {t}</option>
                ))}
              </select>
            ) : field === 'sentiment' ? (
              <select className="form-select" value={value} onChange={e => setValue(e.target.value)}>
                <option value="">Select sentiment...</option>
                {['positive','neutral','negative'].map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            ) : field === 'follow_up_required' ? (
              <select className="form-select" value={value} onChange={e => setValue(e.target.value)}>
                <option value="">Select...</option>
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            ) : (
              <input
                type={field === 'duration_minutes' ? 'number' : 'text'}
                className="form-input"
                value={value}
                onChange={e => setValue(e.target.value)}
                placeholder={`Enter new ${field}...`}
              />
            )}
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Reason for Edit</label>
            <input
              type="text"
              className="form-input"
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. Correcting typo, updating information..."
            />
          </div>
        </div>
        <div style={{
          display: 'flex', gap: 10, justifyContent: 'flex-end',
          padding: '14px 20px', borderTop: '1px solid var(--gray-100)'
        }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={saving || !value.trim()}
          >
            {saving ? <><span className="spinner" /> Saving...</> : <><Edit2 size={14} /> Save Changes</>}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function DetailModal({ interaction, onClose }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: 20, overflowY: 'auto'
    }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
        style={{ width: '100%', maxWidth: 680, maxHeight: '90vh', overflowY: 'auto' }}
      >
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderBottom: '1px solid var(--gray-100)',
          position: 'sticky', top: 0, background: 'white', zIndex: 1
        }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>
              {TYPE_ICONS[interaction.interaction_type]} Interaction #{interaction.id}
            </div>
            <div style={{ fontSize: 12, color: 'var(--gray-400)' }}>
              Dr. {interaction.hcp_name} · {new Date(interaction.interaction_date).toLocaleString()}
            </div>
          </div>
          <button className="btn btn-ghost" style={{ padding: 6 }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Summary */}
          {interaction.summary && (
            <div style={{
              padding: 14, background: 'var(--primary-light)',
              borderRadius: 8, border: '1px solid #BFDBFE'
            }}>
              <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--primary)', marginBottom: 6 }}>
                🤖 AI Summary
              </div>
              <p style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.6 }}>
                {interaction.summary}
              </p>
            </div>
          )}

          {/* Details Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              { label: 'Rep', value: interaction.rep_name, icon: User },
              { label: 'Type', value: interaction.interaction_type, icon: FileText },
              { label: 'Duration', value: interaction.duration_minutes ? `${interaction.duration_minutes} min` : '—', icon: Clock },
              { label: 'Location', value: interaction.location || '—', icon: MapPin },
            ].map(item => (
              <div key={item.label} style={{
                display: 'flex', gap: 8, alignItems: 'flex-start',
                padding: '10px 12px', background: 'var(--gray-50)', borderRadius: 8
              }}>
                <item.icon size={14} color="var(--gray-400)" style={{ marginTop: 1 }} />
                <div>
                  <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>{item.label}</div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--gray-700)' }}>{item.value}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Products */}
          {interaction.products_discussed?.length > 0 && (
            <div>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Package size={14} color="var(--primary)" /> Products Discussed
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {interaction.products_discussed.map(p => (
                  <span key={p} className="badge badge-primary">{p}</span>
                ))}
              </div>
            </div>
          )}

          {/* Key Insights */}
          {interaction.key_insights?.length > 0 && (
            <div>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Lightbulb size={14} color="var(--warning)" /> Key Insights
              </div>
              {interaction.key_insights.map((insight, i) => (
                <div key={i} style={{
                  display: 'flex', gap: 8, padding: '6px 0',
                  borderBottom: '1px solid var(--gray-100)', fontSize: 13
                }}>
                  <span style={{ color: 'var(--warning)', fontWeight: 700 }}>→</span>
                  <span style={{ color: 'var(--gray-700)' }}>{insight}</span>
                </div>
              ))}
            </div>
          )}

          {/* Action Items */}
          {interaction.action_items?.length > 0 && (
            <div>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle size={14} color="var(--success)" /> Action Items
              </div>
              {interaction.action_items.map((item, i) => (
                <div key={i} style={{
                  display: 'flex', gap: 8, padding: '6px 8px',
                  background: '#F0FDF4', borderRadius: 6, marginBottom: 4,
                  fontSize: 13, color: '#166534'
                }}>
                  <CheckCircle size={12} style={{ flexShrink: 0, marginTop: 1 }} />
                  {item}
                </div>
              ))}
            </div>
          )}

          {/* Raw Notes */}
          {interaction.raw_notes && (
            <div>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>📝 Field Notes</div>
              <div style={{
                padding: 12, background: 'var(--gray-50)', borderRadius: 8,
                fontSize: 13, color: 'var(--gray-600)', lineHeight: 1.6,
                whiteSpace: 'pre-wrap'
              }}>
                {interaction.raw_notes}
              </div>
            </div>
          )}

          {/* Sentiment */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--gray-500)' }}>Sentiment:</span>
            {interaction.sentiment && (
              <span style={{
                padding: '3px 10px',
                borderRadius: 'var(--radius-full)',
                fontSize: 12, fontWeight: 600,
                background: SENTIMENT_CONFIG[interaction.sentiment]?.bg,
                color: SENTIMENT_CONFIG[interaction.sentiment]?.color
              }}>
                {SENTIMENT_CONFIG[interaction.sentiment]?.label}
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function InteractionListScreen() {
  const dispatch = useDispatch();
  const interactions = useSelector(selectInteractions);
  const loading = useSelector(selectInteractionsLoading);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editingInteraction, setEditingInteraction] = useState(null);
  const [viewingInteraction, setViewingInteraction] = useState(null);

  useEffect(() => {
    dispatch(fetchInteractions({ limit: 50 }));
  }, [dispatch]);

  const handleArchive = async (id) => {
    if (window.confirm('Archive this interaction?')) {
      await dispatch(archiveInteraction(id)).unwrap();
      toast.success('Interaction archived');
    }
  };

  const filtered = interactions.filter(i => {
    const matchesFilter = filter === 'all' || i.sentiment === filter || i.status === filter;
    const matchesSearch = !search || 
      i.hcp_name?.toLowerCase().includes(search.toLowerCase()) ||
      i.summary?.toLowerCase().includes(search.toLowerCase()) ||
      i.rep_name?.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', marginBottom: 20
      }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--gray-900)' }}>
            Interaction History
          </h2>
          <p style={{ color: 'var(--gray-500)', fontSize: 14 }}>
            {filtered.length} of {interactions.length} interactions
          </p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => dispatch(fetchInteractions({ limit: 50 }))}
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Filters Bar */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 300 }}>
          <Search size={14} style={{
            position: 'absolute', left: 10, top: '50%',
            transform: 'translateY(-50%)', color: 'var(--gray-400)'
          }} />
          <input
            className="form-input"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search interactions..."
            style={{ paddingLeft: 32 }}
          />
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['all', 'positive', 'neutral', 'negative', 'logged', 'reviewed'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="btn"
              style={{
                padding: '7px 14px',
                fontSize: 12,
                background: filter === f ? 'var(--primary)' : 'white',
                color: filter === f ? 'white' : 'var(--gray-600)',
                border: `1px solid ${filter === f ? 'var(--primary)' : 'var(--gray-200)'}`,
                textTransform: 'capitalize'
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Interaction List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <div className="spinner-primary" style={{ width: 32, height: 32, margin: '0 auto 12px' }} />
          <div style={{ color: 'var(--gray-400)' }}>Loading interactions...</div>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: 60,
          color: 'var(--gray-400)', fontSize: 14
        }}>
          <FileText size={40} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
          No interactions found
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((interaction, idx) => {
            const sentiment = SENTIMENT_CONFIG[interaction.sentiment] || SENTIMENT_CONFIG.neutral;
            return (
              <motion.div
                key={interaction.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                className="card"
                style={{ padding: '16px 20px' }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                  {/* Left: Type Icon */}
                  <div style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: 'var(--gray-100)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 20, flexShrink: 0
                  }}>
                    {TYPE_ICONS[interaction.interaction_type] || '📋'}
                  </div>

                  {/* Middle: Main Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--gray-900)' }}>
                        Dr. {interaction.hcp_name}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--gray-400)' }}>·</span>
                      <span style={{ fontSize: 12, color: 'var(--gray-500)', textTransform: 'capitalize' }}>
                        {interaction.interaction_type}
                      </span>
                      <span style={{
                        padding: '1px 7px',
                        borderRadius: 'var(--radius-full)',
                        fontSize: 11, fontWeight: 600,
                        background: sentiment.bg, color: sentiment.color
                      }}>
                        {interaction.sentiment || 'neutral'}
                      </span>
                      {interaction.follow_up_required && (
                        <span style={{
                          padding: '1px 7px', borderRadius: 'var(--radius-full)',
                          fontSize: 11, fontWeight: 600,
                          background: '#FEF3C7', color: '#92400E'
                        }}>
                          ⏰ Follow-up
                        </span>
                      )}
                    </div>

                    {interaction.summary && (
                      <p style={{
                        fontSize: 13, color: 'var(--gray-600)',
                        lineHeight: 1.5, marginBottom: 8,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}>
                        {interaction.summary}
                      </p>
                    )}

                    <div style={{ display: 'flex', gap: 14, fontSize: 11, color: 'var(--gray-400)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                        <Calendar size={11} />
                        {new Date(interaction.interaction_date).toLocaleDateString('en-US', {
                          month: 'short', day: 'numeric', year: 'numeric'
                        })}
                      </span>
                      {interaction.duration_minutes && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                          <Clock size={11} />
                          {interaction.duration_minutes} min
                        </span>
                      )}
                      {interaction.location && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                          <MapPin size={11} />
                          {interaction.location}
                        </span>
                      )}
                      <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                        <User size={11} />
                        {interaction.rep_name}
                      </span>
                      {interaction.products_discussed?.length > 0 && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                          <Package size={11} />
                          {interaction.products_discussed.length} products
                        </span>
                      )}
                      {interaction.action_items?.length > 0 && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 3, color: 'var(--success)' }}>
                          <CheckCircle size={11} />
                          {interaction.action_items.length} actions
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0, alignItems: 'center' }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: 'var(--radius-full)',
                      fontSize: 11, fontWeight: 500, textTransform: 'capitalize',
                      background: interaction.status === 'reviewed' ? '#D1FAE5' : 'var(--gray-100)',
                      color: interaction.status === 'reviewed' ? '#065F46' : 'var(--gray-500)'
                    }}>
                      {interaction.status}
                    </span>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setViewingInteraction(interaction)}
                      title="View Details"
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setEditingInteraction(interaction)}
                      title="Edit"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleArchive(interaction.id)}
                      title="Archive"
                      style={{ color: 'var(--danger)' }}
                    >
                      <Archive size={14} />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <AnimatePresence>
        {editingInteraction && (
          <EditModal
            interaction={editingInteraction}
            onClose={() => setEditingInteraction(null)}
            onSave={() => dispatch(fetchInteractions({ limit: 50 }))}
          />
        )}
        {viewingInteraction && (
          <DetailModal
            interaction={viewingInteraction}
            onClose={() => setViewingInteraction(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}