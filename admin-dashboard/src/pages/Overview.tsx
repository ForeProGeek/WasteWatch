import React, { useEffect, useState } from 'react';
import { adminApi } from '../api/admin.api';
import { AnalyticsSummary, WasteReport } from '../types';
import { WasteMapView } from '../components/maps/WasteMapView';
import { AssignCollectorModal } from '../components/reports/AssignCollectorModal';
import { FileText, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';

export const Overview: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [recentReports, setRecentReports] = useState<WasteReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<WasteReport | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [analyticsData, reportsRes] = await Promise.all([
        adminApi.getAnalytics(),
        adminApi.getReports({ limit: 10 }),
      ]);
      setAnalytics(analyticsData);
      setRecentReports(reportsRes.data || []);
    } catch (err) {
      console.error('Failed to load overview data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading && !analytics) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading dashboard metrics...</div>;
  }

  const s = analytics?.summary;

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700 }}>Municipal Overview</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
            Live status of citizen reports and field collector dispatches
          </p>
        </div>
        <button onClick={fetchData} className="btn btn-outline">
          Refresh Data
        </button>
      </div>

      {/* KPI Stat Cards */}
      <div className="stat-grid">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-card-title">Total Reports</span>
            <FileText size={18} color="#64748b" />
          </div>
          <div className="stat-card-value">{s?.totalReports ?? 0}</div>
          <span style={{ fontSize: '12px', color: '#10b981', marginTop: '6px', display: 'block' }}>
            +{s?.reportsToday ?? 0} reported today
          </span>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-card-title">Pending Action</span>
            <AlertTriangle size={18} color="#f59e0b" />
          </div>
          <div className="stat-card-value" style={{ color: '#b45309' }}>
            {s?.pendingReports ?? 0}
          </div>
          <span style={{ fontSize: '12px', color: '#64748b', marginTop: '6px', display: 'block' }}>
            Awaiting truck assignment
          </span>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-card-title">In Progress</span>
            <Clock size={18} color="#3b82f6" />
          </div>
          <div className="stat-card-value" style={{ color: '#1d4ed8' }}>
            {(s?.assignedReports ?? 0) + (s?.inProgressReports ?? 0)}
          </div>
          <span style={{ fontSize: '12px', color: '#64748b', marginTop: '6px', display: 'block' }}>
            Collectors currently en-route
          </span>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-card-title">Resolved Waste</span>
            <CheckCircle2 size={18} color="#10b981" />
          </div>
          <div className="stat-card-value" style={{ color: '#047857' }}>
            {s?.resolvedReports ?? 0}
          </div>
          <span style={{ fontSize: '12px', color: '#10b981', marginTop: '6px', display: 'block' }}>
            {(s?.collectedReports ?? 0) > 0
              ? `${s?.collectedReports} collected awaiting sign-off`
              : 'Cleared & verified'}
          </span>
        </div>
      </div>

      {/* Live Map Preview */}
      <div className="card">
        <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>
          Live Waste Hotspot Map
        </h3>
        <WasteMapView
          reports={recentReports}
          onAssign={(report) => setSelectedReport(report)}
        />
      </div>

      {/* Recent Reports Table */}
      <div className="card">
        <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>
          Recent Waste Incidents
        </h3>
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Severity</th>
                <th>Location</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {recentReports.map((report) => (
                <tr key={report.id}>
                  <td style={{ fontWeight: 600 }}>{report.title}</td>
                  <td>{report.wasteType}</td>
                  <td>
                    <span className={`badge badge-${report.severity.toLowerCase()}`}>
                      {report.severity}
                    </span>
                  </td>
                  <td>{report.address || `${report.latitude.toFixed(4)}, ${report.longitude.toFixed(4)}`}</td>
                  <td>
                    <span className={`badge badge-${report.status.toLowerCase()}`}>
                      {report.status}
                    </span>
                  </td>
                  <td>
                    {(report.status === 'PENDING' || report.status === 'VERIFIED') ? (
                      <button
                        onClick={() => setSelectedReport(report)}
                        className="btn btn-primary"
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                      >
                        Dispatch
                      </button>
                    ) : (
                      <span style={{ fontSize: '12px', color: '#64748b' }}>{report.status}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dispatch Modal */}
      {selectedReport && (
        <AssignCollectorModal
          report={selectedReport}
          onClose={() => setSelectedReport(null)}
          onAssigned={() => {
            fetchData();
          }}
        />
      )}
    </>
  );
};
