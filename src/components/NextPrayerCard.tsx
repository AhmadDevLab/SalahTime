import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { PrayerSlot } from '../prayer/calc';
import { colors } from '../theme';
import { formatCountdown, formatTime } from '../utils/format';

interface Props {
  now: Date;
  current: PrayerSlot | null;
  next: PrayerSlot | null;
  forbidden: PrayerSlot | null;
  use24h: boolean;
}

export function NextPrayerCard({ now, current, next, forbidden, use24h }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.flex}>
          <Text style={styles.label}>CURRENT</Text>
          <Text style={styles.current}>{current?.name ?? '—'}</Text>
          {current && (
            <Text style={styles.sub}>
              ends {formatTime(current.end, use24h)} ·{' '}
              {formatCountdown(current.end.getTime() - now.getTime())} left
            </Text>
          )}
        </View>
        <View style={[styles.flex, styles.right]}>
          <Text style={styles.label}>NEXT</Text>
          <Text style={styles.next}>{next?.name ?? '—'}</Text>
          {next && (
            <Text style={styles.sub}>at {formatTime(next.start, use24h)}</Text>
          )}
        </View>
      </View>
      {next && (
        <View style={styles.countdownBox}>
          <Text style={styles.countdown}>
            {formatCountdown(next.start.getTime() - now.getTime())}
          </Text>
          <Text style={styles.countdownLabel}>until {next.name}</Text>
        </View>
      )}
      {forbidden && (
        <View style={styles.warn}>
          <Text style={styles.warnText}>
            ⚠ Makruh time ({forbidden.name}) until{' '}
            {formatTime(forbidden.end, use24h)}. Avoid voluntary prayer.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  top: { flexDirection: 'row' },
  flex: { flex: 1 },
  right: { alignItems: 'flex-end' },
  label: { color: colors.textMuted, fontSize: 11, letterSpacing: 1.2, fontWeight: '700' },
  current: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 2 },
  next: { color: colors.gold, fontSize: 22, fontWeight: '800', marginTop: 2 },
  sub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  countdownBox: {
    marginTop: 14,
    backgroundColor: colors.goldSoft,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  countdown: {
    color: colors.gold,
    fontSize: 34,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  countdownLabel: { color: colors.text, fontSize: 13, marginTop: 2 },
  warn: {
    marginTop: 12,
    backgroundColor: colors.dangerSoft,
    borderRadius: 10,
    padding: 10,
  },
  warnText: { color: colors.danger, fontSize: 13, fontWeight: '600' },
});
