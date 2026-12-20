import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  METHOD_LABELS,
  MethodKey,
  ResolvedSettings,
  Settings,
} from '../prayer/settings';
import { colors } from '../theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  settings: Settings;
  resolved: ResolvedSettings;
  update: (patch: Partial<Settings>) => void;
}

interface Option<T> {
  value: T;
  label: string;
}

function Section<T extends string | number | boolean>({
  title,
  hint,
  options,
  value,
  onChange,
  vertical,
}: {
  title: string;
  hint?: string;
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  vertical?: boolean;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {hint && <Text style={styles.hint}>{hint}</Text>}
      <View style={[styles.options, vertical && styles.optionsVertical]}>
        {options.map(o => {
          const selected = o.value === value;
          return (
            <Pressable
              key={String(o.value)}
              onPress={() => onChange(o.value)}
              style={[
                styles.chip,
                vertical && styles.chipVertical,
                selected && styles.chipSelected,
              ]}>
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function SettingsModal({ visible, onClose, settings, resolved, update }: Props) {
  const insets = useSafeAreaInsets();
  const methodOptions: Option<MethodKey | 'auto'>[] = [
    { value: 'auto', label: `Auto for my country (${METHOD_LABELS[resolved.method]})` },
    ...(Object.keys(METHOD_LABELS) as MethodKey[]).map(k => ({
      value: k,
      label: METHOD_LABELS[k],
    })),
  ];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.done}>Done</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}>
          <Section
            title="Asr calculation (madhab)"
            options={[
              { value: 'auto', label: `Auto (${resolved.madhab === 'hanafi' ? 'Hanafi' : "Shafi'i"})` },
              { value: 'shafi', label: "Shafi'i / Maliki / Hanbali" },
              { value: 'hanafi', label: 'Hanafi' },
            ]}
            value={settings.madhab}
            onChange={v => update({ madhab: v })}
          />
          <Section
            title="Calculation method"
            hint="Sets the sun angles used for Fajr and Isha."
            options={methodOptions}
            value={settings.method}
            onChange={v => update({ method: v })}
            vertical
          />
          <Section
            title="Time format"
            options={[
              { value: false, label: '12-hour' },
              { value: true, label: '24-hour' },
            ]}
            value={settings.use24h}
            onChange={v => update({ use24h: v })}
          />
          <Section
            title="Ishraq starts after sunrise"
            options={[10, 15, 20, 25].map(v => ({ value: v, label: `${v} min` }))}
            value={settings.ishraqOffset}
            onChange={v => update({ ishraqOffset: v })}
          />
          <Section
            title="Zawal (forbidden) before Dhuhr"
            options={[5, 10, 15, 20].map(v => ({ value: v, label: `${v} min` }))}
            value={settings.zawalMinutes}
            onChange={v => update({ zawalMinutes: v })}
          />
          <Section
            title="Forbidden time before sunset"
            options={[10, 15, 20].map(v => ({ value: v, label: `${v} min` }))}
            value={settings.sunsetMakruhMinutes}
            onChange={v => update({ sunsetMakruhMinutes: v })}
          />
          <Section
            title="High latitude rule"
            hint="For places where twilight lasts all night in summer."
            options={[
              { value: 'auto', label: 'Auto' },
              { value: 'middleofthenight', label: 'Middle of night' },
              { value: 'seventhofthenight', label: 'Seventh of night' },
              { value: 'twilightangle', label: 'Twilight angle' },
            ]}
            value={settings.highLatitudeRule}
            onChange={v => update({ highLatitudeRule: v })}
          />
          <Section
            title="Hijri date adjustment"
            hint="Match your local moon sighting."
            options={[-2, -1, 0, 1, 2].map(v => ({
              value: v,
              label: v > 0 ? `+${v}` : String(v),
            }))}
            value={settings.hijriAdjust}
            onChange={v => update({ hijriAdjust: v })}
          />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { color: colors.text, fontSize: 20, fontWeight: '800' },
  done: { color: colors.gold, fontSize: 16, fontWeight: '700' },
  section: { marginBottom: 22 },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '700', marginBottom: 4 },
  hint: { color: colors.textMuted, fontSize: 12, marginBottom: 6 },
  options: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  optionsVertical: { flexDirection: 'column' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
    marginBottom: 8,
  },
  chipVertical: { marginRight: 0 },
  chipSelected: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
  chipText: { color: colors.textMuted, fontSize: 14 },
  chipTextSelected: { color: colors.gold, fontWeight: '700' },
});
