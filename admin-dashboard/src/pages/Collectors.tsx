import React, { useEffect, useState } from 'react';
import { adminApi } from '../api/admin.api';
import { Collector } from '../types';
import { Truck, CheckCircle } from 'lucide-react';

export const Collectors: React.FC = () => {
  const [collectors, setCollectors] = useState<Collector[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .getCollectors()
      .then((data) => setCollectors(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 700 }}>Waste Collectors Fleet</h1>
        <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
          Active field agents, truck assignments, and current clearance workloads
        </p>
      </div>

      <div className="stat-grid">
        <div className="card">
          <div className="stat-card-title">Total Active Fleet</div>
          <div className="stat-card-value">{collectors.length}</div>
        </div>
        <div className="card">
          <div className="stat-card-title">Tasks in Field</div>
          <div className="stat-card-value" style={{ color: '#2563eb' }}>
            {collectors.reduce((acc, c) => acc + c.activeTasksCount, 0)}
          </div>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center' }}>Loading collectors...</div>
        ) : (
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Collector Name</th>
                  <th>Contact Email</th>
                  <th>Phone Number</th>
                  <th>Active Assigned Tasks</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {collectors.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Truck size={18} color="#10b981" />
                      </div>
                      {c.name}
                    </td>
                    <td>{c.email}</td>
                    <td>{c.phone || 'N/A'}</td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          background: c.activeTasksCount > 0 ? '#dbeafe' : '#f1f5f9',
                          color: c.activeTasksCount > 0 ? '#1e40af' : '#475569',
                        }}
                      >
                        {c.activeTasksCount} active tasks
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-resolved" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle size={12} /> Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
};
