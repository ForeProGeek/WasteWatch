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

  // Category chart data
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
          '#64748b',
        ],
      },
    ],
  };

  // Severity chart data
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
          Breakdown of waste streams, hazard severities, and municipal resolution efficiency
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
        <div className="card">
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '20px' }}>
            Waste Streams by Category
          </h3>
          <div style={{ maxHeight: '320px', display: 'flex', justifyContent: 'center' }}>
            <Doughnut data={categoryChartData} />
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '20px' }}>
            Report Severity Breakdown
          </h3>
          <div style={{ maxHeight: '320px' }}>
            <Bar data={severityChartData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>
      </div>
    </>
  );
};
