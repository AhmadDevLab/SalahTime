import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LED, SegmentDisplay } from '../components/led/SegmentDisplay';
import { Marquee } from '../components/led/Marquee';
import { SettingsModal } from '../components/SettingsModal';
import { useLocation } from '../hooks/useLocation';
import { useNow } from '../hooks/useNow';
import { useSettings } from '../hooks/useSettings';
import {
  computeDay,
  computeTimeline,
  findCurrentAndNext,
  localNoon,
  PrayerSlot,
  qiblaDirection,
} from '../prayer/calc';
import {
  HOME_PRAYER_KEYS,
  HomePrayerKey,
  resolveSettings,
} from '../prayer/settings';
import {
  KALIMA,
  ur,
  urduName,
  URDU_DAYS,
  URDU_HIJRI_MONTHS,
  URDU_METHOD_LABELS,
  URDU_MONTHS,
} from '../i18n/ur';
import { formatTime } from '../utils/format';
import { toHijri } from '../utils/hijri';

/**
 * TEST ONLY: set to `true` to always show the red "وقتِ ممنوع" line (using
 * today's Zawal time) so you can check how it looks. Set back to `false` when done.
 * Wrapped in __DEV__, so it never shows in a release build.
 */
const TEST_SHOW_FORBIDDEN_LINE = false;

/** Home-board key of a slot: Friday's Dhuhr counts as Jumu'ah. */
const homeKey = (s: PrayerSlot) =>
  s.key === 'dhuhr' && s.name.startsWith('Jumu') ? 'jumuah' : s.key;

const pad = (n: number) => String(n).padStart(2, '0');

/** "h:mm" for the segment display, with a blank (ghost) leading digit. */
function segTime(d: Date, use24h: boolean) {
  const h = use24h ? d.getHours() : d.getHours() % 12 || 12;
  return `${h < 10 ? ' ' : ''}${h}:${pad(d.getMinutes())}`;
}

/** "h:mm" duration for the segment display. */
function segDuration(ms: number) {
  const m = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(m / 60);
  return `${h < 10 ? ' ' : ''}${h}:${pad(m % 60)}`;
}

/** "h:mm:ss" countdown for the segment display. */
function segCountdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  return `${h < 10 ? ' ' : ''}${h}:${pad(Math.floor((s % 3600) / 60))}:${pad(
    s % 60,
  )}`;
}

