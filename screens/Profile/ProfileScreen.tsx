import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { colors, spacing } from '../../lib/theme';
import { formatLapTime, formatDate } from '../../lib/format';
import type { Profile, Lap } from '../../types';

export default function ProfileScreen({ navigation }: any) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [recentLaps, setRecentLaps] = useState<(Lap & { track_name?: string })[]>([]);
  const [stats, setStats] = useState({ totalLaps: 0, personalBests: 0, tracksRidden: 0 });
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    if (!user) return;

    const [profileRes, lapsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', user.id).single(),
      supabase
        .from('laps')
        .select('*, tracks(name)')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(10),
    ]);

    if (profileRes.data) setProfile(profileRes.data);
    if (lapsRes.data) {
      setRecentLaps(lapsRes.data.map((l: any) => ({ ...l, track_name: l.tracks?.name })));
      const pbs = lapsRes.data.filter((l: any) => l.is_personal_best).length;
      const tracks = new Set(lapsRes.data.map((l: any) => l.track_id)).size;
      setStats({ totalLaps: lapsRes.data.length, personalBests: pbs, tracksRidden: tracks });
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const levelColor = (level: string) => {
    switch (level) {
      case 'pro': return colors.gold;
      case 'advanced': return colors.accent;
      case 'intermediate': return '#3B82F6';
      default: return colors.textSecondary;
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      {/* Profile Header */}
      <View style={styles.profileHeader}>
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarText}>
            {(profile?.display_name || '?')[0].toUpperCase()}
          </Text>
        </View>
        <Text style={styles.displayName}>{profile?.display_name || 'Rider'}</Text>
        {profile?.location ? (
          <Text style={styles.location}>{profile.location}</Text>
        ) : null}
        {profile?.riding_level && (
          <View style={[styles.levelBadge, { borderColor: levelColor(profile.riding_level) }]}>
            <Text style={[styles.levelText, { color: levelColor(profile.riding_level) }]}>
              {profile.riding_level.toUpperCase()}
            </Text>
          </View>
        )}
        {profile?.bike_make && (
          <Text style={styles.bikeInfo}>
            {profile.bike_year} {profile.bike_make} {profile.bike_model}
          </Text>
        )}
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.totalLaps}</Text>
          <Text style={styles.statLabel}>Laps</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.personalBests}</Text>
          <Text style={styles.statLabel}>PBs</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.tracksRidden}</Text>
          <Text style={styles.statLabel}>Tracks</Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('EditProfile')}
        >
          <Text style={styles.actionText}>Edit Profile</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Settings')}
        >
          <Text style={styles.actionText}>Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Laps */}
      <Text style={styles.sectionTitle}>Recent Laps</Text>
      {recentLaps.map((lap) => (
        <View key={lap.id} style={styles.lapCard}>
          <View>
            <Text style={styles.lapTrack}>{lap.track_name || 'Unknown'}</Text>
            <Text style={styles.lapDate}>{formatDate(lap.date)}</Text>
          </View>
          <Text style={[styles.lapTime, lap.is_personal_best && styles.lapPB]}>
            {formatLapTime(lap.time_ms)}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  profileHeader: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.accent,
  },
  displayName: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  location: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  levelBadge: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    marginTop: spacing.sm,
  },
  levelText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  bikeInfo: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.accent,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  actionButton: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 8,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 2,
    marginBottom: spacing.md,
  },
  lapCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  lapTrack: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  lapDate: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  lapTime: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  lapPB: {
    color: colors.accent,
  },
});
