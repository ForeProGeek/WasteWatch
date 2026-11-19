import React, { useState } from 'react';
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
import { locationService } from '../../services/location.service';
import { cameraService } from '../../services/camera.service';
import { reportsApi } from '../../api/reports.api';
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

  const [loadingLocation, setLoadingLocation] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleFetchLocation = async () => {
    try {
      setLoadingLocation(true);
      const loc = await locationService.getCurrentLocation();
      setLatitude(loc.latitude);
      setLongitude(loc.longitude);
      setAddress(loc.address || '');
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

  const handleSubmit = async () => {
    if (!title || !description) {
      Alert.alert('Validation', 'Please provide a title and description.');
      return;
    }
    if (latitude === null || longitude === null) {
      Alert.alert('Location Required', 'Please tap "Tag GPS Location" first.');
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('wasteType', wasteType);
      formData.append('severity', severity);
      formData.append('latitude', latitude.toString());
      formData.append('longitude', longitude.toString());
      if (address) formData.append('address', address);

      if (imageUri) {
        const filename = imageUri.split('/').pop() || 'waste_photo.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image/jpeg`;
        formData.append('images', {
          uri: imageUri,
          name: filename,
          type,
        } as any);
      }

      await reportsApi.submitReport(formData);
      Alert.alert('Report Submitted!', 'Thank you! Municipal collectors have been notified.', [
        { text: 'OK', onPress: () => navigation.navigate('MyReports') },
      ]);

      // Reset
      setTitle('');
      setDescription('');
      setImageUri(null);
    } catch (err: any) {
      Alert.alert('Submission Error', err?.response?.data?.message || err?.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.headerTitle}>Report Waste Dumping</Text>
      <Text style={styles.headerSubtitle}>Tag GPS coordinates and upload photographic proof</Text>

      {/* GPS Location Box */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>📍 Location Details</Text>
        {latitude !== null ? (
          <View style={styles.locationSuccess}>
            <Text style={styles.locationText}>✓ Coordinates: {latitude.toFixed(4)}, {longitude?.toFixed(4)}</Text>
            {address ? <Text style={styles.addressText}>{address}</Text> : null}
          </View>
        ) : null}

        <TouchableOpacity
          style={styles.locationButton}
          onPress={handleFetchLocation}
          disabled={loadingLocation}
        >
          {loadingLocation ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={styles.locationButtonText}>
              {latitude !== null ? 'Re-tag GPS Coordinates' : '🎯 Tag My Current GPS Location'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Photo Capture */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>📸 Photographic Evidence</Text>
        {imageUri ? (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: imageUri }} style={styles.imagePreview} />
            <TouchableOpacity style={styles.removeImageBtn} onPress={() => setImageUri(null)}>
              <Text style={{ color: '#fff', fontSize: 12 }}>Remove</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.photoButtonGroup}>
            <TouchableOpacity style={styles.photoBtn} onPress={handleTakePhoto}>
              <Text style={styles.photoBtnText}>📷 Open Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.photoBtn} onPress={handlePickGallery}>
              <Text style={styles.photoBtnText}>🖼️ Choose Gallery</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Form Details */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>📝 Incident Details</Text>
        <TextInput
          style={styles.input}
          placeholder="Short title (e.g., Overflowing dumpster at bus stop)"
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

        {/* Waste Category Selection */}
        <Text style={styles.subLabel}>Waste Category:</Text>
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

        {/* Severity Selection */}
        <Text style={styles.subLabel}>Hazard Severity:</Text>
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

      {/* Submit */}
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
  headerSubtitle: { fontSize: 13, color: colors.textSecondary, marginBottom: 20 },
  section: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 12 },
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
  photoButtonGroup: { flexDirection: 'row', gap: 12 },
  photoBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  photoBtnText: { color: colors.text, fontWeight: '500', fontSize: 13 },
  imagePreviewContainer: { position: 'relative', borderRadius: 8, overflow: 'hidden' },
  imagePreview: { width: '100%', height: 180, borderRadius: 8 },
  removeImageBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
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
