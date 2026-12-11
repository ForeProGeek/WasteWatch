import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { locationService } from '../../services/location.service';
import { cameraService } from '../../services/camera.service';
import { offlineQueueService } from '../../services/offlineQueue.service';
import { reportsApi } from '../../api/reports.api';
import { buildImageFilePart } from '../../utils/mediaUpload';
import { WasteReport } from '../../types';
import { colors } from '../../theme/colors';

const WASTE_CATEGORIES = [
  'HOUSEHOLD',
  'INDUSTRIAL',
  'ELECTRONIC',
  'MEDICAL',
  'CONSTRUCTION',
  'ORGANIC',
  'HAZARDOUS',
  'OTHER',
];

const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const ReportScreen = ({ navigation }: any) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [wasteType, setWasteType] = useState('HOUSEHOLD');
  const [severity, setSeverity] = useState('MEDIUM');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [address, setAddress] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [nearbyDuplicates, setNearbyDuplicates] = useState<WasteReport[]>([]);
  const [queuedCount, setQueuedCount] = useState(0);

  const [loadingLocation, setLoadingLocation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [syncingQueue, setSyncingQueue] = useState(false);

  const refreshQueueCount = async () => {
    const q = await offlineQueueService.getQueuedReports();
    setQueuedCount(q.length);
  };

  useEffect(() => {
    refreshQueueCount();
  }, []);

  const handleSyncOfflineQueue = async () => {
    try {
      setSyncingQueue(true);
      const { synced, failed } = await offlineQueueService.syncQueuedReports();
      await refreshQueueCount();
      if (synced > 0) {
        Alert.alert(
          'Offline Reports Synced',
          `Uploaded ${synced} queued report(s)${failed > 0 ? `. ${failed} still pending.` : '.'}`
        );
      } else if (failed > 0) {
        Alert.alert('Sync Failed', 'Server is still unreachable. Your reports remain saved locally.');
      }
    } finally {
      setSyncingQueue(false);
    }
  };

  const handleFetchLocation = async () => {
    try {
      setLoadingLocation(true);
      const loc = await locationService.getCurrentLocation();
      setLatitude(loc.latitude);
      setLongitude(loc.longitude);
      setAddress(loc.address || '');

      // Spatial deduplication check within 150m
      try {
        const nearby = await reportsApi.getNearbyReports(loc.latitude, loc.longitude, 0.15);
        const activeNearby = nearby.filter(
          (r) => !['RESOLVED', 'REJECTED', 'COLLECTED'].includes(r.status)
        );
        setNearbyDuplicates(activeNearby);
      } catch {
        setNearbyDuplicates([]);
      }
    } catch (err: any) {
      Alert.alert('GPS Error', err.message || 'Unable to fetch coordinates.');
    } finally {
      setLoadingLocation(false);
    }
  };

  const handleTakePhoto = async () => {
    const uri = await cameraService.takePhoto();
    if (uri) setImageUri(uri);
  };

  const handlePickGallery = async () => {
    const uri = await cameraService.pickFromGallery();
    if (uri) setImageUri(uri);
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setImageUri(null);
    setNearbyDuplicates([]);
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Validation', 'Please provide a title and description.');
      return;
    }
    if (latitude === null || longitude === null) {
      Alert.alert('Location Required', 'Please capture your GPS coordinates first.');
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('wasteType', wasteType);
      formData.append('severity', severity);
      formData.append('latitude', latitude.toString());
      formData.append('longitude', longitude.toString());
      if (address) formData.append('address', address);

      if (imageUri) {
        formData.append('images', buildImageFilePart(imageUri, 'waste_photo') as any);
      }

      await reportsApi.submitReport(formData);
      resetForm();
      Alert.alert('Report Submitted', 'Municipal dispatchers can now review your report.', [
        { text: 'View My Reports', onPress: () => navigation.navigate('MyReports') },
      ]);
    } catch (err: any) {
      // Save locally when network or server is unreachable
      if (!err?.response) {
        await offlineQueueService.enqueueReport({
          title: title.trim(),
          description: description.trim(),
          wasteType,
          severity,
          latitude,
          longitude,
          address: address || undefined,
          imageUri,
        });
        await refreshQueueCount();
        resetForm();
        Alert.alert(
          'Saved Offline',
          'No connection to server. Your report was saved locally and can be synced when online.'
        );
      } else {
        const firstValidationMsg = err?.response?.data?.errors?.[0]?.message;
        Alert.alert(
          'Submission Error',
          firstValidationMsg || err?.response?.data?.message || 'Failed to submit report'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.headerTitle}>Report Waste Dumping</Text>
      <Text style={styles.headerSubtitle}>Tag GPS coordinates and attach photographic evidence</Text>

      {queuedCount > 0 && (
        <View style={styles.offlineBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.offlineBannerTitle}>
              {queuedCount} report{queuedCount > 1 ? 's' : ''} queued offline
            </Text>
            <Text style={styles.offlineBannerSub}>Tap sync once connected to the network</Text>
          </View>
          <TouchableOpacity
            style={styles.syncBtn}
            onPress={handleSyncOfflineQueue}
            disabled={syncingQueue}
          >
            <Text style={styles.syncBtnText}>{syncingQueue ? 'Syncing...' : 'Sync Now'}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* GPS Location Box */}
      <View style={styles.section}>
        <View style={styles.labelRow}>
          <Ionicons name="location-outline" size={16} color={colors.text} />
          <Text style={styles.sectionLabel}>Location Details</Text>
        </View>

        {latitude !== null ? (
          <View style={styles.locationSuccess}>
            <Text style={styles.locationText}>
              Coordinates: {latitude.toFixed(5)}, {longitude?.toFixed(5)}
            </Text>
            {address ? <Text style={styles.addressText}>{address}</Text> : null}
          </View>
        ) : null}

        {nearbyDuplicates.length > 0 && (
          <View style={styles.duplicateWarning}>
            <Text style={styles.duplicateTitle}>
              Possible duplicate: {nearbyDuplicates.length} active report
              {nearbyDuplicates.length > 1 ? 's' : ''} within 150m
            </Text>
            <Text style={styles.duplicateDesc} numberOfLines={2}>
              Closest: "{nearbyDuplicates[0].title}" ({nearbyDuplicates[0].status})
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.locationButton}
          onPress={handleFetchLocation}
          disabled={loadingLocation}
        >
          {loadingLocation ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <View style={styles.inlineBtnContent}>
              <Ionicons name="locate-outline" size={18} color={colors.primaryDark} />
              <Text style={styles.locationButtonText}>
                {latitude !== null ? 'Refresh GPS Coordinates' : 'Tag Current GPS Location'}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Photo Capture */}
      <View style={styles.section}>
        <View style={styles.labelRow}>
          <Ionicons name="camera-outline" size={16} color={colors.text} />
          <Text style={styles.sectionLabel}>Photographic Evidence</Text>
        </View>

        {imageUri ? (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: imageUri }} style={styles.imagePreview} />
            <TouchableOpacity style={styles.removeImageBtn} onPress={() => setImageUri(null)}>
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>Remove</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.photoButtonGroup}>
            <TouchableOpacity style={styles.photoBtn} onPress={handleTakePhoto}>
              <Ionicons name="camera-outline" size={18} color={colors.text} />
              <Text style={styles.photoBtnText}>Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.photoBtn} onPress={handlePickGallery}>
              <Ionicons name="images-outline" size={18} color={colors.text} />
              <Text style={styles.photoBtnText}>Gallery</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Form Details */}
      <View style={styles.section}>
        <View style={styles.labelRow}>
          <Ionicons name="document-text-outline" size={16} color={colors.text} />
          <Text style={styles.sectionLabel}>Incident Details</Text>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Short title (e.g., Overflowing bin near junction)"
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
          placeholder="Describe the waste, surrounding hazards, and access points..."
          multiline
          value={description}
          onChangeText={setDescription}
        />

        <Text style={styles.subLabel}>Waste Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
          {WASTE_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, wasteType === cat && styles.chipActive]}
              onPress={() => setWasteType(cat)}
            >
              <Text style={[styles.chipText, wasteType === cat && styles.chipTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.subLabel}>Hazard Severity</Text>
        <View style={styles.severityRow}>
          {SEVERITIES.map((sev) => (
            <TouchableOpacity
              key={sev}
              style={[styles.sevBtn, severity === sev && styles.sevBtnActive]}
              onPress={() => setSeverity(sev)}
            >
              <Text style={[styles.sevText, severity === sev && styles.sevTextActive]}>
                {sev}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity
        style={styles.submitBtn}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.submitBtnText}>Submit Waste Report</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: colors.text },
  headerSubtitle: { fontSize: 13, color: colors.textSecondary, marginBottom: 16 },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    gap: 10,
  },
  offlineBannerTitle: { fontSize: 13, fontWeight: '700', color: '#1e40af' },
  offlineBannerSub: { fontSize: 11, color: '#3b82f6' },
  syncBtn: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  syncBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  section: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
  inlineBtnContent: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  locationButton: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
  },
  locationButtonText: { color: colors.primaryDark, fontWeight: '600', fontSize: 14 },
  locationSuccess: {
    backgroundColor: '#ecfdf5',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  locationText: { color: '#047857', fontWeight: '600', fontSize: 13 },
  addressText: { color: colors.textSecondary, fontSize: 12, marginTop: 4 },
  duplicateWarning: {
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  duplicateTitle: { fontSize: 12, fontWeight: '700', color: '#92400e' },
  duplicateDesc: { fontSize: 11, color: '#b45309', marginTop: 2 },
  photoButtonGroup: { flexDirection: 'row', gap: 12 },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  photoBtnText: { color: colors.text, fontWeight: '600', fontSize: 13 },
  imagePreviewContainer: { position: 'relative', borderRadius: 8, overflow: 'hidden' },
  imagePreview: { width: '100%', height: 180, borderRadius: 8 },
  removeImageBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    marginBottom: 12,
    backgroundColor: '#f8fafc',
  },
  subLabel: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 8, marginTop: 4 },
  chipsScroll: { marginBottom: 16 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
    backgroundColor: '#f8fafc',
  },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  chipText: { fontSize: 12, color: colors.textSecondary },
  chipTextActive: { color: colors.primaryDark, fontWeight: '700' },
  severityRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  sevBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  sevBtnActive: { borderColor: colors.warning, backgroundColor: '#fef3c7' },
  sevText: { fontSize: 11, color: colors.textSecondary },
  sevTextActive: { color: '#b45309', fontWeight: '700' },
  submitBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 40,
  },
  submitBtnText: { color: colors.white, fontSize: 16, fontWeight: '700' },
});
