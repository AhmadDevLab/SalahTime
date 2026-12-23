import { computeDay, computeTimeline, findCurrentAndNext } from '../src/prayer/calc';
import { DEFAULT_SETTINGS, resolveSettings } from '../src/prayer/settings';
import { toHijri } from '../src/utils/hijri';

const fmt = (d: Date) => d.toTimeString().slice(0, 5);
const KARACHI = { latitude: 24.8607, longitude: 67.0011 };

describe('prayer calculation', () => {
  it('resolves auto settings by country', () => {
    const pk = resolveSettings(DEFAULT_SETTINGS, 'PK');
    expect(pk.method).toBe('Karachi');
    expect(pk.madhab).toBe('hanafi');
    expect(resolveSettings(DEFAULT_SETTINGS, 'SA').method).toBe('UmmAlQura');
    expect(resolveSettings(DEFAULT_SETTINGS, null).method).toBe('MuslimWorldLeague');
  });

  it('produces all slots in chronological, sensible order (Karachi)', () => {
    const s = resolveSettings(DEFAULT_SETTINGS, 'PK');
    const slots = computeDay(new Date(2026, 11, 20, 12), KARACHI, s);
    console.log(slots.map(x => `${x.name.padEnd(14)} ${fmt(x.start)} - ${fmt(x.end)}`).join('\n'));
    expect(slots.map(x => x.key)).toEqual([
      'tahajjud', 'fajr', 'sunrise', 'ishraq', 'chasht', 'zawal',
      'dhuhr', 'asr', 'sunset', 'maghrib', 'awwabin', 'isha',
    ]);
    for (const sl of slots) {
      expect(sl.end.getTime()).toBeGreaterThan(sl.start.getTime());
    }
  });

  it('shows Jumuah on Friday and finds next prayer', () => {
    const s = resolveSettings(DEFAULT_SETTINGS, 'GB');
    const london = { latitude: 51.5074, longitude: -0.1278 };
    const slots = computeDay(new Date(2026, 11, 18, 12), london, s);
    expect(slots.find(x => x.key === 'dhuhr')!.name).toBe("Jumu'ah");
    const now = new Date(2026, 11, 18, 23, 30);
    const { current, next } = findCurrentAndNext(computeTimeline(now, london, s), now);
    expect(current?.key).toBe('isha');
    expect(next?.key).toBe('tahajjud');
  });

  it('converts to Hijri', () => {
    // 1 Ramadan 1446 AH ≈ 1 March 2025
    const h = toHijri(new Date(2025, 2, 1));
    expect(h.year).toBe(1446);
    expect(h.month).toBe(9);
    expect(Math.abs(h.day - 1)).toBeLessThanOrEqual(1);
  });
});

describe('forbidden times', () => {
  it('detects every forbidden window of the day, and nothing outside them', () => {
    const s = resolveSettings(DEFAULT_SETTINGS, 'PK');
    const day = computeDay(new Date(2026, 11, 20, 12), KARACHI, s);
    const windows = day.filter(x => x.category === 'forbidden');
    expect(windows.map(w => w.key)).toEqual(['sunrise', 'zawal', 'sunset']);
    for (const w of windows) {
      const mid = new Date((w.start.getTime() + w.end.getTime()) / 2);
      const { forbidden } = findCurrentAndNext(computeTimeline(mid, KARACHI, s), mid);
      expect(forbidden?.key).toBe(w.key);
      console.log(`${w.key.padEnd(8)} ${fmt(w.start)}-${fmt(w.end)} → red line ON`);
    }
    const afternoon = new Date(2026, 11, 20, 14, 0);
    expect(findCurrentAndNext(computeTimeline(afternoon, KARACHI, s), afternoon).forbidden).toBeNull();
  });
});
