import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { reportsApi } from '../../api/reports.api';
import { WasteReport } from '../../types';
import { colors } from '../../theme/colors';

export const MyReportsScreen = () => {
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchReports = async () => {
    try {
      const data = await reportsApi.getMyReports();
      setReports(data);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Waste Reports</Text>
        <Text style={styles.subtitle}>Track cleanup resolution progress in real time</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : reports.length === 0 ? (
        <View style={styles.center}>
          <Text style={{ fontSize: 32, marginBottom: 8 }}>📋</Text>
          <Text style={{ fontSize: 16, fontWeight: '600' }}>You haven't reported any waste yet.</Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4 }}>
            Help keep your city clean by snapping a photo of dumping spots!
          </Text>
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchReports(); }} />
          }
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardCategory}>{item.wasteType}</Text>
                <Text style={[styles.statusBadge, styles[`status_${item.status.toLowerCase()}` as keyof typeof styles]]}>
                  {item.status}
                </Text>
              </View>

              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>

              {item.imageUrls && item.imageUrls[0] ? (
                <Image source={{ uri: item.imageUrls[0] }} style={styles.cardImg} />
              ) : null}

              <View style={styles.cardFooter}>
                <Text style={styles.dateText}>
                  📅 {new Date(item.createdAt).toLocaleDateString()}
                </Text>
                <Text style={styles.addressText} numberOfLines={1}>
                  📍 {item.address || `${item.latitude.toFixed(3)}, ${item.longitude.toFixed(3)}`}
                </Text>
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
  header: { padding: 18, backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.border },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  cardCategory: { fontSize: 11, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase' },
  statusBadge: { fontSize: 11, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, fontWeight: '700' },
  status_pending: { backgroundColor: '#fef3c7', color: '#b45309' },
  status_assigned: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  status_in_progress: { backgroundColor: '#ffedd5', color: '#c2410c' },
  status_resolved: { backgroundColor: '#d1fae5', color: '#047857' },
  status_rejected: { backgroundColor: '#fee2e2', color: '#b91c1c' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 4 },
  cardDesc: { fontSize: 13, color: colors.textSecondary, marginBottom: 10, lineHeight: 18 },
  cardImg: { width: '100%', height: 130, borderRadius: 8, marginBottom: 10 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderColor: '#f1f5f9', paddingTop: 10 },
  dateText: { fontSize: 11, color: '#94a3b8' },
  addressText: { fontSize: 11, color: '#64748b', maxWidth: '60%' },
});
