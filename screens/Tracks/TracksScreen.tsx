import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { colors, spacing } from '../../lib/theme';
import type { Track } from '../../types';

export default function TracksScreen({ navigation }: any) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [filtered, setFiltered] = useState<Track[]>([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<string | null>(null);

  const loadTracks = async () => {
    const { data } = await supabase
      .from('tracks')
      .select('*')
      .order('name');
    if (data) {
      setTracks(data);
      applyFilter(data, search, filter);
    }
  };

  const applyFilter = (list: Track[], query: string, type: string | null) => {
    let result = list;
    if (query) {
      const q = query.toLowerCase();
      result = result.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.location_city.toLowerCase().includes(q) ||
          t.location_state.toLowerCase().includes(q)
      );
    }
    if (type) result = result.filter((t) => t.type === type);
    setFiltered(result);
  };

  useEffect(() => {
    loadTracks();
  }, []);

  useEffect(() => {
    applyFilter(tracks, search, filter);
  }, [search, filter]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTracks();
    setRefreshing(false);
  };

  const typeFilters = [
    { label: 'All', value: null },
    { label: 'MX', value: 'motocross' },
    { label: 'SX', value: 'supercross' },
    { label: 'Practice', value: 'practice' },
  ];

  const difficultyLabel = (d: number) => {
    if (d <= 2) return 'Easy';
    if (d <= 4) return 'Medium';
    if (d <= 6) return 'Hard';
    if (d <= 8) return 'Expert';
    return 'Pro';
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.searchInput}
        placeholder="Search tracks..."
        placeholderTextColor={colors.textSecondary}
        value={search}
        onChangeText={setSearch}
      />

      <View style={styles.filterRow}>
        {typeFilters.map((f) => (
          <TouchableOpacity
            key={f.label}
            style={[styles.filterChip, filter === f.value && styles.filterChipActive]}
            onPress={() => setFilter(f.value)}
          >
            <Text style={[styles.filterText, filter === f.value && styles.filterTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.trackCard}
            onPress={() => navigation.navigate('TrackDetail', { trackId: item.id, trackName: item.name })}
          >
            <View style={styles.trackHeader}>
              <Text style={styles.trackName}>{item.name}</Text>
              <View style={[styles.typeBadge, item.type === 'supercross' && styles.sxBadge]}>
                <Text style={styles.typeText}>
                  {item.type === 'motocross' ? 'MX' : item.type === 'supercross' ? 'SX' : 'PRAC'}
                </Text>
              </View>
            </View>
            <Text style={styles.trackLocation}>
              {item.location_city}, {item.location_state}
            </Text>
            <View style={styles.trackFooter}>
              <Text style={styles.difficulty}>
                Difficulty: {difficultyLabel(item.difficulty)} ({item.difficulty}/10)
              </Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No tracks found</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchInput: {
    backgroundColor: colors.card,
    borderRadius: 8,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text,
    margin: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  filterText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  filterTextActive: {
    color: colors.background,
  },
  list: {
    padding: spacing.md,
    paddingTop: 0,
  },
  trackCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  trackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trackName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  typeBadge: {
    backgroundColor: colors.accent + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  sxBadge: {
    backgroundColor: colors.gold + '20',
  },
  typeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
  },
  trackLocation: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  trackFooter: {
    flexDirection: 'row',
    marginTop: spacing.sm,
  },
  difficulty: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  empty: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 16,
  },
});
