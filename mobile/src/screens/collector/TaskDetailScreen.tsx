import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { tasksApi } from '../../api/tasks.api';
import { cameraService } from '../../services/camera.service';
import { colors } from '../../theme/colors';

export const TaskDetailScreen = ({ route, navigation }: any) => {
  const { task } = route.params;
  const [status, setStatus] = useState(task.status);
  const [proofImageUri, setProofImageUri] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const report = task.report;

  const openNavigation = () => {
    const lat = report.latitude;
    const lng = report.longitude;
    const scheme = Platform.select({ ios: 'maps:0,0?q=', android: 'geo:0,0?q=' });
    const latLng = `${lat},${lng}`;
    const label = encodeURIComponent(report.title || 'Waste Dump Site');
    const url = Platform.select({
      ios: `${scheme}${label}@${latLng}`,
      android: `${scheme}${latLng}(${label})`,
    });

    if (url) {
      Linking.openURL(url).catch(() => {
        Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
      });
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    try {
      setUpdating(true);
      await tasksApi.updateTaskStatus(task.id, newStatus);
      setStatus(newStatus);
      Alert.alert('Status Updated', `Task marked as ${newStatus}`);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handleTakeProofPhoto = async () => {
    const uri = await cameraService.takePhoto();
    if (uri) setProofImageUri(uri);
  };

  const handleSubmitProof = async () => {
    if (!proofImageUri) {
      Alert.alert('Evidence Required', 'Please take an after-cleanup photo first.');
      return;
    }

    try {
      setUpdating(true);
      const formData = new FormData();
      const filename = proofImageUri.split('/').pop() || 'proof.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : `image/jpeg`;

      formData.append('proofImages', {
        uri: proofImageUri,
        name: filename,
        type,
      } as any);

      await tasksApi.uploadProof(task.id, formData);
      await tasksApi.updateTaskStatus(task.id, 'COMPLETED', 'Site cleared and verified.');
      setStatus('COMPLETED');
      Alert.alert('Task Completed!', 'Clearance proof submitted. Great work!', [
        { text: 'Done', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Upload Error', err?.response?.data?.message || 'Failed to submit proof');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{report.title}</Text>
      <Text style={styles.desc}>{report.description}</Text>

      {/* Citizen Evidence Image */}
      {report.imageUrls && report.imageUrls[0] ? (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Reported Waste Photo</Text>
          <Image source={{ uri: report.imageUrls[0] }} style={styles.photo} />
        </View>
      ) : null}

      {/* Location & Navigation */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>📍 Location</Text>
        <Text style={styles.addressText}>{report.address || `${report.latitude}, ${report.longitude}`}</Text>
        <TouchableOpacity style={styles.navButton} onPress={openNavigation}>
          <Text style={styles.navButtonText}>🗺️ Open Turn-by-Turn Navigation</Text>
        </TouchableOpacity>
      </View>

      {/* Status Progress */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Status: {status}</Text>
        <View style={styles.buttonRow}>
          {status === 'ASSIGNED' && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#f59e0b' }]}
              onPress={() => handleUpdateStatus('EN_ROUTE')}
              disabled={updating}
            >
              <Text style={styles.actionBtnText}>Mark En Route 🚛</Text>
            </TouchableOpacity>
          )}

          {status === 'EN_ROUTE' && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#0284c7' }]}
              onPress={() => handleUpdateStatus('IN_PROGRESS')}
              disabled={updating}
            >
              <Text style={styles.actionBtnText}>Arrived at Site 📍</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Proof of Clearance */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>📸 Cleanup Proof</Text>
        <Text style={styles.helperText}>
          Take a photo of the cleared area before marking this task complete.
        </Text>

        {proofImageUri ? (
          <Image source={{ uri: proofImageUri }} style={styles.photo} />
        ) : null}

        <TouchableOpacity style={styles.cameraBtn} onPress={handleTakeProofPhoto}>
          <Text style={styles.cameraBtnText}>📷 Snap After-Cleanup Photo</Text>
        </TouchableOpacity>

        {proofImageUri && status !== 'COMPLETED' ? (
          <TouchableOpacity
            style={styles.completeBtn}
            onPress={handleSubmitProof}
            disabled={updating}
          >
            {updating ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.completeBtnText}>Submit Proof & Complete Task ✅</Text>
            )}
          </TouchableOpacity>
        ) : null}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20 },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 6 },
  desc: { fontSize: 14, color: colors.textSecondary, marginBottom: 16, lineHeight: 20 },
  section: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 8 },
  photo: { width: '100%', height: 180, borderRadius: 8, marginBottom: 10 },
  addressText: { fontSize: 13, color: colors.textSecondary, marginBottom: 12 },
  navButton: {
    backgroundColor: '#0284c7',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  navButtonText: { color: colors.white, fontWeight: '600', fontSize: 14 },
  buttonRow: { marginTop: 6 },
  actionBtn: { paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  actionBtnText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  helperText: { fontSize: 12, color: colors.textSecondary, marginBottom: 10 },
  cameraBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    marginBottom: 10,
  },
  cameraBtnText: { color: colors.text, fontWeight: '600', fontSize: 13 },
  completeBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  completeBtnText: { color: colors.white, fontWeight: '700', fontSize: 14 },
});
