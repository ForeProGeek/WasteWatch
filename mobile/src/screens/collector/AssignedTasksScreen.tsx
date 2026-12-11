import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { tasksApi } from '../../api/tasks.api';
import { CollectionTask } from '../../types';
import { colors } from '../../theme/colors';

export const AssignedTasksScreen = ({ navigation }: any) => {
  const [tasks, setTasks] = useState<CollectionTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchTasks = async () => {
    try {
      setError('');
      const data = await tasksApi.getAssignedTasks();
      setTasks(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to fetch assigned tasks.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTasks();
    }, [])
  );

  const getPriorityLabel = (priority: number) => {
    if (priority === 4) return 'Critical';
    if (priority === 3) return 'High';
    if (priority === 1) return 'Low';
    return 'Standard';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Field Collection Routes</Text>
        <Text style={styles.subtitle}>Tasks dispatched to your truck</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error && tasks.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={44} color={colors.danger} style={{ marginBottom: 10 }} />
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>
            Could not load routes
          </Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
            {error}
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchTasks}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : tasks.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="checkmark-done-circle-outline" size={44} color={colors.primary} style={{ marginBottom: 10 }} />
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>
            No pending tasks
          </Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
            All assigned waste clearance tasks have been completed.
          </Text>
        </View>
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchTasks();
              }}
            />
          }
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('TaskDetail', { task: item })}
            >
              <View style={styles.cardHeader}>
                <Text
                  style={[
                    styles.priorityText,
                    item.priority >= 3 && { color: '#b91c1c' },
                  ]}
                >
                  Priority: {getPriorityLabel(item.priority)}
                </Text>
                <Text style={[styles.taskStatus, styles[`task_${item.status.toLowerCase()}` as keyof typeof styles]]}>
                  {item.status}
                </Text>
              </View>

              <Text style={styles.reportTitle}>{item.report.title}</Text>
              <View style={styles.addressRow}>
                <Ionicons name="location-outline" size={13} color={colors.textSecondary} />
                <Text style={styles.address} numberOfLines={1}>
                  {item.report.address || `${item.report.latitude.toFixed(4)}, ${item.report.longitude.toFixed(4)}`}
                </Text>
              </View>
              {item.notes ? <Text style={styles.notes}>Note: {item.notes}</Text> : null}

              <View style={styles.footer}>
                <Text style={styles.actionPrompt}>Tap to update status or upload proof</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.primary} />
              </View>
            </TouchableOpacity>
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
  retryBtn: {
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 18,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  retryBtnText: { color: colors.white, fontSize: 13, fontWeight: '600' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  priorityText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  taskStatus: { fontSize: 11, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, fontWeight: '700' },
  task_assigned: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  task_accepted: { backgroundColor: '#e0e7ff', color: '#3730a3' },
  task_en_route: { backgroundColor: '#fef3c7', color: '#b45309' },
  task_in_progress: { backgroundColor: '#ffedd5', color: '#c2410c' },
  task_completed: { backgroundColor: '#d1fae5', color: '#047857' },
  task_cancelled: { backgroundColor: '#fee2e2', color: '#b91c1c' },
  task_failed: { backgroundColor: '#fee2e2', color: '#b91c1c' },
  reportTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 4 },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 },
  address: { fontSize: 13, color: colors.textSecondary, flex: 1 },
  notes: { fontSize: 12, color: '#b45309', backgroundColor: '#fef3c7', padding: 6, borderRadius: 4, marginBottom: 8 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderColor: '#f1f5f9',
    paddingTop: 8,
    marginTop: 4,
  },
  actionPrompt: { fontSize: 12, color: colors.primary, fontWeight: '600' },
});
