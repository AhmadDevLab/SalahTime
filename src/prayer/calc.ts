import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  PrayerTimes,
  Qibla,
  SunnahTimes,
} from 'adhan';
import type { ResolvedSettings } from './settings';

export type Category = 'fard' | 'nafl' | 'forbidden';

export interface PrayerSlot {
  key: string;
  name: string;
  arabic: string;
  category: Category;
  start: Date;
  end: Date;
  note: string;
  /** Optional secondary time shown under the note (e.g. Islamic midnight). */
  extra?: { label: string; time: Date };
}

export interface LatLng {
  latitude: number;
  longitude: number;
}

const addMinutes = (d: Date, m: number) => new Date(d.getTime() + m * 60000);
const valid = (d: Date | undefined | null): d is Date =>
  !!d && !isNaN(d.getTime());

/** Noon on the given local day, offset by `days` (noon avoids DST edge cases). */
export const localNoon = (date: Date, days = 0) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);

function buildParams(coords: Coordinates, s: ResolvedSettings) {
  const params = CalculationMethod[s.method]();
  params.madhab = s.madhab;
  params.highLatitudeRule =
    s.highLatitudeRule === 'auto'
      ? HighLatitudeRule.recommended(coords)
      : s.highLatitudeRule;
  return params;
}

/**
 * All prayer windows that fall on the given calendar day, in chronological order:
 * Tahajjud (of the night before) → Fajr → Ishraq → Chasht → Dhuhr → Asr →
 * Maghrib → Awwabin → Isha, plus the three forbidden (makruh) windows.
 */
export function computeDay(
  date: Date,
  location: LatLng,
  s: ResolvedSettings,
): PrayerSlot[] {
  const coords = new Coordinates(location.latitude, location.longitude);
  const params = buildParams(coords, s);

  const today = new PrayerTimes(coords, localNoon(date), params);
  const yesterday = new PrayerTimes(coords, localNoon(date, -1), params);
  const tomorrow = new PrayerTimes(coords, localNoon(date, 1), params);

  const lastThird = new SunnahTimes(yesterday).lastThirdOfTheNight;
  const midnight = new SunnahTimes(today).middleOfTheNight;

  const { fajr, sunrise, dhuhr, asr, sunset, maghrib, isha } = today;
  const isFriday = localNoon(date).getDay() === 5;

  const ishraqStart = addMinutes(sunrise, s.ishraqOffset);
  // Chasht (Duha) is best once a quarter of the day (sunrise → sunset) has passed.
  const quarterDay = addMinutes(
    sunrise,
    (sunset.getTime() - sunrise.getTime()) / 4 / 60000,
  );
  const chashtStart =
    quarterDay > ishraqStart ? quarterDay : addMinutes(ishraqStart, 30);
  const zawalStart = addMinutes(dhuhr, -s.zawalMinutes);
  const sunsetMakruhStart = addMinutes(sunset, -s.sunsetMakruhMinutes);

  const slots: PrayerSlot[] = [
    {
      key: 'tahajjud',
      name: 'Tahajjud',
      arabic: 'تهجد',
      category: 'nafl',
      start: lastThird,
      end: fajr,
      note: 'Last third of the night, the most virtuous time for night prayer',
    },
    {
      key: 'fajr',
      name: 'Fajr',
      arabic: 'الفجر',
      category: 'fard',
      start: fajr,
      end: sunrise,
      note: '2 Sunnah + 2 Fard',
    },
    {
      key: 'sunrise',
      name: 'Sunrise',
      arabic: 'الشروق',
      category: 'forbidden',
      start: sunrise,
      end: ishraqStart,
      note: 'Makruh: no prayer while the sun is rising',
    },
    {
      key: 'ishraq',
      name: 'Ishraq',
      arabic: 'الإشراق',
      category: 'nafl',
      start: ishraqStart,
      end: chashtStart,
      note: '2 or 4 rak\'ahs once the sun has fully risen',
    },
    {
      key: 'chasht',
      name: 'Chasht / Duha',
      arabic: 'الضحى',
      category: 'nafl',
      start: chashtStart,
      end: zawalStart,
      note: '2 to 12 rak\'ahs, best when the sun is high',
    },
    {
      key: 'zawal',
      name: 'Zawal',
      arabic: 'الزوال',
      category: 'forbidden',
      start: zawalStart,
      end: dhuhr,
      note: 'Makruh: sun at its zenith',
    },
    {
      key: 'dhuhr',
      name: isFriday ? "Jumu'ah" : 'Dhuhr',
      arabic: isFriday ? 'الجمعة' : 'الظهر',
      category: 'fard',
      start: dhuhr,
      end: asr,
      note: isFriday
        ? '4 Sunnah + Khutbah + 2 Fard + 4 Sunnah + 2 Sunnah'
        : '4 Sunnah + 4 Fard + 2 Sunnah',
    },
    {
      key: 'asr',
      name: 'Asr',
      arabic: 'العصر',
      category: 'fard',
      start: asr,
      end: sunsetMakruhStart > asr ? sunsetMakruhStart : sunset,
      note: `4 Fard (${s.madhab === 'hanafi' ? 'Hanafi' : 'Shafi\'i / standard'} Asr)`,
    },
    {
      key: 'sunset',
      name: 'Sunset',
      arabic: 'الغروب',
      category: 'forbidden',
      start: sunsetMakruhStart,
      end: sunset,
      note: 'Makruh: sun is setting. Only a delayed Asr of today may be prayed',
    },
    {
      key: 'maghrib',
      name: 'Maghrib',
      arabic: 'المغرب',
      category: 'fard',
      start: maghrib,
      end: isha,
      note: '3 Fard + 2 Sunnah',
    },
    {
      key: 'awwabin',
      name: 'Awwabin',
      arabic: 'الأوابين',
      category: 'nafl',
      start: maghrib,
      end: isha,
      note: '6 rak\'ahs after the Maghrib Sunnah',
    },
    {
      key: 'isha',
      name: 'Isha',
      arabic: 'العشاء',
      category: 'fard',
      start: isha,
      end: tomorrow.fajr,
      note: '4 Fard + 2 Sunnah + 3 Witr. Best before Islamic midnight',
    },
  ];

  if (valid(midnight)) {
    slots[slots.length - 1].extra = { label: 'Islamic midnight', time: midnight };
  }

  // At extreme latitudes some times may be undefined, so drop those windows.
  return slots
    .filter(sl => valid(sl.start) && valid(sl.end))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** Yesterday + today + tomorrow, used for "current / next prayer" lookups. */
export function computeTimeline(
  now: Date,
  location: LatLng,
  s: ResolvedSettings,
): PrayerSlot[] {
  return [-1, 0, 1].flatMap(offset =>
    computeDay(localNoon(now, offset), location, s),
  );
}

export function findCurrentAndNext(timeline: PrayerSlot[], now: Date) {
  const t = now.getTime();
  const active = timeline.filter(
    sl => sl.start.getTime() <= t && t < sl.end.getTime(),
  );
  const current =
    [...active].reverse().find(sl => sl.category !== 'forbidden') ?? null;
  const forbidden = active.find(sl => sl.category === 'forbidden') ?? null;
  const next =
    timeline.find(
      sl => sl.category !== 'forbidden' && sl.start.getTime() > t,
    ) ?? null;
  return { current, forbidden, next };
}

export function qiblaDirection(location: LatLng): number {
  return Qibla(new Coordinates(location.latitude, location.longitude));
}
