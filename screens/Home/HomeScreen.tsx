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
import type { Challenge, Lap, Profile } from '../../types';

export default function HomeScreen({ navigation }: any) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [recentLaps, setRecentLaps] = useState<(Lap & { track_name?: string })[]>([]);
  const [activeChallenge, setActiveChallenge] = useState<Challenge | null>(null);
  const [stats, setStats] = useState({ totalLaps: 0, tracksRidden: 0, bestPosition: '-' });
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    if (!user) return;

    const [profileRes, lapsRes, challengeRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', user.id).single(),
      supabase
        .from('laps')
        .select('*, tracks(name)')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(5),
      supabase
        .from('challenges')
        .select('*')
        .eq('is_active', true)
        .order('end_date', { ascending: true })
        .limit(1),
    ]);

    if (profileRes.data) setProfile(profileRes.data);
    if (lapsRes.data) {
      setRecentLaps(
        lapsRes.data.map((l: any) => ({ ...l, track_name: l.tracks?.name }))
      );
    }
    if (challengeRes.data?.[0]) setActiveChallenge(challengeRes.data[0]);

    // Stats
    const { count: totalLaps } = await supabase
      .from('laps')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id);

    const { data: tracksData } = await supabase
      .from('laps')
      .select('track_id')
      .eq('user_id', user.id);

    const uniqueTracks = new Set(tracksData?.map((l) => l.track_id)).size;
    setStats({ totalLaps: totalLaps ?? 0, tracksRidden: uniqueTracks, bestPosition: '-' });
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      <Text style={styles.greeting}>
        Hey, {profile?.display_name || 'Rider'}
      </Text>

      {/* Quick Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.totalLaps}</Text>
          <Text style={styles.statLabel}>Total Laps</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.tracksRidden}</Text>
          <Text style={styles.statLabel}>Tracks</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.bestPosition}</Text>
          <Text style={styles.statLabel}>Best Rank</Text>
        </View>
      </View>

      {/* Active Challenge */}
      {activeChallenge && (
        <TouchableOpacity
          style={styles.challengeCard}
          onPress={() => navigation.navigate('ChallengesTab', {
            screen: 'ChallengeDetail',
            params: { challengeId: activeChallenge.id },
          })}
        >
          <Text style={styles.challengeLabel}>ACTIVE CHALLENGE</Text>
          <Text style={styles.challengeTitle}>{activeChallenge.title}</Text>
          <View style={styles.challengeRow}>
            <Text style={styles.challengeTime}>
              Deegan: {formatLapTime(activeChallenge.deegan_time_ms)}
            </Text>
            <Text style={styles.challengeEnd}>
              Ends {formatDate(activeChallenge.end_date)}
            </Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Recent Laps */}
      <Text style={styles.sectionTitle}>Recent Laps</Text>
      {recentLaps.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No laps recorded yet</Text>
          <Text style={styles.emptySubtext}>Hit the Record tab to start tracking!</Text>
        </View>
      ) : (
        recentLaps.map((lap) => (
          <View key={lap.id} style={styles.lapCard}>
            <View style={styles.lapLeft}>
              <Text style={styles.lapTrack}>{lap.track_name || 'Unknown Track'}</Text>
              <Text style={styles.lapDate}>{formatDate(lap.date)}</Text>
            </View>
            <View style={styles.lapRight}>
              <Text style={[styles.lapTime, lap.is_personal_best && styles.lapTimePB]}>
                {formatLapTime(lap.time_ms)}
              </Text>
              {lap.is_personal_best && <Text style={styles.pbBadge}>PB</Text>}
            </View>
          </View>
        ))
      )}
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
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.accent,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  challengeCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderLeftWidth: 3,
    borderLeftColor: colors.gold,
  },
  challengeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gold,
    letterSpacing: 2,
    marginBottom: spacing.xs,
  },
  challengeTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  challengeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  challengeTime: {
    fontSize: 14,
    color: colors.accent,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  challengeEnd: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  emptySubtext: {
    fontSize: 13,
    color: colors.textSecondary,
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
  lapLeft: {},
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
  lapRight: {
    alignItems: 'flex-end',
  },
  lapTime: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  lapTimePB: {
    color: colors.accent,
  },
  pbBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accent,
    marginTop: 2,
  },
});
