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
import type { Challenge } from '../../types';

interface Entry {
  id: string;
  time_ms: number;
  submitted_at: string;
  display_name?: string;
}

export default function ChallengeDetailScreen({ route }: any) {
  const { challengeId } = route.params;
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    const [challengeRes, entriesRes] = await Promise.all([
      supabase.from('challenges').select('*').eq('id', challengeId).single(),
      supabase
        .from('challenge_entries')
        .select('*, profiles(display_name)')
        .eq('challenge_id', challengeId)
        .order('time_ms', { ascending: true })
        .limit(50),
    ]);

    if (challengeRes.data) setChallenge(challengeRes.data);
    if (entriesRes.data) {
      setEntries(
        entriesRes.data.map((e: any) => ({
          ...e,
          display_name: e.profiles?.display_name,
        }))
      );
    }
  };

  useEffect(() => {
    loadData();
  }, [challengeId]);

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
      {challenge && (
        <>
          <View style={styles.header}>
            <View style={styles.statusRow}>
              {challenge.is_active ? (
                <View style={styles.activeBadge}>
                  <Text style={styles.activeBadgeText}>ACTIVE</Text>
                </View>
              ) : (
                <View style={styles.endedBadge}>
                  <Text style={styles.endedBadgeText}>ENDED</Text>
                </View>
              )}
            </View>
            <Text style={styles.title}>{challenge.title}</Text>
            <Text style={styles.dates}>
              {formatDate(challenge.start_date)} - {formatDate(challenge.end_date)}
            </Text>

            <View style={styles.deeganCard}>
              <Text style={styles.deeganLabel}>DEEGAN'S TIME TO BEAT</Text>
              <Text style={styles.deeganTime}>
                {formatLapTime(challenge.deegan_time_ms)}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>LEADERBOARD</Text>

          {entries.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No entries yet</Text>
              <Text style={styles.emptySubtext}>Submit a lap to compete!</Text>
            </View>
          ) : (
            entries.map((entry, index) => {
              const beatDeegan = entry.time_ms < challenge.deegan_time_ms;
              return (
                <View key={entry.id} style={styles.entryRow}>
                  <View style={styles.posContainer}>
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
                  <View style={styles.entryInfo}>
                    <Text style={styles.entryName}>
                      {entry.display_name || 'Anonymous'}
                    </Text>
                    {beatDeegan && (
                      <Text style={styles.beatBadge}>BEAT DEEGAN</Text>
                    )}
                  </View>
                  <Text style={[styles.entryTime, beatDeegan && styles.entryTimeBeat]}>
                    {formatLapTime(entry.time_ms)}
                  </Text>
                </View>
              );
            })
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
  statusRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  activeBadge: {
    backgroundColor: colors.accent + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accent,
    letterSpacing: 1,
  },
  endedBadge: {
    backgroundColor: colors.textSecondary + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  endedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  dates: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  deeganCard: {
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gold,
  },
  deeganLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gold,
    letterSpacing: 2,
    marginBottom: spacing.xs,
  },
  deeganTime: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.gold,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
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
  entryRow: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  posContainer: {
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
  entryInfo: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  entryName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  beatBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accent,
    marginTop: 2,
  },
  entryTime: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  entryTimeBeat: {
    color: colors.accent,
  },
});
