import React, { useEffect, useState } from 'react';
import { adminApi } from '../api/admin.api';
import { HeatmapPoint } from '../types';
import { MapContainer, TileLayer, Circle, Popup } from 'react-leaflet';
import { Flame } from 'lucide-react';

export const Heatmap: React.FC = () => {
  const [points, setPoints] = useState<HeatmapPoint[]>([]);
  const [days, setDays] = useState(30);
  const [wasteType, setWasteType] = useState('');

  useEffect(() => {
    const fetchHeatmap = async () => {
      try {
        const data = await adminApi.getHeatmapData(days, wasteType || undefined);
        setPoints(data);
      } catch (err) {
        console.error('Failed to load heatmap data', err);
      }
    };
    fetchHeatmap();
  }, [days, wasteType]);

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Flame size={24} color="#ea580c" />
            <h1 style={{ fontSize: '24px', fontWeight: 700 }}>Waste Density & Hotspot Heatmap</h1>
          </div>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
            Spatial distribution of unresolved incidents weighted by hazard severity
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <select
            value={wasteType}
            onChange={(e) => setWasteType(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
          >
            <option value="">All Waste Types</option>
            <option value="HOUSEHOLD">Household</option>
            <option value="INDUSTRIAL">Industrial</option>
            <option value="ELECTRONIC">Electronic (E-Waste)</option>
            <option value="MEDICAL">Medical</option>
            <option value="CONSTRUCTION">Construction</option>
            <option value="ORGANIC">Organic</option>
            <option value="HAZARDOUS">Hazardous</option>
            <option value="OTHER">Other</option>
          </select>

          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
          >
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={90}>Last 3 Months</option>
            <option value={365}>Last 1 Year</option>
          </select>
        </div>
      </div>

      <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <span style={{ fontSize: '14px', fontWeight: 600 }}>
            Unresolved Hotspots: <strong>{points.length} active incidents</strong>
          </span>
          <div style={{ display: 'flex', gap: '12px', fontSize: '12px', alignItems: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#dc2626' }} /> Critical
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ea580c' }} /> Medium / High
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#3b82f6' }} /> Low
            </span>
          </div>
        </div>

        <div style={{ height: '620px', width: '100%' }}>
          <MapContainer
            center={[6.5244, 3.3792]}
            zoom={12}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {points.map((pt) => {
              const radius = pt.weight * 250;
              const color =
                pt.weight >= 4 ? '#dc2626' : pt.weight >= 2 ? '#ea580c' : '#3b82f6';

              return (
                <Circle
                  key={pt.id}
                  center={[pt.latitude, pt.longitude]}
                  radius={radius}
                  pathOptions={{
                    fillColor: color,
                    color: color,
                    weight: 1,
                    fillOpacity: 0.35,
                  }}
                >
                  <Popup>
                    <div style={{ fontSize: '12px', lineHeight: 1.5 }}>
                      <div><strong>Category:</strong> {pt.wasteType}</div>
                      <div><strong>Status:</strong> {pt.status}</div>
                      <div><strong>Intensity Weight:</strong> {pt.weight}/5</div>
                    </div>
                  </Popup>
                </Circle>
              );
            })}
          </MapContainer>
        </div>
      </div>
    </>
  );
};
