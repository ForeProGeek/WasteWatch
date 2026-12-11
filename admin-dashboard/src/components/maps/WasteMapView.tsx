import React from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { WasteReport, WasteSeverity } from '../../types';

interface WasteMapViewProps {
  reports: WasteReport[];
  center?: [number, number];
  zoom?: number;
  onAssign?: (report: WasteReport) => void;
}

const severityColorMap: Record<WasteSeverity, string> = {
  LOW: '#64748b',
  MEDIUM: '#0284c7',
  HIGH: '#ea580c',
  CRITICAL: '#dc2626',
};

export const WasteMapView: React.FC<WasteMapViewProps> = ({
  reports,
  center = [6.5244, 3.3792], // Default Lagos coordinates
  zoom = 12,
  onAssign,
}) => {
  return (
    <div className="map-container">
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {reports.map((report) => (
          <CircleMarker
            key={report.id}
            center={[report.latitude, report.longitude]}
            radius={report.severity === 'CRITICAL' ? 12 : 9}
            pathOptions={{
              fillColor: severityColorMap[report.severity] || '#10b981',
              color: '#ffffff',
              weight: 2,
              fillOpacity: 0.85,
            }}
          >
            <Popup>
              <div style={{ maxWidth: '240px', padding: '4px' }}>
                {report.imageUrls && report.imageUrls[0] && (
                  <img
                    src={report.imageUrls[0]}
                    alt={report.title}
                    style={{
                      width: '100%',
                      height: '110px',
                      objectFit: 'cover',
                      borderRadius: '6px',
                      marginBottom: '8px',
                    }}
                  />
                )}
                <h4 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>
                  {report.title}
                </h4>
                <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>
                  {report.address || `${report.latitude.toFixed(4)}, ${report.longitude.toFixed(4)}`}
                </p>
                <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                  <span className={`badge badge-${report.status.toLowerCase()}`}>
                    {report.status}
                  </span>
                  <span className={`badge badge-${report.severity.toLowerCase()}`}>
                    {report.severity}
                  </span>
                </div>
                {onAssign && (report.status === 'PENDING' || report.status === 'VERIFIED') && (
                  <button
                    onClick={() => onAssign(report)}
                    className="btn btn-primary"
                    style={{ width: '100%', padding: '6px 12px', fontSize: '12px' }}
                  >
                    Dispatch Collector
                  </button>
                )}
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
};
