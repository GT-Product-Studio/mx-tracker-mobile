import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { colors, spacing } from '../../lib/theme';
import type { Profile } from '../../types';

const RIDING_LEVELS = ['beginner', 'intermediate', 'advanced', 'pro'] as const;

export default function EditProfileScreen({ navigation }: any) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    display_name: '',
    location: '',
    bike_make: '',
    bike_model: '',
    bike_year: '',
    riding_level: 'beginner' as Profile['riding_level'],
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();
    if (data) {
      setForm({
        display_name: data.display_name || '',
        location: data.location || '',
        bike_make: data.bike_make || '',
        bike_model: data.bike_model || '',
        bike_year: data.bike_year?.toString() || '',
        riding_level: data.riding_level || 'beginner',
      });
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!user) return;
    if (!form.display_name.trim()) {
      Alert.alert('Error', 'Display name is required');
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: form.display_name.trim(),
        location: form.location.trim(),
        bike_make: form.bike_make.trim(),
        bike_model: form.bike_model.trim(),
        bike_year: form.bike_year ? parseInt(form.bike_year) : null,
        riding_level: form.riding_level,
      })
      .eq('user_id', user.id);

    setSaving(false);
    if (error) {
      Alert.alert('Error', 'Failed to save profile');
    } else {
      Alert.alert('Saved', 'Profile updated successfully');
      navigation.goBack();
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Display Name</Text>
      <TextInput
        style={styles.input}
        value={form.display_name}
        onChangeText={(v) => setForm({ ...form, display_name: v })}
        placeholderTextColor={colors.textSecondary}
        placeholder="Your name"
      />

      <Text style={styles.label}>Location</Text>
      <TextInput
        style={styles.input}
        value={form.location}
        onChangeText={(v) => setForm({ ...form, location: v })}
        placeholderTextColor={colors.textSecondary}
        placeholder="City, State"
      />

      <Text style={styles.label}>Riding Level</Text>
      <View style={styles.levelRow}>
        {RIDING_LEVELS.map((level) => (
          <TouchableOpacity
            key={level}
            style={[styles.levelChip, form.riding_level === level && styles.levelChipActive]}
            onPress={() => setForm({ ...form, riding_level: level })}
          >
            <Text style={[styles.levelText, form.riding_level === level && styles.levelTextActive]}>
              {level.charAt(0).toUpperCase() + level.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Bike Make</Text>
      <TextInput
        style={styles.input}
        value={form.bike_make}
        onChangeText={(v) => setForm({ ...form, bike_make: v })}
        placeholderTextColor={colors.textSecondary}
        placeholder="e.g. Honda, KTM, Yamaha"
      />

      <Text style={styles.label}>Bike Model</Text>
      <TextInput
        style={styles.input}
        value={form.bike_model}
        onChangeText={(v) => setForm({ ...form, bike_model: v })}
        placeholderTextColor={colors.textSecondary}
        placeholder="e.g. CRF450R"
      />

      <Text style={styles.label}>Bike Year</Text>
      <TextInput
        style={styles.input}
        value={form.bike_year}
        onChangeText={(v) => setForm({ ...form, bike_year: v })}
        placeholderTextColor={colors.textSecondary}
        placeholder="e.g. 2024"
        keyboardType="numeric"
      />

      <TouchableOpacity
        style={[styles.saveButton, saving && styles.buttonDisabled]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color={colors.background} />
        ) : (
          <Text style={styles.saveButtonText}>SAVE PROFILE</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: 8,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  levelRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  levelChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  levelChipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  levelText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  levelTextActive: {
    color: colors.background,
  },
  saveButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: colors.background,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
