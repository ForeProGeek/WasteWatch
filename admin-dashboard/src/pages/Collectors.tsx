import React, { useEffect, useState } from 'react';
import { adminApi } from '../api/admin.api';
import { Collector } from '../types';
import { Truck, CheckCircle, UserPlus, X, Ban } from 'lucide-react';

export const Collectors: React.FC = () => {
  const [collectors, setCollectors] = useState<Collector[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadCollectors = () => {
    setLoading(true);
    adminApi
      .getCollectors()
      .then((data) => setCollectors(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCollectors();
  }, []);

  const handleCreateCollector = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password) {
      setFormError('First name, last name, email, and password are required.');
      return;
    }

    try {
      setSubmitting(true);
      await adminApi.createCollector({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
      });
      setShowAddModal(false);
      setFirstName('');
      setLastName('');
      setEmail('');
      setPhone('');
      setPassword('');
      loadCollectors();
    } catch (err: any) {
      setFormError(
        err?.response?.data?.errors?.[0]?.message ||
          err?.response?.data?.message ||
          'Failed to create collector account.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (collector: Collector) => {
    const nextState = collector.isActive === false;
    try {
      await adminApi.toggleUserStatus(collector.id, nextState);
      loadCollectors();
    } catch (err) {
      console.error('Failed to update collector status', err);
    }
  };

  const activeCount = collectors.filter((c) => c.isActive !== false).length;

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700 }}>Waste Collectors Fleet</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
            Manage field collector accounts, active workloads, and clearance completions
          </p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="btn btn-primary">
          <UserPlus size={16} /> Provision Collector
        </button>
      </div>

      <div className="stat-grid">
        <div className="card">
          <div className="stat-card-title">Active Collectors</div>
          <div className="stat-card-value">{activeCount}</div>
        </div>
        <div className="card">
          <div className="stat-card-title">Tasks in Field</div>
          <div className="stat-card-value" style={{ color: '#2563eb' }}>
            {collectors.reduce((acc, c) => acc + c.activeTasksCount, 0)}
          </div>
        </div>
        <div className="card">
          <div className="stat-card-title">Total Clearances Completed</div>
          <div className="stat-card-value" style={{ color: '#047857' }}>
            {collectors.reduce((acc, c) => acc + (c.completedTasksCount || 0), 0)}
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
                  <th>Active Tasks</th>
                  <th>Completed</th>
                  <th>Status</th>
                  <th>Access</th>
                </tr>
              </thead>
              <tbody>
                {collectors.map((c) => {
                  const isActive = c.isActive !== false;
                  return (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            background: isActive ? '#ecfdf5' : '#f1f5f9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Truck size={18} color={isActive ? '#10b981' : '#94a3b8'} />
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
                          {c.activeTasksCount} active
                        </span>
                      </td>
                      <td style={{ fontWeight: 600, color: '#047857' }}>
                        {c.completedTasksCount ?? 0}
                      </td>
                      <td>
                        {isActive ? (
                          <span className="badge badge-resolved" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <CheckCircle size={12} /> Active
                          </span>
                        ) : (
                          <span className="badge badge-rejected" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Ban size={12} /> Suspended
                          </span>
                        )}
                      </td>
                      <td>
                        <button
                          onClick={() => handleToggleStatus(c)}
                          className={isActive ? 'btn btn-danger' : 'btn btn-outline'}
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          {isActive ? 'Suspend' : 'Reactivate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Provision New Collector</h3>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} color="#64748b" />
              </button>
            </div>

            {formError && (
              <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '10px', borderRadius: '8px', fontSize: '13px', marginBottom: '14px' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateCollector} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>First Name</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Phone Number (Optional)</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+2348012345678"
                  style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Temporary Password (min 8 chars, upper, lower, number)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" onClick={() => setShowAddModal(false)} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Creating...' : 'Create Collector'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
