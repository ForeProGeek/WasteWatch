import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Bell, User as UserIcon } from 'lucide-react';

export const Topbar: React.FC = () => {
  const { user } = useAuth();

  return (
    <header className="topbar">
      <div>
        <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Waste Collection Management</h3>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          Real-time GIS monitoring & dispatch
        </p>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button
          className="btn btn-outline"
          style={{ padding: '8px', borderRadius: '50%' }}
          title="Notifications"
        >
          <Bell size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: '#e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UserIcon size={20} color="#475569" />
          </div>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 600 }}>
              {user?.firstName} {user?.lastName}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {user?.email}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
