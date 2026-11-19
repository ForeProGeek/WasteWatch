import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { tasksApi } from '../../api/tasks.api';
import { CollectionTask } from '../../types';
import { colors } from '../../theme/colors';

export const AssignedTasksScreen = ({ navigation }: any) => {
  const [tasks, setTasks] = useState<CollectionTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTasks = async () => {
    try {
      const data = await tasksApi.getAssignedTasks();
      setTasks(data);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🚛 Field Collection Routes</Text>
        <Text style={styles.subtitle}>Tasks dispatched to your truck</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : tasks.length === 0 ? (
        <View style={styles.center}>
          <Text style={{ fontSize: 32, marginBottom: 8 }}>✅</Text>
          <Text style={{ fontSize: 16, fontWeight: '700' }}>No pending tasks!</Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4 }}>
            All assigned waste clearance tasks have been completed.
          </Text>
        </View>
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchTasks(); }} />
          }
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('TaskDetail', { task: item })}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.priorityText}>
                  Priority: {item.priority === 4 ? '🔥 Critical' : item.priority === 3 ? '⚠️ High' : 'Standard'}
                </Text>
                <Text style={[styles.taskStatus, styles[`task_${item.status.toLowerCase()}` as keyof typeof styles]]}>
                  {item.status}
                </Text>
              </View>

              <Text style={styles.reportTitle}>{item.report.title}</Text>
              <Text style={styles.address}>📍 {item.report.address || `${item.report.latitude.toFixed(4)}, ${item.report.longitude.toFixed(4)}`}</Text>
              {item.notes ? <Text style={styles.notes}>Note: {item.notes}</Text> : null}

              <View style={styles.footer}>
                <Text style={styles.actionPrompt}>Tap to update status or upload proof →</Text>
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
  task_en_route: { backgroundColor: '#fef3c7', color: '#b45309' },
  task_in_progress: { backgroundColor: '#ffedd5', color: '#c2410c' },
  task_completed: { backgroundColor: '#d1fae5', color: '#047857' },
  reportTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 4 },
  address: { fontSize: 13, color: colors.textSecondary, marginBottom: 6 },
  notes: { fontSize: 12, color: '#b45309', backgroundColor: '#fef3c7', padding: 6, borderRadius: 4, marginBottom: 8 },
  footer: { borderTopWidth: 1, borderColor: '#f1f5f9', paddingTop: 8, marginTop: 4 },
  actionPrompt: { fontSize: 12, color: colors.primary, fontWeight: '600' },
});
