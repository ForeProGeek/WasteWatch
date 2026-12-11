import React, { useEffect, useState } from 'react';
import { adminApi } from '../api/admin.api';
import { AnalyticsSummary } from '../types';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

export const Analytics: React.FC = () => {
  const [data, setData] = useState<AnalyticsSummary | null>(null);

  useEffect(() => {
    adminApi.getAnalytics().then(setData).catch(console.error);
  }, []);

  if (!data) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading analytics...</div>;
  }

  const total = data.summary.totalReports || 0;
  const resolved = data.summary.resolvedReports || 0;
  const collected = data.summary.collectedReports || 0;
  const resolutionRate = total > 0 ? Math.round(((resolved + collected) / total) * 100) : 0;

  const categoryLabels = Object.keys(data.reportsByWasteType);
  const categoryValues = Object.values(data.reportsByWasteType);

  const categoryChartData = {
    labels: categoryLabels,
    datasets: [
      {
        label: 'Reports by Category',
        data: categoryValues,
        backgroundColor: [
          '#10b981',
          '#3b82f6',
          '#f59e0b',
          '#ef4444',
          '#8b5cf6',
          '#ec4899',
          '#06b6d4',
          '#64748b',
        ],
      },
    ],
  };

  const severityLabels = Object.keys(data.reportsBySeverity);
  const severityValues = Object.values(data.reportsBySeverity);

  const severityChartData = {
    labels: severityLabels,
    datasets: [
      {
        label: 'Incident Severity Count',
        data: severityValues,
        backgroundColor: ['#64748b', '#0284c7', '#ea580c', '#dc2626'],
      },
    ],
  };

  return (
    <>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 700 }}>Analytics & Environmental Reports</h1>
        <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
          Breakdown of waste streams, hazard severities, and municipal clearance performance
        </p>
      </div>

      <div className="stat-grid">
        <div className="card">
          <div className="stat-card-title">Clearance Rate</div>
          <div className="stat-card-value" style={{ color: '#047857' }}>{resolutionRate}%</div>
        </div>
        <div className="card">
          <div className="stat-card-title">Awaiting Admin Sign-Off</div>
          <div className="stat-card-value" style={{ color: '#0f766e' }}>{collected}</div>
        </div>
        <div className="card">
          <div className="stat-card-title">Registered Citizens</div>
          <div className="stat-card-value">{data.summary.totalCitizens}</div>
        </div>
        <div className="card">
          <div className="stat-card-title">Active Field Fleet</div>
          <div className="stat-card-value">{data.summary.totalCollectors}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
        <div className="card">
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '20px' }}>
            Waste Streams by Category
          </h3>
          {categoryLabels.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
              No report data available yet.
            </div>
          ) : (
            <div style={{ maxHeight: '320px', display: 'flex', justifyContent: 'center' }}>
              <Doughnut data={categoryChartData} />
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '20px' }}>
            Report Severity Breakdown
          </h3>
          {severityLabels.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
              No severity data available yet.
            </div>
          ) : (
            <div style={{ height: '320px' }}>
              <Bar data={severityChartData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          )}
        </div>
      </div>
    </>
  );
};
