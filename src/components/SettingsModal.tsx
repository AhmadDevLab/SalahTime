import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { homeKeyName, URDU_METHOD_LABELS } from '../i18n/ur';
import {
  HOME_PRAYER_KEYS,
  HomePrayerKey,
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

const min = (v: number) => `${v} منٹ`;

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
              style={[styles.chip, vertical && styles.chipVertical, selected && styles.chipSelected]}>
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Multi-select: tap a prayer to show or hide it on the home board. */
function PrayerToggles({
  hidden,
  onChange,
}: {
  hidden: HomePrayerKey[];
  onChange: (hidden: HomePrayerKey[]) => void;
}) {
  const shownCount = HOME_PRAYER_KEYS.length - hidden.length;
  const toggle = (k: HomePrayerKey) => {
    if (hidden.includes(k)) {
      onChange(hidden.filter(h => h !== k));
    } else if (shownCount > 1) {
      onChange([...hidden, k]); // always keep at least one prayer on the board
    }
  };
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>ہوم اسکرین پر نمازیں</Text>
      <Text style={styles.hint}>
        جو نمازیں آپ دیکھنا چاہتے ہیں انہیں منتخب کریں۔ ({shownCount} / {HOME_PRAYER_KEYS.length})
      </Text>
      <View style={styles.options}>
        {HOME_PRAYER_KEYS.map(k => {
          const on = !hidden.includes(k);
          return (
            <Pressable
              key={k}
              onPress={() => toggle(k)}
              style={[styles.chip, on && styles.chipSelected]}>
              <Text style={[styles.chipText, on && styles.chipTextSelected]}>
                {on ? '✓ ' : ''}
                {homeKeyName(k)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable onPress={() => onChange([])} hitSlop={8}>
        <Text style={styles.link}>سب دکھائیں</Text>
      </Pressable>
    </View>
  );
}

export function SettingsModal({ visible, onClose, settings, resolved, update }: Props) {
  const insets = useSafeAreaInsets();
  const methodOptions: Option<MethodKey | 'auto'>[] = [
    { value: 'auto', label: `خودکار، آپ کے ملک کے مطابق (${URDU_METHOD_LABELS[resolved.method]})` },
    ...(Object.keys(URDU_METHOD_LABELS) as MethodKey[]).map(k => ({
      value: k,
      label: URDU_METHOD_LABELS[k],
    })),
  ];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.done}>محفوظ کریں</Text>
          </Pressable>
          <Text style={styles.title}>ترتیبات</Text>
        </View>
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}>
          <PrayerToggles
            hidden={settings.hiddenPrayers}
            onChange={hiddenPrayers => update({ hiddenPrayers })}
          />
          <Section
            title="عصر کا حساب (مسلک)"
            options={[
              { value: 'auto', label: `خودکار (${resolved.madhab === 'hanafi' ? 'حنفی' : 'شافعی'})` },
              { value: 'hanafi', label: 'حنفی' },
              { value: 'shafi', label: 'شافعی / مالکی / حنبلی' },
            ]}
            value={settings.madhab}
            onChange={v => update({ madhab: v })}
          />
          <Section
            title="حساب کا طریقہ"
            hint="فجر اور عشاء کے لیے سورج کے زاویے اسی سے طے ہوتے ہیں۔"
            options={methodOptions}
            value={settings.method}
            onChange={v => update({ method: v })}
            vertical
          />
          <Section
            title="وقت کا انداز"
            options={[
              { value: false, label: '12 گھنٹے' },
              { value: true, label: '24 گھنٹے' },
            ]}
            value={settings.use24h}
            onChange={v => update({ use24h: v })}
          />
          <Section
            title="طلوعِ آفتاب کے بعد اشراق کا آغاز"
            options={[10, 15, 20, 25].map(v => ({ value: v, label: min(v) }))}
            value={settings.ishraqOffset}
            onChange={v => update({ ishraqOffset: v })}
          />
          <Section
            title="ظہر سے پہلے زوال (مکروہ وقت)"
            options={[5, 10, 15, 20].map(v => ({ value: v, label: min(v) }))}
            value={settings.zawalMinutes}
            onChange={v => update({ zawalMinutes: v })}
          />
          <Section
            title="غروبِ آفتاب سے پہلے مکروہ وقت"
            options={[10, 15, 20].map(v => ({ value: v, label: min(v) }))}
            value={settings.sunsetMakruhMinutes}
            onChange={v => update({ sunsetMakruhMinutes: v })}
          />
          <Section
            title="بلند عرض البلد کا اصول"
            hint="ان علاقوں کے لیے جہاں گرمیوں میں رات بھر شفق رہتی ہے۔"
            options={[
              { value: 'auto', label: 'خودکار' },
              { value: 'middleofthenight', label: 'نصف شب' },
              { value: 'seventhofthenight', label: 'رات کا ساتواں حصہ' },
              { value: 'twilightangle', label: 'شفق کا زاویہ' },
            ]}
            value={settings.highLatitudeRule}
            onChange={v => update({ highLatitudeRule: v })}
          />
          <Section
            title="ہجری تاریخ میں تبدیلی"
            hint="اپنی مقامی رویتِ ہلال کے مطابق کریں۔"
            options={[-2, -1, 0, 1, 2].map(v => ({ value: v, label: v > 0 ? `+${v}` : String(v) }))}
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
  title: { color: colors.text, fontSize: 22, fontWeight: '800' },
  done: { color: colors.gold, fontSize: 16, fontWeight: '700' },
  scroll: { padding: 16 },
  section: { marginBottom: 22 },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '700', marginBottom: 4, textAlign: 'right' },
  hint: { color: colors.textMuted, fontSize: 13, marginBottom: 6, textAlign: 'right' },
  options: { flexDirection: 'row-reverse', flexWrap: 'wrap', marginTop: 6 },
  optionsVertical: { flexDirection: 'column', alignItems: 'stretch' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginLeft: 8,
    marginBottom: 8,
  },
  chipVertical: { marginLeft: 0 },
  chipSelected: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
  chipText: { color: colors.textMuted, fontSize: 15, textAlign: 'right' },
  chipTextSelected: { color: colors.gold, fontWeight: '700' },
  link: { color: colors.gold, fontSize: 14, textAlign: 'right', marginTop: 2 },
});
