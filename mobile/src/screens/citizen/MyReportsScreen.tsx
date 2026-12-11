import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Image,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { reportsApi } from '../../api/reports.api';
import { offlineQueueService } from '../../services/offlineQueue.service';
import { WasteReport } from '../../types';
import { colors } from '../../theme/colors';

export const MyReportsScreen = () => {
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [queuedCount, setQueuedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const fetchReports = async () => {
    try {
      setError('');
      const [data, queue] = await Promise.all([
        reportsApi.getMyReports(),
        offlineQueueService.getQueuedReports(),
      ]);
      setReports(data);
      setQueuedCount(queue.length);
    } catch (err: any) {
      const queue = await offlineQueueService.getQueuedReports();
      setQueuedCount(queue.length);
      setError(err?.response?.data?.message || 'Unable to load reports right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchReports();
    }, [])
  );

  const handleSync = async () => {
    try {
      setSyncing(true);
      const { synced, failed, dropped } = await offlineQueueService.syncQueuedReports();
      await fetchReports();
      Alert.alert(
        'Sync Result',
        `Synced ${synced} report(s)${failed > 0 ? `. ${failed} pending.` : ''}${dropped > 0 ? ` ${dropped} invalid item(s) skipped.` : ''}`
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Waste Reports</Text>
        <Text style={styles.subtitle}>Track cleanup resolution progress in real time</Text>
      </View>

      {queuedCount > 0 && (
        <View style={styles.queueBar}>
          <Text style={styles.queueText}>
            {queuedCount} offline report{queuedCount > 1 ? 's' : ''} waiting to upload
          </Text>
          <TouchableOpacity style={styles.syncBtn} onPress={handleSync} disabled={syncing}>
            <Text style={styles.syncBtnText}>{syncing ? 'Syncing...' : 'Sync Now'}</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error && reports.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={44} color={colors.danger} style={{ marginBottom: 10 }} />
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
            Could not fetch your reports
          </Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
            {error}
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchReports}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : reports.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="document-text-outline" size={44} color={colors.textSecondary} style={{ marginBottom: 10 }} />
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
            No reports submitted yet
          </Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
            Submit a geo-tagged photo of illegal dumping from the Report tab.
          </Text>
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchReports();
              }}
            />
          }
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => {
            const proofUrl = item.tasks?.[0]?.proofImageUrls?.[0];
            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardCategory}>{item.wasteType}</Text>
                  <Text style={[styles.statusBadge, styles[`status_${item.status.toLowerCase()}` as keyof typeof styles]]}>
                    {item.status}
                  </Text>
                </View>

                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardDesc} numberOfLines={2}>
                  {item.description}
                </Text>

                {item.rejectionReason ? (
                  <Text style={styles.rejectionBox}>Note: {item.rejectionReason}</Text>
                ) : null}

                {item.imageUrls && item.imageUrls[0] ? (
                  <Image source={{ uri: item.imageUrls[0] }} style={styles.cardImg} />
                ) : null}

                {proofUrl ? (
                  <View style={{ marginBottom: 10 }}>
                    <Text style={styles.proofLabel}>After-Cleanup Proof</Text>
                    <Image source={{ uri: proofUrl }} style={styles.cardImg} />
                  </View>
                ) : null}

                <View style={styles.cardFooter}>
                  <View style={styles.footerItem}>
                    <Ionicons name="calendar-outline" size={12} color="#94a3b8" />
                    <Text style={styles.dateText}>
                      {new Date(item.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={[styles.footerItem, { maxWidth: '62%' }]}>
                    <Ionicons name="location-outline" size={12} color="#64748b" />
                    <Text style={styles.addressText} numberOfLines={1}>
                      {item.address || `${item.latitude.toFixed(3)}, ${item.longitude.toFixed(3)}`}
                    </Text>
                  </View>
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
  header: { padding: 18, backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.border },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  queueBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: '#bfdbfe',
  },
  queueText: { fontSize: 12, fontWeight: '600', color: '#1e40af' },
  syncBtn: { backgroundColor: '#2563eb', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  syncBtnText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  retryBtn: {
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 18,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  retryBtnText: { color: colors.white, fontSize: 13, fontWeight: '600' },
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
  status_verified: { backgroundColor: '#e0e7ff', color: '#3730a3' },
  status_assigned: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  status_in_progress: { backgroundColor: '#ffedd5', color: '#c2410c' },
  status_collected: { backgroundColor: '#ccfbf1', color: '#0f766e' },
  status_resolved: { backgroundColor: '#d1fae5', color: '#047857' },
  status_rejected: { backgroundColor: '#fee2e2', color: '#b91c1c' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 4 },
  cardDesc: { fontSize: 13, color: colors.textSecondary, marginBottom: 10, lineHeight: 18 },
  rejectionBox: {
    fontSize: 12,
    color: '#b91c1c',
    backgroundColor: '#fee2e2',
    padding: 8,
    borderRadius: 6,
    marginBottom: 10,
  },
  proofLabel: { fontSize: 11, fontWeight: '700', color: '#047857', marginBottom: 4 },
  cardImg: { width: '100%', height: 130, borderRadius: 8, marginBottom: 10 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderColor: '#f1f5f9', paddingTop: 10 },
  footerItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dateText: { fontSize: 11, color: '#94a3b8' },
  addressText: { fontSize: 11, color: '#64748b' },
});
