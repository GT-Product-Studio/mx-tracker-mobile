import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  Dimensions,
} from 'react-native';
import MapView, { Polyline, PROVIDER_DEFAULT } from 'react-native-maps';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { colors, spacing } from '../../lib/theme';
import {
  formatElapsedTime,
  formatSpeed,
  formatDistance,
  msToMph,
  metersToMiles,
  getDistanceMeters,
} from '../../lib/format';
import type { GpsPoint } from '../../types';

const LOCATION_TASK = 'background-location-task';
const { width } = Dimensions.get('window');

// Global ref for background task data
let gpsBuffer: GpsPoint[] = [];

TaskManager.defineTask(LOCATION_TASK, async ({ data, error }: any) => {
  if (error) return;
  if (data) {
    const { locations } = data as { locations: Location.LocationObject[] };
    for (const loc of locations) {
      gpsBuffer.push({
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
        speed: Math.max(0, loc.coords.speed ?? 0),
        altitude: loc.coords.altitude ?? 0,
        timestamp: loc.timestamp,
      });
    }
  }
});

export default function RecordScreen() {
  const { user } = useAuth();
  const mapRef = useRef<MapView>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [recording, setRecording] = useState(false);
  const [gpsData, setGpsData] = useState<GpsPoint[]>([]);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [totalDistanceMeters, setTotalDistanceMeters] = useState(0);
  const [topSpeed, setTopSpeed] = useState(0);
  const [region, setRegion] = useState({
    latitude: 34.0522,
    longitude: -118.2437,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });
  const [showSummary, setShowSummary] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);

  useEffect(() => {
    (async () => {
      const { status: fg } = await Location.requestForegroundPermissionsAsync();
      if (fg !== 'granted') {
        Alert.alert('Permission Required', 'Location permission is needed to record rides.');
        return;
      }
      const { status: bg } = await Location.requestBackgroundPermissionsAsync();
      if (bg !== 'granted') {
        Alert.alert('Background Location', 'Background location allows recording with screen locked.');
      }
      setPermissionGranted(true);

      const loc = await Location.getCurrentPositionAsync({});
      setRegion({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      });
    })();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const startRecording = async () => {
    if (!permissionGranted) {
      Alert.alert('Permission Required', 'Please grant location permissions first.');
      return;
    }

    gpsBuffer = [];
    setGpsData([]);
    setElapsedSeconds(0);
    setTotalDistanceMeters(0);
    setCurrentSpeed(0);
    setTopSpeed(0);
    setShowSummary(false);
    setRecording(true);

    await Location.startLocationUpdatesAsync(LOCATION_TASK, {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 1000,
      distanceInterval: 1,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'MX Tracker Recording',
        notificationBody: 'Recording your ride...',
        notificationColor: '#00D26A',
      },
    });

    // Timer
    timerRef.current = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    // Poll GPS buffer
    pollRef.current = setInterval(() => {
      if (gpsBuffer.length === 0) return;
      const newPoints = [...gpsBuffer];
      gpsBuffer = [];

      setGpsData((prev) => {
        const all = [...prev, ...newPoints];
        // Calculate distance
        let addedDist = 0;
        for (let i = Math.max(0, prev.length - 1); i < all.length - 1; i++) {
          addedDist += getDistanceMeters(
            all[i].lat, all[i].lng,
            all[i + 1].lat, all[i + 1].lng
          );
        }
        setTotalDistanceMeters((d) => d + addedDist);

        // Update speed
        const latest = all[all.length - 1];
        const speedMph = msToMph(latest.speed);
        setCurrentSpeed(speedMph);
        setTopSpeed((prev) => Math.max(prev, speedMph));

        // Center map
        mapRef.current?.animateToRegion({
          latitude: latest.lat,
          longitude: latest.lng,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }, 500);

        return all;
      });
    }, 1000);
  };

  const stopRecording = async () => {
    setRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
    if (pollRef.current) clearInterval(pollRef.current);

    const isTracking = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
    if (isTracking) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK);
    }

    // Flush remaining buffer
    if (gpsBuffer.length > 0) {
      setGpsData((prev) => [...prev, ...gpsBuffer]);
      gpsBuffer = [];
    }

    setShowSummary(true);
  };

  const saveSession = async () => {
    if (!user || gpsData.length === 0) return;

    const { error } = await supabase.from('sessions').insert({
      user_id: user.id,
      gps_data: gpsData,
      top_speed_mph: topSpeed,
      total_distance_miles: metersToMiles(totalDistanceMeters),
      recorded_at: new Date().toISOString(),
    });

    if (error) {
      Alert.alert('Error', 'Failed to save session. Please try again.');
    } else {
      Alert.alert('Saved!', 'Your ride session has been saved.');
      setShowSummary(false);
      setGpsData([]);
    }
  };

  const discardSession = () => {
    Alert.alert('Discard Ride?', 'This will delete the recorded data.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setShowSummary(false);
          setGpsData([]);
          setElapsedSeconds(0);
          setTotalDistanceMeters(0);
        },
      },
    ]);
  };

  const polylineCoords = gpsData.map((p) => ({
    latitude: p.lat,
    longitude: p.lng,
  }));

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        region={region}
        showsUserLocation
        showsMyLocationButton={false}
        mapType="satellite"
        customMapStyle={mapStyle}
      >
        {polylineCoords.length > 1 && (
          <Polyline
            coordinates={polylineCoords}
            strokeColor={colors.accent}
            strokeWidth={4}
          />
        )}
      </MapView>

      {/* Live stats overlay */}
      {recording && (
        <View style={styles.statsOverlay}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {currentSpeed.toFixed(1)}
            </Text>
            <Text style={styles.statLabel}>MPH</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {formatElapsedTime(elapsedSeconds)}
            </Text>
            <Text style={styles.statLabel}>TIME</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {metersToMiles(totalDistanceMeters).toFixed(2)}
            </Text>
            <Text style={styles.statLabel}>MILES</Text>
          </View>
        </View>
      )}

      {/* Summary overlay */}
      {showSummary && (
        <View style={styles.summaryOverlay}>
          <Text style={styles.summaryTitle}>RIDE COMPLETE</Text>
          <View style={styles.summaryStats}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{formatElapsedTime(elapsedSeconds)}</Text>
              <Text style={styles.summaryLabel}>Duration</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{topSpeed.toFixed(1)}</Text>
              <Text style={styles.summaryLabel}>Top MPH</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>
                {metersToMiles(totalDistanceMeters).toFixed(2)}
              </Text>
              <Text style={styles.summaryLabel}>Miles</Text>
            </View>
          </View>
          <View style={styles.summaryButtons}>
            <TouchableOpacity style={styles.saveButton} onPress={saveSession}>
              <Text style={styles.saveButtonText}>SAVE RIDE</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.discardButton} onPress={discardSession}>
              <Text style={styles.discardButtonText}>DISCARD</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Record button */}
      {!showSummary && (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.recordButton, recording && styles.stopButton]}
            onPress={recording ? stopRecording : startRecording}
          >
            <Text style={styles.recordButtonText}>
              {recording ? 'STOP' : 'START RECORDING'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const mapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#1d2c4d' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8ec3b9' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a3646' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#304a7d' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1626' }] },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  statsOverlay: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 20,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    backgroundColor: 'rgba(10, 10, 10, 0.85)',
    borderRadius: 12,
    padding: spacing.md,
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.accent,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 1,
    marginTop: 2,
  },
  summaryOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(10, 10, 10, 0.95)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.lg,
    paddingBottom: spacing.xl + 20,
  },
  summaryTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.accent,
    textAlign: 'center',
    letterSpacing: 3,
    marginBottom: spacing.lg,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: spacing.lg,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  summaryButtons: {
    gap: spacing.sm,
  },
  saveButton: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },
  saveButtonText: {
    color: colors.background,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },
  discardButton: {
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.danger,
  },
  discardButtonText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: spacing.xl + 20,
    left: spacing.lg,
    right: spacing.lg,
  },
  recordButton: {
    backgroundColor: colors.accent,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
  },
  stopButton: {
    backgroundColor: colors.danger,
  },
  recordButtonText: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
