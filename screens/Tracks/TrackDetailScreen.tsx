import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  RefreshControl,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { colors, spacing } from '../../lib/theme';
import { formatLapTime, formatDate } from '../../lib/format';
import type { Track, Lap } from '../../types';

interface LeaderboardEntry extends Lap {
  display_name?: string;
  avatar_url?: string;
}

export default function TrackDetailScreen({ route }: any) {
  const { trackId } = route.params;
  const [track, setTrack] = useState<Track | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    const [trackRes, lapsRes] = await Promise.all([
      supabase.from('tracks').select('*').eq('id', trackId).single(),
      supabase
        .from('laps')
        .select('*, profiles(display_name, avatar_url)')
        .eq('track_id', trackId)
        .order('time_ms', { ascending: true })
        .limit(50),
    ]);

    if (trackRes.data) setTrack(trackRes.data);
    if (lapsRes.data) {
      // De-dupe: keep best time per user
      const bestByUser = new Map<string, LeaderboardEntry>();
      for (const lap of lapsRes.data) {
        const entry: LeaderboardEntry = {
          ...lap,
          display_name: (lap as any).profiles?.display_name,
          avatar_url: (lap as any).profiles?.avatar_url,
        };
        const existing = bestByUser.get(lap.user_id);
        if (!existing || lap.time_ms < existing.time_ms) {
          bestByUser.set(lap.user_id, entry);
        }
      }
      const sorted = Array.from(bestByUser.values()).sort((a, b) => a.time_ms - b.time_ms);
      setLeaderboard(sorted);
    }
  };

  useEffect(() => {
    loadData();
  }, [trackId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const typeLabel = (t: string) =>
    t === 'motocross' ? 'Motocross' : t === 'supercross' ? 'Supercross' : 'Practice';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      {track && (
        <>
          <View style={styles.header}>
            <Text style={styles.trackName}>{track.name}</Text>
            <Text style={styles.trackLocation}>
              {track.location_city}, {track.location_state}
            </Text>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Text style={styles.metaValue}>{typeLabel(track.type)}</Text>
                <Text style={styles.metaLabel}>Type</Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaValue}>{track.difficulty}/10</Text>
                <Text style={styles.metaLabel}>Difficulty</Text>
              </View>
            </View>
          </View>

          <Text style={styles.sectionTitle}>LEADERBOARD</Text>

          {leaderboard.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No laps recorded yet</Text>
              <Text style={styles.emptySubtext}>Be the first to set a time!</Text>
            </View>
          ) : (
            leaderboard.map((entry, index) => (
              <View key={entry.id} style={styles.leaderRow}>
                <View style={styles.positionContainer}>
                  <Text
                    style={[
                      styles.position,
                      index === 0 && styles.posGold,
                      index === 1 && styles.posSilver,
                      index === 2 && styles.posBronze,
                    ]}
                  >
                    {index + 1}
                  </Text>
                </View>
                <View style={styles.riderInfo}>
                  <Text style={styles.riderName}>
                    {entry.display_name || 'Anonymous Rider'}
                  </Text>
                  <Text style={styles.lapDate}>{formatDate(entry.date)}</Text>
                </View>
                <Text style={styles.lapTime}>{formatLapTime(entry.time_ms)}</Text>
              </View>
            ))
          )}
        </>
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
  header: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  trackName: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  trackLocation: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    marginTop: spacing.md,
    gap: spacing.lg,
  },
  metaItem: {},
  metaValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.accent,
  },
  metaLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 2,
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
  },
  emptySubtext: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  leaderRow: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  positionContainer: {
    width: 32,
    alignItems: 'center',
  },
  position: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  posGold: { color: colors.gold },
  posSilver: { color: '#C0C0C0' },
  posBronze: { color: '#CD7F32' },
  riderInfo: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  riderName: {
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
});
