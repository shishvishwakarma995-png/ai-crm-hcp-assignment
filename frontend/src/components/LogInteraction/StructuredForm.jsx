import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  User, Calendar, Clock, MapPin, FileText,
  Package, BookOpen, Save, X, Plus, ChevronDown,
  Stethoscope, AlertCircle, CheckCircle, Bot
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createInteraction, selectInteractionsCreating } from '../../store/slices/interactionSlice';

const INTERACTION_TYPES = [
  { value: 'visit', label: '🏥 In-Person Visit' },
  { value: 'call', label: '📞 Phone Call' },
  { value: 'email', label: '✉️ Email' },
  { value: 'conference', label: '🎤 Conference' },
  { value: 'webinar', label: '💻 Webinar' },
  { value: 'other', label: '📋 Other' },
];

const PRODUCTS = [
  'Cardiomax 10mg', 'Cardiomax 20mg', 'OncoPure 50mg',
  'NeuroCalm XR', 'DiabControl 500mg', 'PulmoRelief Inhaler',
  'ImmunoBoost IV', 'ArthroEase 15mg'
];

const TOPICS = [
  'Product Efficacy', 'Clinical Trials', 'Side Effects',
  'Dosage Guidelines', 'Patient Cases', 'Formulary Status',
  'Competitive Landscape', 'Educational Support'
];

