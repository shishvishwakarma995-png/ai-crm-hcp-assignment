import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquarePlus,
  Users,
  FileText,
  Pill,
  Bot,
  Activity,
  Bell,
  Settings
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/log-interaction', icon: MessageSquarePlus, label: 'Log Interaction' },
  { path: '/hcps', icon: Users, label: 'HCP Directory' },
  { path: '/interactions', icon: FileText, label: 'Interactions' },
];

const BOTTOM_ITEMS = [
  { path: '/notifications', icon: Bell, label: 'Notifications' },
  { path: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar() {
  return (
    <aside style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: 'var(--sidebar-width)',
      height: '100vh',
      background: 'var(--sidebar-bg)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 100,
      borderRight: '1px solid rgba(255,255,255,0.05)'
    }}>
      {/* Logo */}
      <div style={{
        padding: '20px 16px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px'
      }}>
        <div style={{
          width: 36,
          height: 36,
          background: 'linear-gradient(135deg, #2563EB, #7C3AED)',
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Pill size={20} color="white" />
        </div>
        <div>
          <div style={{
            color: 'white',
            fontWeight: 700,
            fontSize: 15,
            letterSpacing: '-0.3px'
          }}>PharmaCRM</div>
          <div style={{
            color: 'rgba(255,255,255,0.4)',
            fontSize: 11
          }}>HCP Module</div>
        </div>
      </div>

      {/* AI Badge */}
      <div style={{ padding: '12px 16px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 12px',
          background: 'rgba(37, 99, 235, 0.15)',
          borderRadius: 8,
          border: '1px solid rgba(37, 99, 235, 0.2)'
        }}>
          <div style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: '#10B981',
            animation: 'pulse 2s infinite'
          }} />
          <span style={{
            color: 'rgba(255,255,255,0.7)',
            fontSize: 12,
            fontWeight: 500
          }}>
            ARIA AI • gemma2-9b-it
          </span>
          <Bot size={14} color="#2563EB" style={{ marginLeft: 'auto' }} />
        </div>
      </div>

      {/* Nav Label */}
      <div style={{
        padding: '8px 16px 4px',
        color: 'rgba(255,255,255,0.3)',
        fontSize: 11,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.8px'
      }}>
        Navigation
      </div>

      {/* Main Nav */}
      <nav style={{ flex: 1, padding: '4px 8px', overflowY: 'auto' }}>
        {NAV_ITEMS.map(({ path, icon: Icon, label }) => (
          <NavLink
            key={path}
            to={path}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 8,
              margin: '2px 0',
              color: isActive ? 'white' : 'rgba(255,255,255,0.5)',
              background: isActive
                ? 'rgba(37, 99, 235, 0.2)'
                : 'transparent',
              textDecoration: 'none',
              fontWeight: isActive ? 600 : 400,
              fontSize: 14,
              transition: 'all 0.15s ease',
              borderLeft: isActive
                ? '2px solid #2563EB'
                : '2px solid transparent',
            })}
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Divider */}
      <div style={{
        height: '1px',
        background: 'rgba(255,255,255,0.06)',
        margin: '0 16px'
      }} />

      {/* Bottom Nav */}
      <div style={{ padding: '8px 8px' }}>
        {BOTTOM_ITEMS.map(({ path, icon: Icon, label }) => (
          <div
            key={path}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 12px',
              borderRadius: 8,
              color: 'rgba(255,255,255,0.4)',
              cursor: 'pointer',
              fontSize: 14,
              transition: 'all 0.15s ease',
            }}
          >
            <Icon size={16} />
            {label}
          </div>
        ))}
      </div>

      {/* User Footer */}
      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        display: 'flex',
        alignItems: 'center',
        gap: 10
      }}>
        <div style={{
          width: 32,
          height: 32,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #2563EB, #7C3AED)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 700,
          fontSize: 13
        }}>
          SR
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ color: 'white', fontSize: 13, fontWeight: 500 }}>
            Sales Rep
          </div>
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11 }}>
            rep_001
          </div>
        </div>
        <Activity size={14} color="rgba(255,255,255,0.3)" />
      </div>
    </aside>
  );
}