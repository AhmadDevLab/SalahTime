import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NextPrayerCard } from './components/NextPrayerCard';
import { PrayerRow } from './components/PrayerRow';
import { SettingsModal } from './components/SettingsModal';
import { useLocation } from './hooks/useLocation';
import { useNow } from './hooks/useNow';
import { useSettings } from './hooks/useSettings';
import {
  computeDay,
  computeTimeline,
  findCurrentAndNext,
  localNoon,
  qiblaDirection,
} from './prayer/calc';
import { METHOD_LABELS, resolveSettings } from './prayer/settings';
import { categoryStyle, colors } from './theme';
import { compassPoint, formatGregorian } from './utils/format';
import { formatHijri } from './utils/hijri';

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const now = useNow();
  const [settings, update] = useSettings();
  const { location, status, error, refresh } = useLocation();
  const [dayOffset, setDayOffset] = useState(0);
  const [showSettings, setShowSettings] = useState(false);

  const resolved = useMemo(
    () => resolveSettings(settings, location?.countryCode),
    [settings, location?.countryCode],
  );

  // Changes once per day, so the memoised calculations below only rerun at midnight.
  const todayKey = localNoon(now).getTime();
  const selectedDate = useMemo(
    () => localNoon(new Date(todayKey), dayOffset),
    [todayKey, dayOffset],
  );

  const slots = useMemo(
    () => (location ? computeDay(selectedDate, location, resolved) : []),
    [selectedDate, location, resolved],
  );

  const timeline = useMemo(
    () => (location ? computeTimeline(new Date(todayKey), location, resolved) : []),
    [todayKey, location, resolved],
  );
  const { current, next, forbidden } = findCurrentAndNext(timeline, now);

  const qibla = location ? qiblaDirection(location) : null;
  const isToday = dayOffset === 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text style={styles.appName}>Salah Time</Text>
          <Pressable onPress={refresh} hitSlop={8} style={styles.locationLine}>
            <Text style={styles.pin}>📍</Text>
            <Text style={styles.location} numberOfLines={1}>
              {location?.label ?? (status === 'loading' ? 'Finding your location…' : 'Location unavailable')}
            </Text>
            {status === 'loading' && (
              <ActivityIndicator size="small" color={colors.gold} style={styles.spinner} />
            )}
          </Pressable>
        </View>
        <Pressable onPress={() => setShowSettings(true)} hitSlop={12} style={styles.gearBtn}>
          <Text style={styles.gear}>⚙︎</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={
          <RefreshControl
            refreshing={status === 'loading' && !!location}
            onRefresh={refresh}
            tintColor={colors.gold}
          />
        }>
        {error && (
          <Pressable style={styles.error} onPress={refresh}>
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.errorRetry}>Tap to retry</Text>
          </Pressable>
        )}

        {!location && status === 'loading' && (
          <View style={styles.empty}>
            <ActivityIndicator size="large" color={colors.gold} />
            <Text style={styles.emptyText}>Getting your location to calculate prayer times…</Text>
          </View>
        )}

        {location && (
          <>
            {isToday && (
              <NextPrayerCard
                now={now}
                current={current}
                next={next}
                forbidden={forbidden}
                use24h={settings.use24h}
              />
            )}

            <View style={styles.dateNav}>
              <Pressable onPress={() => setDayOffset(d => d - 1)} hitSlop={10} style={styles.navBtn}>
                <Text style={styles.navArrow}>‹</Text>
              </Pressable>
              <Pressable onPress={() => setDayOffset(0)} style={styles.dateCenter}>
                <Text style={styles.gregorian}>{formatGregorian(selectedDate)}</Text>
                <Text style={styles.hijri}>{formatHijri(selectedDate, settings.hijriAdjust)}</Text>
                {!isToday && <Text style={styles.backToday}>Tap to return to today</Text>}
              </Pressable>
              <Pressable onPress={() => setDayOffset(d => d + 1)} hitSlop={10} style={styles.navBtn}>
                <Text style={styles.navArrow}>›</Text>
              </Pressable>
            </View>

            <View style={styles.legend}>
              {Object.values(categoryStyle).map(c => (
                <View key={c.label} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: c.color }]} />
                  <Text style={styles.legendText}>{c.label}</Text>
                </View>
              ))}
            </View>

            {slots.map(slot => (
              <PrayerRow
                key={slot.key}
                slot={slot}
                use24h={settings.use24h}
                active={
                  isToday &&
                  current?.key === slot.key &&
                  current.start.getTime() === slot.start.getTime()
                }
                past={isToday && slot.end.getTime() < now.getTime()}
              />
            ))}

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                {METHOD_LABELS[resolved.method]} · Asr: {resolved.madhab === 'hanafi' ? 'Hanafi' : "Shafi'i"}
              </Text>
              {qibla !== null && (
                <Text style={styles.footerText}>
                  Qibla: {qibla.toFixed(1)}° {compassPoint(qibla)} from true North
                </Text>
              )}
              <Text style={styles.footerText}>
                {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      <SettingsModal
        visible={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        resolved={resolved}
        update={update}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  appName: { color: colors.gold, fontSize: 24, fontWeight: '800' },
  locationLine: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  pin: { fontSize: 13, marginRight: 4 },
  location: { color: colors.textMuted, fontSize: 14, flexShrink: 1 },
  spinner: { marginLeft: 6 },
  gearBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gear: { color: colors.text, fontSize: 22 },
  content: { paddingHorizontal: 16 },
  error: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: colors.danger, fontSize: 14 },
  errorRetry: { color: colors.text, fontSize: 12, marginTop: 4, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: 80 },
  emptyText: { color: colors.textMuted, marginTop: 16, textAlign: 'center' },
  dateNav: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navArrow: { color: colors.text, fontSize: 26, lineHeight: 28 },
  dateCenter: { flex: 1, alignItems: 'center' },
  gregorian: { color: colors.text, fontSize: 16, fontWeight: '700' },
  hijri: { color: colors.gold, fontSize: 13, marginTop: 2 },
  backToday: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', marginRight: 14, marginBottom: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  legendText: { color: colors.textMuted, fontSize: 12 },
  footer: { marginTop: 12, alignItems: 'center' },
  footerText: { color: colors.textMuted, fontSize: 12, marginTop: 3, textAlign: 'center' },
});
