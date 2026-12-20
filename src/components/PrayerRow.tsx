import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { PrayerSlot } from '../prayer/calc';
import { categoryStyle, colors } from '../theme';
import { formatTime } from '../utils/format';

interface Props {
  slot: PrayerSlot;
  use24h: boolean;
  active: boolean;
  past: boolean;
}

export function PrayerRow({ slot, use24h, active, past }: Props) {
  const cat = categoryStyle[slot.category];
  const forbidden = slot.category === 'forbidden';

  return (
    <View
      style={[
        styles.row,
        forbidden && styles.rowForbidden,
        active && styles.rowActive,
        past && !active && styles.rowPast,
      ]}>
      <View style={[styles.bar, { backgroundColor: cat.color }]} />
      <View style={styles.main}>
        <View style={styles.titleLine}>
          <Text style={[styles.name, forbidden && { color: colors.danger }]}>
            {slot.name}
          </Text>
          <Text style={styles.arabic}>{slot.arabic}</Text>
          {active && <Text style={styles.nowBadge}>NOW</Text>}
        </View>
        <Text style={styles.note}>{slot.note}</Text>
        {slot.extra && (
          <Text style={styles.extra}>
            {slot.extra.label}: {formatTime(slot.extra.time, use24h)}
          </Text>
        )}
      </View>
      <View style={styles.times}>
        <Text style={[styles.start, forbidden && { color: colors.danger }]}>
          {formatTime(slot.start, use24h)}
        </Text>
        <Text style={styles.end}>until {formatTime(slot.end, use24h)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    marginBottom: 8,
    paddingVertical: 12,
    paddingRight: 14,
    borderWidth: 1,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  rowForbidden: { backgroundColor: colors.dangerSoft },
  rowActive: { borderColor: colors.gold, backgroundColor: colors.surfaceAlt },
  rowPast: { opacity: 0.55 },
  bar: { width: 4, alignSelf: 'stretch', borderRadius: 2, marginRight: 12 },
  main: { flex: 1, paddingRight: 8 },
  titleLine: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  name: { color: colors.text, fontSize: 17, fontWeight: '700' },
  arabic: { color: colors.textMuted, fontSize: 15, marginLeft: 8 },
  nowBadge: {
    marginLeft: 8,
    color: colors.bg,
    backgroundColor: colors.gold,
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  note: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  extra: { color: colors.gold, fontSize: 12, marginTop: 2 },
  times: { alignItems: 'flex-end' },
  start: { color: colors.text, fontSize: 17, fontWeight: '700' },
  end: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
});
