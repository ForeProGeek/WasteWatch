import React, { useEffect, useState } from 'react';
import { adminApi } from '../api/admin.api';
import { WasteReport } from '../types';
import { AssignCollectorModal } from '../components/reports/AssignCollectorModal';
import { Filter, Eye, Truck } from 'lucide-react';

export const Reports: React.FC = () => {
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [wasteTypeFilter, setWasteTypeFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [selectedReportForDispatch, setSelectedReportForDispatch] = useState<WasteReport | null>(null);
  const [selectedReportDetail, setSelectedReportDetail] = useState<WasteReport | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getReports({
        status: statusFilter || undefined,
        wasteType: wasteTypeFilter || undefined,
        severity: severityFilter || undefined,
        limit: 50,
      });
      setReports(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [statusFilter, wasteTypeFilter, severityFilter]);

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700 }}>Waste Incident Reports</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
            Search, filter, inspect photographic evidence, and dispatch collectors
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: '16px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#64748b' }}>
            <Filter size={16} />
            <span style={{ fontSize: '13px', fontWeight: 600 }}>Filter By:</span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <select
            value={wasteTypeFilter}
            onChange={(e) => setWasteTypeFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
          >
            <option value="">All Waste Types</option>
            <option value="HOUSEHOLD">Household</option>
            <option value="INDUSTRIAL">Industrial</option>
            <option value="ELECTRONIC">Electronic (E-Waste)</option>
            <option value="MEDICAL">Medical</option>
            <option value="CONSTRUCTION">Construction Debris</option>
            <option value="ORGANIC">Organic Food Waste</option>
            <option value="HAZARDOUS">Hazardous</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
          >
            <option value="">All Severities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>

          {(statusFilter || wasteTypeFilter || severityFilter) && (
            <button
              onClick={() => {
                setStatusFilter('');
                setWasteTypeFilter('');
                setSeverityFilter('');
              }}
              className="btn btn-outline"
              style={{ padding: '6px 12px', fontSize: '12px' }}
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Reports Table */}
      <div className="card">
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center' }}>Loading reports...</div>
        ) : reports.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
            No waste reports matching your filters.
          </div>
        ) : (
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Title & Address</th>
                  <th>Category</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Reported Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.id}>
                    <td>
                      {report.imageUrls && report.imageUrls[0] ? (
                        <img
                          src={report.imageUrls[0]}
                          alt={report.title}
                          style={{ width: '48px', height: '48px', borderRadius: '6px', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{ width: '48px', height: '48px', borderRadius: '6px', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', color: '#94a3b8' }}>
                          No img
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{report.title}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>
                        📍 {report.address || `${report.latitude.toFixed(4)}, ${report.longitude.toFixed(4)}`}
                      </div>
                    </td>
                    <td>{report.wasteType}</td>
                    <td>
                      <span className={`badge badge-${report.severity.toLowerCase()}`}>
                        {report.severity}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${report.status.toLowerCase()}`}>
                        {report.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '13px', color: '#64748b' }}>
                      {new Date(report.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => setSelectedReportDetail(report)}
                          className="btn btn-outline"
                          style={{ padding: '6px 10px', fontSize: '12px' }}
                          title="View Details"
                        >
                          <Eye size={14} />
                        </button>
                        {report.status === 'PENDING' && (
                          <button
                            onClick={() => setSelectedReportForDispatch(report)}
                            className="btn btn-primary"
                            style={{ padding: '6px 10px', fontSize: '12px' }}
                            title="Dispatch Collector"
                          >
                            <Truck size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedReportDetail && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '650px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '12px' }}>
              {selectedReportDetail.title}
            </h3>
            {selectedReportDetail.imageUrls && selectedReportDetail.imageUrls.length > 0 && (
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '16px' }}>
                {selectedReportDetail.imageUrls.map((url, i) => (
                  <img
                    key={i}
                    src={url}
                    alt="Evidence"
                    style={{ width: '180px', height: '140px', objectFit: 'cover', borderRadius: '8px' }}
                  />
                ))}
              </div>
            )}
            <p style={{ fontSize: '14px', marginBottom: '16px', lineHeight: 1.6 }}>
              {selectedReportDetail.description}
            </p>
            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div><strong>Address:</strong> {selectedReportDetail.address || 'GPS Coordinates'}</div>
              <div><strong>Coordinates:</strong> {selectedReportDetail.latitude}, {selectedReportDetail.longitude}</div>
              <div><strong>Category:</strong> {selectedReportDetail.wasteType}</div>
              <div><strong>Severity:</strong> {selectedReportDetail.severity}</div>
              <div><strong>Reporter:</strong> {selectedReportDetail.reporter?.firstName} {selectedReportDetail.reporter?.lastName} ({selectedReportDetail.reporter?.email})</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button onClick={() => setSelectedReportDetail(null)} className="btn btn-outline">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dispatch Modal */}
      {selectedReportForDispatch && (
        <AssignCollectorModal
          report={selectedReportForDispatch}
          onClose={() => setSelectedReportForDispatch(null)}
          onAssigned={() => {
            fetchReports();
          }}
        />
      )}
    </>
  );
};
