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
import { Ionicons } from '@expo/vector-icons';
import { locationService } from '../../services/location.service';
import { reportsApi } from '../../api/reports.api';
import { WasteReport } from '../../types';
import { colors } from '../../theme/colors';

export const NearbyMapScreen = () => {
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const loadNearby = async () => {
    try {
      setLoading(true);
      setError('');
      const loc = await locationService.getCurrentLocation();
      setCoords({ lat: loc.latitude, lng: loc.longitude });
      const data = await reportsApi.getNearbyReports(loc.latitude, loc.longitude, 10);
      setReports(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Unable to load nearby reports. Check your GPS and connection.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNearby();
  }, []);

  const formatDistance = (item: WasteReport): string | null => {
    if (typeof item.distanceKm === 'number') {
      return `${item.distanceKm.toFixed(1)} km away`;
    }
    if (typeof item.distanceMeters === 'number') {
      return `${(item.distanceMeters / 1000).toFixed(1)} km away`;
    }
    return null;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Nearby Waste Spots</Text>
        <Text style={styles.subtitle}>
          {coords ? 'Within 10 km of your GPS location' : 'Locating your device...'}
        </Text>
        <TouchableOpacity style={styles.refreshBtn} onPress={loadNearby}>
          <Ionicons name="refresh-outline" size={14} color={colors.primaryDark} />
          <Text style={styles.refreshBtnText}>Refresh Nearby</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ marginTop: 12, color: colors.textSecondary }}>
            Finding waste reports near you...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={44} color={colors.danger} style={{ marginBottom: 10 }} />
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
            Could not load nearby reports
          </Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
            {error}
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadNearby}>
            <Text style={styles.retryBtnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : reports.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="checkmark-circle-outline" size={44} color={colors.primary} style={{ marginBottom: 10 }} />
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
            No waste dumping found nearby
          </Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
            There are no active incidents reported within 10 km of your location.
          </Text>
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => {
            const distText = formatDistance(item);
            return (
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
                  <View style={styles.addressRow}>
                    <Ionicons name="location-outline" size={13} color={colors.textSecondary} />
                    <Text style={styles.cardAddress} numberOfLines={1}>
                      {item.address || `${item.latitude.toFixed(4)}, ${item.longitude.toFixed(4)}`}
                    </Text>
                  </View>
                  {distText ? <Text style={styles.distanceText}>{distText}</Text> : null}
                </View>
              </View>
            );
          }}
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
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: colors.primaryLight,
    borderRadius: 6,
  },
  refreshBtnText: { color: colors.primaryDark, fontSize: 12, fontWeight: '600' },
  retryBtn: {
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 18,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  retryBtnText: { color: colors.white, fontSize: 13, fontWeight: '600' },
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
  status_verified: { backgroundColor: '#e0e7ff', color: '#3730a3' },
  status_assigned: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  status_in_progress: { backgroundColor: '#ffedd5', color: '#c2410c' },
  status_collected: { backgroundColor: '#ccfbf1', color: '#0f766e' },
  status_resolved: { backgroundColor: '#d1fae5', color: '#047857' },
  status_rejected: { backgroundColor: '#fee2e2', color: '#b91c1c' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 4 },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardAddress: { fontSize: 12, color: colors.textSecondary, flex: 1 },
  distanceText: { fontSize: 11, color: colors.primaryDark, fontWeight: '600', marginTop: 6 },
});
