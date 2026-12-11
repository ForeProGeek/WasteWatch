import React, { useEffect, useState, useMemo } from 'react';
import { adminApi } from '../api/admin.api';
import { WasteReport } from '../types';
import { AssignCollectorModal } from '../components/reports/AssignCollectorModal';
import { Filter, Eye, Truck, MapPin, CheckCircle2, XCircle, Search } from 'lucide-react';

export const Reports: React.FC = () => {
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [wasteTypeFilter, setWasteTypeFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [selectedReportForDispatch, setSelectedReportForDispatch] = useState<WasteReport | null>(null);
  const [selectedReportDetail, setSelectedReportDetail] = useState<WasteReport | null>(null);
  const [actionNote, setActionNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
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

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        (r.address && r.address.toLowerCase().includes(q)) ||
        r.wasteType.toLowerCase().includes(q)
    );
  }, [reports, searchQuery]);

  const handleStatusAction = async (
    report: WasteReport,
    newStatus: 'VERIFIED' | 'RESOLVED' | 'REJECTED'
  ) => {
    if (newStatus === 'REJECTED' && !actionNote.trim()) {
      setActionError('Please enter a rejection reason before rejecting a report.');
      return;
    }

    try {
      setActionLoading(true);
      setActionError('');
      await adminApi.updateReportStatus(report.id, newStatus, actionNote.trim() || undefined);
      setActionNote('');
      setSelectedReportDetail(null);
      await fetchReports();
    } catch (err: any) {
      setActionError(err?.response?.data?.message || 'Failed to update report status.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700 }}>Waste Incident Reports</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
            Filter incidents, verify evidence, dispatch collectors, and confirm clearance
          </p>
        </div>
        <button onClick={fetchReports} className="btn btn-outline">
          Refresh
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: '16px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '300px' }}>
            <Search
              size={15}
              color="#64748b"
              style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or street..."
              style={{
                width: '100%',
                padding: '8px 12px 8px 32px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '13px',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#64748b' }}>
            <Filter size={16} />
            <span style={{ fontSize: '13px', fontWeight: 600 }}>Filters:</span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="VERIFIED">Verified</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COLLECTED">Collected (Awaiting Sign-Off)</option>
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
            <option value="OTHER">Other</option>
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

          {(searchQuery || statusFilter || wasteTypeFilter || severityFilter) && (
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('');
                setWasteTypeFilter('');
                setSeverityFilter('');
              }}
              className="btn btn-outline"
              style={{ padding: '6px 12px', fontSize: '12px' }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Reports Table */}
      <div className="card">
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center' }}>Loading reports...</div>
        ) : filteredReports.length === 0 ? (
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
                {filteredReports.map((report) => (
                  <tr key={report.id}>
                    <td>
                      {report.imageUrls && report.imageUrls[0] ? (
                        <img
                          src={report.imageUrls[0]}
                          alt={report.title}
                          style={{ width: '48px', height: '48px', borderRadius: '6px', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '6px',
                            background: '#f1f5f9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '10px',
                            color: '#94a3b8',
                          }}
                        >
                          No img
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{report.title}</div>
                      <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <MapPin size={12} />
                        <span>{report.address || `${report.latitude.toFixed(4)}, ${report.longitude.toFixed(4)}`}</span>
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
                          onClick={() => {
                            setActionNote('');
                            setActionError('');
                            setSelectedReportDetail(report);
                          }}
                          className="btn btn-outline"
                          style={{ padding: '6px 10px', fontSize: '12px' }}
                          title="Inspect Details & Verify"
                        >
                          <Eye size={14} />
                        </button>
                        {(report.status === 'PENDING' || report.status === 'VERIFIED') && (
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

      {/* Detail & Verification Modal */}
      {selectedReportDetail && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '680px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700 }}>{selectedReportDetail.title}</h3>
              <span className={`badge badge-${selectedReportDetail.status.toLowerCase()}`}>
                {selectedReportDetail.status}
              </span>
            </div>

            {selectedReportDetail.imageUrls && selectedReportDetail.imageUrls.length > 0 && (
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#64748b', marginBottom: '6px' }}>
                  Citizen Evidence
                </div>
                <div style={{ display: 'flex', gap: '8px', overflowX: 'auto' }}>
                  {selectedReportDetail.imageUrls.map((url, i) => (
                    <img
                      key={i}
                      src={url}
                      alt="Reported waste evidence"
                      style={{ width: '180px', height: '140px', objectFit: 'cover', borderRadius: '8px' }}
                    />
                  ))}
                </div>
              </div>
            )}

            {selectedReportDetail.tasks?.[0]?.proofImageUrls &&
              selectedReportDetail.tasks[0].proofImageUrls.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#047857', marginBottom: '6px' }}>
                    Collector After-Cleanup Proof
                  </div>
                  <div style={{ display: 'flex', gap: '8px', overflowX: 'auto' }}>
                    {selectedReportDetail.tasks[0].proofImageUrls.map((url, i) => (
                      <img
                        key={i}
                        src={url}
                        alt="Cleanup proof"
                        style={{ width: '180px', height: '140px', objectFit: 'cover', borderRadius: '8px', border: '2px solid #10b981' }}
                      />
                    ))}
                  </div>
                </div>
              )}

            <p style={{ fontSize: '14px', marginBottom: '16px', lineHeight: 1.6 }}>
              {selectedReportDetail.description}
            </p>

            <div
              style={{
                background: '#f8fafc',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '13px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                marginBottom: '16px',
              }}
            >
              <div><strong>Address:</strong> {selectedReportDetail.address || 'GPS Coordinates'}</div>
              <div><strong>Coordinates:</strong> {selectedReportDetail.latitude}, {selectedReportDetail.longitude}</div>
              <div><strong>Category:</strong> {selectedReportDetail.wasteType}</div>
              <div><strong>Severity:</strong> {selectedReportDetail.severity}</div>
              <div>
                <strong>Reporter:</strong> {selectedReportDetail.reporter?.firstName}{' '}
                {selectedReportDetail.reporter?.lastName} ({selectedReportDetail.reporter?.email})
              </div>
              {selectedReportDetail.tasks?.[0]?.collector && (
                <div>
                  <strong>Assigned Collector:</strong>{' '}
                  {selectedReportDetail.tasks[0].collector.firstName}{' '}
                  {selectedReportDetail.tasks[0].collector.lastName} ({selectedReportDetail.tasks[0].status})
                </div>
              )}
              {selectedReportDetail.rejectionReason && (
                <div style={{ color: '#b91c1c' }}>
                  <strong>Rejection Reason:</strong> {selectedReportDetail.rejectionReason}
                </div>
              )}
            </div>

            {actionError && (
              <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '10px', borderRadius: '8px', fontSize: '13px', marginBottom: '12px' }}>
                {actionError}
              </div>
            )}

            {!['RESOLVED', 'REJECTED'].includes(selectedReportDetail.status) && (
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  Review Note / Rejection Reason
                </label>
                <input
                  type="text"
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  placeholder="Optional admin note, or required reason if rejecting..."
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {selectedReportDetail.status === 'PENDING' && (
                  <button
                    disabled={actionLoading}
                    onClick={() => handleStatusAction(selectedReportDetail, 'VERIFIED')}
                    className="btn btn-outline"
                  >
                    <CheckCircle2 size={15} /> Verify
                  </button>
                )}

                {(selectedReportDetail.status === 'PENDING' || selectedReportDetail.status === 'VERIFIED') && (
                  <button
                    disabled={actionLoading}
                    onClick={() => {
                      const target = selectedReportDetail;
                      setSelectedReportDetail(null);
                      setSelectedReportForDispatch(target);
                    }}
                    className="btn btn-primary"
                  >
                    <Truck size={15} /> Dispatch Collector
                  </button>
                )}

                {selectedReportDetail.status === 'COLLECTED' && (
                  <button
                    disabled={actionLoading}
                    onClick={() => handleStatusAction(selectedReportDetail, 'RESOLVED')}
                    className="btn btn-primary"
                  >
                    <CheckCircle2 size={15} /> Approve & Mark Resolved
                  </button>
                )}

                {!['RESOLVED', 'REJECTED'].includes(selectedReportDetail.status) && (
                  <button
                    disabled={actionLoading}
                    onClick={() => handleStatusAction(selectedReportDetail, 'REJECTED')}
                    className="btn btn-danger"
                  >
                    <XCircle size={15} /> Reject
                  </button>
                )}
              </div>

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
