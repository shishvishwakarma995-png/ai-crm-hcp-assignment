import React from 'react';
import { useLocation } from 'react-router-dom';
import { Search, Bell, HelpCircle, ChevronRight } from 'lucide-react';

const ROUTE_TITLES = {
  '/dashboard': { title: 'Dashboard', sub: 'Overview of your HCP engagement' },
  '/log-interaction': { title: 'Log Interaction', sub: 'Record HCP visits and touchpoints' },
  '/hcps': { title: 'HCP Directory', sub: 'Manage your Healthcare Professionals' },
  '/interactions': { title: 'Interaction History', sub: 'View all logged interactions' },
};

export default function Header() {
  const location = useLocation();
  const routeInfo = ROUTE_TITLES[location.pathname] || { title: 'PharmaCRM', sub: '' };

  return (
    <header style={{
      position: 'fixed',
      top: 0,
      left: 'var(--sidebar-width)',
      right: 0,
      height: 'var(--header-height)',
      background: 'white',
      borderBottom: '1px solid var(--gray-200)',
      display: 'flex',
      alignItems: 'center',
      padding: '0 24px',
      gap: 16,
      zIndex: 90,
      boxShadow: 'var(--shadow-sm)'
    }}>
      {/* Breadcrumb */}
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color: 'var(--gray-400)', fontSize: 12 }}>PharmaCRM</span>
          <ChevronRight size={14} color="var(--gray-300)" />
          <h1 style={{
            fontSize: 15,
            fontWeight: 600,
            color: 'var(--gray-800)'
          }}>
            {routeInfo.title}
          </h1>
        </div>
        {routeInfo.sub && (
          <p style={{
            fontSize: 12,
            color: 'var(--gray-400)',
            marginTop: 1
          }}>
            {routeInfo.sub}
          </p>
        )}
      </div>

      {/* Search */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '7px 12px',
        background: 'var(--gray-50)',
        border: '1px solid var(--gray-200)',
        borderRadius: 'var(--radius)',
        cursor: 'pointer',
        width: 220,
        color: 'var(--gray-400)',
        fontSize: 13
      }}>
        <Search size={14} />
        <span>Search HCPs...</span>
        <div style={{
          marginLeft: 'auto',
          padding: '1px 6px',
          background: 'var(--gray-200)',
          borderRadius: 4,
          fontSize: 11,
          color: 'var(--gray-500)'
        }}>
          ⌘K
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <button className="btn btn-ghost" style={{ padding: '8px', borderRadius: 8 }}>
          <HelpCircle size={18} color="var(--gray-500)" />
        </button>
        <button className="btn btn-ghost" style={{ padding: '8px', borderRadius: 8, position: 'relative' }}>
          <Bell size={18} color="var(--gray-500)" />
          <div style={{
            position: 'absolute',
            top: 6,
            right: 6,
            width: 7,
            height: 7,
            background: 'var(--danger)',
            borderRadius: '50%',
            border: '1.5px solid white'
          }} />
        </button>
      </div>
    </header>
  );
}