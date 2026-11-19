import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  MapPin,
  Users,
  BarChart3,
  LogOut,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { logout } = useAuth();

  const navLinks = [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    { to: '/reports', label: 'Waste Reports', icon: FileText },
    { to: '/heatmap', label: 'Hotspot Heatmap', icon: MapPin },
    { to: '/collectors', label: 'Collectors Fleet', icon: Users },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div style={{ background: '#ecfdf5', padding: '8px', borderRadius: '8px' }}>
          <Trash2 size={24} color="#10b981" />
        </div>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 700 }}>WasteWatch</h2>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Admin Panel</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navLinks.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div style={{ padding: '20px 16px', borderTop: '1px solid var(--border)' }}>
        <button
          onClick={logout}
          className="btn btn-outline"
          style={{ width: '100%', justifyContent: 'center', color: 'var(--danger)' }}
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </aside>
  );
};