function TagInput({ tags, onAdd, onRemove, placeholder, suggestions }) {
  const [input, setInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const filtered = suggestions?.filter(
    s => s.toLowerCase().includes(input.toLowerCase()) && !tags.includes(s)
  ) || [];

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && input.trim()) {
      e.preventDefault();
      onAdd(input.trim());
      setInput('');
    } else if (e.key === 'Backspace' && !input && tags.length > 0) {
      onRemove(tags[tags.length - 1]);
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      <div className="tags-container" onClick={() => document.getElementById(`tag-input-${placeholder}`)?.focus()}>
        {tags.map(tag => (
          <span key={tag} className="tag">
            {tag}
            <button onClick={() => onRemove(tag)} type="button">
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          id={`tag-input-${placeholder}`}
          value={input}
          onChange={e => { setInput(e.target.value); setShowSuggestions(true); }}
          onKeyDown={handleKeyDown}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          placeholder={tags.length === 0 ? placeholder : ''}
        />
      </div>
      {showSuggestions && filtered.length > 0 && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          background: 'white',
          border: '1px solid var(--gray-200)',
          borderRadius: 'var(--radius)',
          boxShadow: 'var(--shadow-md)',
          zIndex: 50,
          maxHeight: 180,
          overflowY: 'auto',
          marginTop: 4
        }}>
          {filtered.map(s => (
            <div
              key={s}
              onClick={() => { onAdd(s); setInput(''); }}
              style={{
                padding: '8px 12px',
                cursor: 'pointer',
                fontSize: 13,
                color: 'var(--gray-700)',
                borderBottom: '1px solid var(--gray-100)'
              }}
              onMouseOver={e => e.target.style.background = 'var(--gray-50)'}
              onMouseOut={e => e.target.style.background = 'transparent'}
            >
              {s}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function StructuredForm({ hcps, onSuccess }) {
  const dispatch = useDispatch();
  const creating = useSelector(selectInteractionsCreating);

  const [form, setForm] = useState({
    hcp_id: '',
    rep_id: 'rep_001',
    rep_name: 'Alex Johnson',
    interaction_type: 'visit',
    interaction_date: new Date().toISOString().slice(0, 16),
    duration_minutes: '',
    location: '',
    products_discussed: [],
    topics_covered: [],
    samples_provided: {},
    materials_shared: [],
    raw_notes: '',
    follow_up_required: false,
    follow_up_date: ''
  });

  const [errors, setErrors] = useState({});

  const updateForm = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: null }));
  };

  const validate = () => {
    const newErrors = {};
    if (!form.hcp_id) newErrors.hcp_id = 'Please select an HCP';
    if (!form.interaction_type) newErrors.interaction_type = 'Required';
    if (!form.interaction_date) newErrors.interaction_date = 'Required';
    if (!form.raw_notes.trim()) newErrors.raw_notes = 'Notes are required';
    if (form.follow_up_required && !form.follow_up_date) {
      newErrors.follow_up_date = 'Please set a follow-up date';
    }
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error('Please fix the errors before submitting');
      return;
    }

    try {
      const payload = {
        ...form,
        hcp_id: parseInt(form.hcp_id),
        duration_minutes: form.duration_minutes ? parseInt(form.duration_minutes) : null,
        interaction_date: new Date(form.interaction_date).toISOString(),
        follow_up_date: form.follow_up_date
          ? new Date(form.follow_up_date).toISOString()
          : null,
      };

      const result = await dispatch(createInteraction(payload)).unwrap();
      
      toast.success(`Interaction logged successfully! ID: #${result.interaction_id}`);
      onSuccess?.(result);
      
      // Reset form
      setForm({
        hcp_id: '',
        rep_id: 'rep_001',
        rep_name: 'Alex Johnson',
        interaction_type: 'visit',
        interaction_date: new Date().toISOString().slice(0, 16),
        duration_minutes: '',
        location: '',
        products_discussed: [],
        topics_covered: [],
        samples_provided: {},
        materials_shared: [],
        raw_notes: '',
        follow_up_required: false,
        follow_up_date: ''
      });
    } catch (error) {
      toast.error('Failed to log interaction. Please try again.');
      console.error(error);
    }
  };

  const selectedHCP = hcps.find(h => h.id === parseInt(form.hcp_id));

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20 }}>
        {/* Main Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          
          {/* HCP Selection */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Stethoscope size={18} color="var(--primary)" />
                <span style={{ fontWeight: 600, fontSize: 14 }}>Healthcare Professional</span>
              </div>
            </div>
            <div className="card-body">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label required">Select HCP</label>
                <select
                  className="form-select"
                  value={form.hcp_id}
                  onChange={e => updateForm('hcp_id', e.target.value)}
                  style={{ borderColor: errors.hcp_id ? 'var(--danger)' : undefined }}
                >
                  <option value="">— Choose a Healthcare Professional —</option>
                  {hcps.map(hcp => (
                    <option key={hcp.id} value={hcp.id}>
                      Dr. {hcp.name} · {hcp.specialty} · {hcp.institution || 'N/A'}
                    </option>
                  ))}
                </select>
                {errors.hcp_id && (
                  <div style={{ color: 'var(--danger)', fontSize: 12, marginTop: 4 }}>
                    {errors.hcp_id}
                  </div>
                )}
              </div>
              
              {selectedHCP && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  style={{
                    marginTop: 12,
                    padding: '10px 12px',
                    background: 'var(--gray-50)',
                    borderRadius: 'var(--radius)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12
                  }}
                >
                  <div style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #2563EB, #7C3AED)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 700,
                    fontSize: 14,
                    flexShrink: 0
                  }}>
                    {selectedHCP.name.charAt(0)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>Dr. {selectedHCP.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--gray-500)' }}>
                      {selectedHCP.specialty} · {selectedHCP.institution || 'Independent'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span className="badge badge-primary">{selectedHCP.tier}</span>
                    {selectedHCP.engagement_score && (
                      <span className="badge badge-positive">
                        Score: {Math.round(selectedHCP.engagement_score)}
                      </span>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          </div>

          {/* Interaction Details */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calendar size={18} color="var(--primary)" />
                <span style={{ fontWeight: 600, fontSize: 14 }}>Interaction Details</span>
              </div>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                {/* Type */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label required">Type</label>
                  <select
                    className="form-select"
                    value={form.interaction_type}
                    onChange={e => updateForm('interaction_type', e.target.value)}
                  >
                    {INTERACTION_TYPES.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                
                {/* Date */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label required">Date & Time</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={form.interaction_date}
                    onChange={e => updateForm('interaction_date', e.target.value)}
                    max={new Date().toISOString().slice(0, 16)}
                    style={{ borderColor: errors.interaction_date ? 'var(--danger)' : undefined }}
                  />
                </div>
                
                {/* Duration */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Duration (minutes)</label>
                  <div style={{ position: 'relative' }}>
                    <Clock size={14} style={{
                      position: 'absolute', left: 10, top: '50%',
                      transform: 'translateY(-50%)', color: 'var(--gray-400)'
                    }} />
                    <input
                      type="number"
                      className="form-input"
                      value={form.duration_minutes}
                      onChange={e => updateForm('duration_minutes', e.target.value)}
                      placeholder="e.g. 30"
                      min="1" max="480"
                      style={{ paddingLeft: 30 }}
                    />
                  </div>
                </div>
                
                {/* Location */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Location</label>
                  <div style={{ position: 'relative' }}>
                    <MapPin size={14} style={{
                      position: 'absolute', left: 10, top: '50%',
                      transform: 'translateY(-50%)', color: 'var(--gray-400)'
                    }} />
                    <input
                      type="text"
                      className="form-input"
                      value={form.location}
                      onChange={e => updateForm('location', e.target.value)}
                      placeholder="Hospital / Clinic / Virtual"
                      style={{ paddingLeft: 30 }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Products & Topics */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Package size={18} color="var(--primary)" />
                <span style={{ fontWeight: 600, fontSize: 14 }}>Products & Topics</span>
              </div>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Products Discussed</label>
                <TagInput
                  tags={form.products_discussed}
                  onAdd={tag => updateForm('products_discussed', [...form.products_discussed, tag])}
                  onRemove={tag => updateForm('products_discussed', form.products_discussed.filter(p => p !== tag))}
                  placeholder="Type or select product..."
                  suggestions={PRODUCTS}
                />
              </div>
              
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Topics Covered</label>
                <TagInput
                  tags={form.topics_covered}
                  onAdd={tag => updateForm('topics_covered', [...form.topics_covered, tag])}
                  onRemove={tag => updateForm('topics_covered', form.topics_covered.filter(t => t !== tag))}
                  placeholder="Type or select topic..."
                  suggestions={TOPICS}
                />
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={18} color="var(--primary)" />
                <span style={{ fontWeight: 600, fontSize: 14 }}>Interaction Notes</span>
              </div>
              <span style={{ fontSize: 12, color: 'var(--gray-400)' }}>
                AI will summarize & extract insights
              </span>
            </div>
            <div className="card-body">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label required">Notes / Observations</label>
                <textarea
                  className="form-textarea"
                  value={form.raw_notes}
                  onChange={e => updateForm('raw_notes', e.target.value)}
                  placeholder="Describe what happened during this interaction. Include HCP's responses, concerns, questions asked, level of interest, any commitments made, etc."
                  style={{
                    minHeight: 140,
                    borderColor: errors.raw_notes ? 'var(--danger)' : undefined
                  }}
                />
                {errors.raw_notes && (
                  <div style={{ color: 'var(--danger)', fontSize: 12, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <AlertCircle size={12} />
                    {errors.raw_notes}
                  </div>
                )}
                <div style={{
                  marginTop: 6,
                  fontSize: 12,
                  color: 'var(--gray-400)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}>
                  <CheckCircle size={12} color="var(--success)" />
                  The AI will automatically generate a summary, detect sentiment, and extract action items
                </div>
              </div>
            </div>
          </div>

          {/* Follow-up */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calendar size={18} color="var(--primary)" />
                <span style={{ fontWeight: 600, fontSize: 14 }}>Follow-Up</span>
              </div>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: form.follow_up_required ? 14 : 0 }}>
                <input
                  type="checkbox"
                  id="follow-up-checkbox"
                  checked={form.follow_up_required}
                  onChange={e => updateForm('follow_up_required', e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: 'var(--primary)' }}
                />
                <label htmlFor="follow-up-checkbox" style={{ fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>
                  Schedule a follow-up for this interaction
                </label>
              </div>
              
              {form.follow_up_required && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                >
                  <label className="form-label required">Follow-up Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={form.follow_up_date}
                    onChange={e => updateForm('follow_up_date', e.target.value)}
                    min={new Date().toISOString().slice(0, 16)}
                    style={{ borderColor: errors.follow_up_date ? 'var(--danger)' : undefined }}
                  />
                  {errors.follow_up_date && (
                    <div style={{ color: 'var(--danger)', fontSize: 12, marginTop: 4 }}>
                      {errors.follow_up_date}
                    </div>
                  )}
                </motion.div>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar - Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Rep Info */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <User size={16} color="var(--primary)" />
                <span style={{ fontWeight: 600, fontSize: 13 }}>Field Representative</span>
              </div>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Rep ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.rep_id}
                  onChange={e => updateForm('rep_id', e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Rep Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.rep_name}
                  onChange={e => updateForm('rep_name', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Submission Summary */}
          <div className="card" style={{ background: 'var(--primary-light)', border: '1px solid #BFDBFE' }}>
            <div style={{ padding: '14px 16px' }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--primary-dark)', marginBottom: 12 }}>
                📋 Submission Summary
              </div>
              {[
                { label: 'HCP', value: selectedHCP ? `Dr. ${selectedHCP.name}` : '—' },
                { label: 'Type', value: INTERACTION_TYPES.find(t => t.value === form.interaction_type)?.label || '—' },
                { label: 'Products', value: form.products_discussed.length > 0 ? `${form.products_discussed.length} selected` : 'None' },
                { label: 'Topics', value: form.topics_covered.length > 0 ? `${form.topics_covered.length} selected` : 'None' },
                { label: 'Notes', value: form.raw_notes.length > 0 ? `${form.raw_notes.length} chars` : 'Not added' },
                { label: 'Follow-up', value: form.follow_up_required ? '✓ Scheduled' : 'Not required' },
              ].map(item => (
                <div key={item.label} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  marginBottom: 6,
                  color: 'var(--gray-600)'
                }}>
                  <span style={{ color: 'var(--gray-500)' }}>{item.label}</span>
                  <span style={{ fontWeight: 500 }}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* AI Info Card */}
          <div className="card" style={{ background: '#F5F3FF', border: '1px solid #DDD6FE' }}>
            <div style={{ padding: '14px 16px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 600,
                fontSize: 13,
                color: '#6D28D9',
                marginBottom: 8
              }}>
                <Bot size={14} />
                AI Processing
              </div>
              <ul style={{
                listStyle: 'none',
                padding: 0,
                margin: 0,
                fontSize: 12,
                color: '#5B21B6'
              }}>
                {[
                  '✨ Auto-generate summary',
                  '🎯 Extract key insights',
                  '📊 Detect interaction sentiment',
                  '✅ Identify action items',
                  '🏷️ Entity extraction (drugs, conditions)',
                ].map((item, i) => (
                  <li key={i} style={{ marginBottom: 5 }}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={creating}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            {creating ? (
              <>
                <span className="spinner" />
                Processing with AI...
              </>
            ) : (
              <>
                <Save size={18} />
                Log Interaction
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}