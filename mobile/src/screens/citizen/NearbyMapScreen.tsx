import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { locationService } from '../../services/location.service';
import { reportsApi } from '../../api/reports.api';
import { WasteReport } from '../../types';
import { colors } from '../../theme/colors';

export const NearbyMapScreen = () => {
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const loadNearby = async () => {
    try {
      setLoading(true);
      const loc = await locationService.getCurrentLocation();
      setCoords({ lat: loc.latitude, lng: loc.longitude });
      const data = await reportsApi.getNearbyReports(loc.latitude, loc.longitude, 10);
      setReports(data);
    } catch (err: any) {
      console.warn('Failed to load nearby reports', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNearby();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Nearby Waste Spots</Text>
        <Text style={styles.subtitle}>
          {coords ? `Within 10km of your GPS location` : 'Locating your device...'}
        </Text>
        <TouchableOpacity style={styles.refreshBtn} onPress={loadNearby}>
          <Text style={styles.refreshBtnText}>🔄 Refresh Nearby</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ marginTop: 12, color: colors.textSecondary }}>
            Finding waste reports near you...
          </Text>
        </View>
      ) : reports.length === 0 ? (
        <View style={styles.center}>
          <Text style={{ fontSize: 32, marginBottom: 8 }}>🎉</Text>
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
            No waste dumping found nearby!
          </Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4 }}>
            Your neighborhood appears clean.
          </Text>
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View style={styles.reportCard}>
              {item.imageUrls && item.imageUrls[0] ? (
                <Image source={{ uri: item.imageUrls[0] }} style={styles.cardImage} />
              ) : null}
              <View style={styles.cardContent}>
                <View style={styles.badgeRow}>
                  <Text style={styles.categoryBadge}>{item.wasteType}</Text>
                  <Text style={[styles.statusBadge, styles[`status_${item.status.toLowerCase()}` as keyof typeof styles]]}>
                    {item.status}
                  </Text>
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardAddress}>📍 {item.address || `${item.latitude.toFixed(4)}, ${item.longitude.toFixed(4)}`}</Text>
                {item.distanceMeters !== undefined ? (
                  <Text style={styles.distanceText}>
                    📏 Approx {(item.distanceMeters / 1000).toFixed(1)} km away
                  </Text>
                ) : null}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 16, backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.border },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  refreshBtn: { marginTop: 10, alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 12, backgroundColor: colors.primaryLight, borderRadius: 6 },
  refreshBtnText: { color: colors.primaryDark, fontSize: 12, fontWeight: '600' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  reportCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  cardImage: { width: '100%', height: 140 },
  cardContent: { padding: 14 },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  categoryBadge: { fontSize: 11, backgroundColor: '#f1f5f9', color: '#475569', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, fontWeight: '600' },
  statusBadge: { fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, fontWeight: '600' },
  status_pending: { backgroundColor: '#fef3c7', color: '#b45309' },
  status_assigned: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  status_in_progress: { backgroundColor: '#ffedd5', color: '#c2410c' },
  status_resolved: { backgroundColor: '#d1fae5', color: '#047857' },
  status_rejected: { backgroundColor: '#fee2e2', color: '#b91c1c' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 4 },
  cardAddress: { fontSize: 12, color: colors.textSecondary },
  distanceText: { fontSize: 11, color: colors.primaryDark, fontWeight: '600', marginTop: 6 },
});