export function LedHomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const now = useNow();
  const [settings, update] = useSettings();
  const { location, status, error, refresh } = useLocation();
  const [showSettings, setShowSettings] = useState(false);

  const resolved = useMemo(
    () => resolveSettings(settings, location?.countryCode),
    [settings, location?.countryCode],
  );

  // Changes once per day, so the calculations below only rerun at midnight.
  const todayKey = localNoon(now).getTime();

  const hidden = settings.hiddenPrayers;

  const { rows, jumuah, timeline } = useMemo(() => {
    if (!location) {
      return { rows: [], jumuah: null, timeline: [] };
    }
    const shown = (k: string) => !hidden.includes(k as HomePrayerKey);
    const today = new Date(todayKey);
    const day = computeDay(today, location, resolved);
    const fridayOffset = (5 - today.getDay() + 7) % 7;
    const friday = computeDay(
      localNoon(today, fridayOffset),
      location,
      resolved,
    );
    return {
      rows: HOME_PRAYER_KEYS.filter(k => k !== 'jumuah' && shown(k))
        .map(k => day.find(s => s.key === k))
        .filter((s): s is PrayerSlot => !!s),
      jumuah: shown('jumuah')
        ? friday.find(s => s.key === 'dhuhr') ?? null
        : null,
      // Hidden prayers are skipped for "current / next", but forbidden times always count.
      timeline: computeTimeline(today, location, resolved).filter(
        s => s.category === 'forbidden' || shown(homeKey(s)),
      ),
    };
  }, [todayKey, location, resolved, hidden]);

  const found = findCurrentAndNext(timeline, now);
  const { current, next } = found;
  const forbidden =
    found.forbidden ??
    (__DEV__ && TEST_SHOW_FORBIDDEN_LINE
      ? timeline.find(
          sl =>
            sl.key === 'zawal' && sl.start.getTime() >= todayKey - 12 * 3600000,
        ) ?? null
      : null);

  const use24h = settings.use24h;
  // Bidi isolate keeps "5:38 AM" in the right order inside Urdu sentences.
  const t = (d: Date) => `\u2066${formatTime(d, use24h)}\u2069`;

  const hijri = toHijri(now, settings.hijriAdjust);
  const qibla = location ? qiblaDirection(location) : null;
  const colonOn = now.getSeconds() % 2 === 0;

  // Sizes scale with screen width so the board fits phones and tablets.
  const clockH = Math.min(78, width * 0.15);
  const rowH = Math.min(40, Math.max(24, width * 0.075));
  const h12 = use24h ? now.getHours() : now.getHours() % 12 || 12;
  const isCurrent = (s: PrayerSlot) =>
    current?.key === s.key && current.start.getTime() === s.start.getTime();

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => setShowSettings(true)}
          hitSlop={12}
          style={styles.gearBtn}
        >
          <Text style={styles.gear}>⚙︎</Text>
        </Pressable>
        <Pressable onPress={refresh} style={styles.locationWrap} hitSlop={8}>
          {status === 'loading' && (
            <ActivityIndicator size="small" color={LED.amber} />
          )}
          <Text style={styles.location} numberOfLines={1}>
            {location?.label ??
              (status === 'loading'
                ? ur.findingLocation
                : ur.locationUnavailable)}{' '}
            📍
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 20 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={status === 'loading' && !!location}
            onRefresh={refresh}
            tintColor={LED.amber}
          />
        }
      >
        {error && (
          <Pressable style={styles.error} onPress={refresh}>
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.errorRetry}>{ur.retry}</Text>
          </Pressable>
        )}

        <View style={styles.panel}>
          <Text style={styles.kalima}>{KALIMA}</Text>

          {/* Big red clock */}
          <View style={[styles.box, styles.clockRow]}>
            <SegmentDisplay
              text={`${h12 < 10 ? ' ' : ''}${h12}:${pad(now.getMinutes())}`}
              height={clockH}
              color={LED.red}
              ghost={LED.redGhost}
              colonOn={colonOn}
            />
            <SegmentDisplay
              text={pad(now.getSeconds())}
              height={clockH * 0.62}
              color={LED.red}
              ghost={LED.redGhost}
            />
          </View>

          <View style={styles.dateRow}>
            <Text style={styles.dateText}>
              {hijri.day} {URDU_HIJRI_MONTHS[hijri.month - 1]} {hijri.year}ھ
            </Text>
            <Text style={styles.dateText}>
              {URDU_DAYS[now.getDay()]}، {now.getDate()}{' '}
              {URDU_MONTHS[now.getMonth()]} {now.getFullYear()}
            </Text>
          </View>

          {!location && status === 'loading' && (
            <ActivityIndicator
              size="large"
              color={LED.green}
              style={styles.loader}
            />
          )}

          {location && (
            <>
              {/* Remaining time to next prayer */}
              <View style={styles.row}>
                <View style={[styles.box, styles.digitBox]}>
                  <SegmentDisplay
                    text={
                      next
                        ? segCountdown(next.start.getTime() - now.getTime())
                        : ' -:--:--'
                    }
                    height={rowH * 0.8}
                    color={LED.amber}
                    ghost={LED.amberGhost}
                  />
                </View>
                <View style={styles.label}>
                  <Text style={styles.labelSmall}>{ur.nextPrayer}</Text>
                  <Text style={[styles.labelMain, { color: LED.amber }]}>
                    {next ? urduName(next) : '—'}
                  </Text>
                  <Text style={styles.labelSmall}>{ur.remaining}</Text>
                </View>
              </View>

              {rows.map(s => (
                <PrayerLedRow
                  key={s.key}
                  slot={s}
                  rowH={rowH}
                  use24h={use24h}
                  active={isCurrent(s)}
                  endLabel={`${ur.until} ${t(s.end)}`}
                />
              ))}
              {jumuah && (
                <PrayerLedRow
                  slot={{ ...jumuah, name: "Jumu'ah" }}
                  rowH={rowH}
                  use24h={use24h}
                  active={false}
                  endLabel={`${URDU_DAYS[5]}، ${jumuah.start.getDate()} ${
                    URDU_MONTHS[jumuah.start.getMonth()]
                  }`}
                />
              )}

              {/* Red moving line, shown only while a forbidden time is running */}
              {forbidden && (
                <View style={styles.gapTop}>
                  <Marquee
                    text={ur.forbiddenLine(
                      urduName(forbidden),
                      t(forbidden.start),
                      t(forbidden.end),
                    )}
                    color={LED.red}
                  />
                </View>
              )}

              {/* Bottom row: Hijri day + time left in the current prayer */}
              <View style={[styles.row, styles.gapTop]}>
                <View style={[styles.box, styles.hijriBox]}>
                  <SegmentDisplay
                    text={pad(hijri.day)}
                    height={rowH * 0.8}
                    color={LED.red}
                    ghost={LED.redGhost}
                  />
                  <Text style={styles.hijriLabel}>
                    {URDU_HIJRI_MONTHS[hijri.month - 1]}
                  </Text>
                </View>
                <View style={[styles.box, styles.limitBox]}>
                  <SegmentDisplay
                    text={
                      current
                        ? segDuration(current.end.getTime() - now.getTime())
                        : ' -:--'
                    }
                    height={rowH * 0.8}
                  />
                </View>
                <View style={styles.labelCompact}>
                  <Text style={styles.labelMainSmall}>{ur.timeLimit}</Text>
                  <Text style={styles.labelSmall}>
                    {current ? urduName(current) : '—'}
                  </Text>
                </View>
              </View>
            </>
          )}
        </View>

        {location && (
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              {URDU_METHOD_LABELS[resolved.method]} · عصر:{' '}
              {resolved.madhab === 'hanafi' ? 'حنفی' : 'شافعی'}
            </Text>
            {qibla !== null && (
              <Text style={styles.footerText}>
                {ur.qibla}: {ur.fromNorth} {qibla.toFixed(1)}°
              </Text>
            )}
          </View>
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

function PrayerLedRow({
  slot,
  rowH,
  use24h,
  active,
  endLabel,
}: {
  slot: PrayerSlot;
  rowH: number;
  use24h: boolean;
  active: boolean;
  endLabel: string;
}) {
  return (
    <View style={[styles.row, active && styles.rowActive]}>
      <View style={[styles.box, styles.digitBox]}>
        <SegmentDisplay text={segTime(slot.start, use24h)} height={rowH} />
      </View>
      <View style={styles.label}>
        <View style={styles.labelLine}>
          {active && <Text style={styles.nowBadge}>{ur.now}</Text>}
          <Text style={[styles.labelMain, active && { color: LED.amber }]}>
            {urduName(slot)}
          </Text>
        </View>
        <Text style={styles.labelSmall}>{endLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  scroll: { padding: 10 },
  loader: { marginVertical: 40 },
  gapTop: { marginTop: 10 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  gearBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#14161A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gear: { color: '#fff', fontSize: 20 },
  locationWrap: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 6,
  },
  location: {
    color: '#C9CED6',
    fontSize: 15,
    flexShrink: 1,
    textAlign: 'right',
  },
  error: {
    backgroundColor: 'rgba(255,45,31,0.12)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  errorText: { color: LED.red, fontSize: 15, textAlign: 'right' },
  errorRetry: { color: '#fff', fontSize: 13, marginTop: 4, textAlign: 'right' },
  panel: {
    backgroundColor: '#0E1013',
    borderRadius: 10,
    borderWidth: 6,
    borderColor: '#1B1E23',
    padding: 10,
    shadowColor: '#000',
    shadowOpacity: 0.8,
    shadowRadius: 12,
    elevation: 10,
  },
  kalima: {
    color: '#fff',
    fontSize: 24,
    textAlign: 'center',
    fontWeight: '700',
    marginBottom: 8,
    textShadowColor: 'rgba(255,255,255,0.6)',
    textShadowRadius: 6,
  },
  box: {
    backgroundColor: '#050505',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#1F2226',
  },
  clockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 8,
  },
  dateText: { color: '#E8E8E8', fontSize: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    borderRadius: 6,
  },
  rowActive: { backgroundColor: 'rgba(255,198,46,0.10)' },
  digitBox: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    minWidth: '58%',
    alignItems: 'center',
  },
  label: { flex: 1, alignItems: 'flex-end', paddingRight: 4 },
  labelLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  labelMain: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '800',
    textShadowColor: 'rgba(255,255,255,0.45)',
    textShadowRadius: 5,
  },
  labelMainSmall: { color: '#fff', fontSize: 18, fontWeight: '800' },
  labelSmall: { color: '#B9BEC6', fontSize: 12, textAlign: 'right' },
  nowBadge: {
    backgroundColor: LED.amber,
    color: '#000',
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    overflow: 'hidden',
  },
  hijriBox: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    alignItems: 'center',
    marginRight: 8,
  },
  hijriLabel: { color: LED.red, fontSize: 11, marginTop: 4 },
  limitBox: { paddingVertical: 8, paddingHorizontal: 10, alignItems: 'center' },
  labelCompact: { flex: 1, alignItems: 'flex-end' },
  footer: { marginTop: 12, alignItems: 'center' },
  footerText: { color: '#7D838C', fontSize: 12, marginTop: 3 },
});
