import React, { useState, useEffect } from 'react';
import { Collector, WasteReport } from '../../types';
import { adminApi } from '../../api/admin.api';
import { X, Truck, MapPin } from 'lucide-react';

interface AssignCollectorModalProps {
  report: WasteReport | null;
  onClose: () => void;
  onAssigned: () => void;
}

export const AssignCollectorModal: React.FC<AssignCollectorModalProps> = ({
  report,
  onClose,
  onAssigned,
}) => {
  const [collectors, setCollectors] = useState<Collector[]>([]);
  const [selectedCollectorId, setSelectedCollectorId] = useState('');
  const [priority, setPriority] = useState(2);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (report) {
      adminApi
        .getCollectors()
        .then((data) => {
          const active = data.filter((c) => c.isActive !== false);
          setCollectors(active);
          if (active.length > 0) setSelectedCollectorId(active[0].id);
        })
        .catch(() => setError('Failed to load active collectors.'));
    }
  }, [report]);

  if (!report) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCollectorId) {
      setError('Please select a collector.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      await adminApi.assignReport(report.id, selectedCollectorId, priority, notes);
      onAssigned();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to dispatch collector. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Truck size={20} color="#10b981" />
            <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Dispatch Collection Truck</h3>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={20} color="#64748b" />
          </button>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '13px' }}>
            {error}
          </div>
        )}

        <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', marginBottom: '20px' }}>
          <div style={{ fontSize: '14px', fontWeight: 600 }}>{report.title}</div>
          <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
            <MapPin size={12} />
            <span>{report.address || 'GPS Coordinate Pin'}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
              Assign to Collector:
            </label>
            <select
              value={selectedCollectorId}
              onChange={(e) => setSelectedCollectorId(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            >
              {collectors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.activeTasksCount} active tasks)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
              Priority:
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value))}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            >
              <option value={1}>1 - Low Priority</option>
              <option value={2}>2 - Standard Priority</option>
              <option value={3}>3 - High Priority</option>
              <option value={4}>4 - Urgent / Critical Hazard</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
              Dispatch Instructions / Notes:
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Bring hazardous waste gloves and heavy machinery..."
              rows={3}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={onClose} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary">
              {isSubmitting ? 'Dispatching...' : 'Confirm Dispatch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
