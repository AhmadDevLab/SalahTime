export type MethodKey =
  | 'MuslimWorldLeague'
  | 'Egyptian'
  | 'Karachi'
  | 'UmmAlQura'
  | 'Dubai'
  | 'MoonsightingCommittee'
  | 'NorthAmerica'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'Tehran'
  | 'Turkey';

export type MadhabKey = 'shafi' | 'hanafi';
export type HighLatKey =
  | 'middleofthenight'
  | 'seventhofthenight'
  | 'twilightangle';

/** Prayers that can be shown on the home board, top to bottom. */
export const HOME_PRAYER_KEYS = [
  'tahajjud',
  'fajr',
  'ishraq',
  'chasht',
  'dhuhr',
  'asr',
  'maghrib',
  'awwabin',
  'isha',
  'jumuah',
] as const;
export type HomePrayerKey = (typeof HOME_PRAYER_KEYS)[number];

export interface Settings {
  method: MethodKey | 'auto';
  madhab: MadhabKey | 'auto';
  highLatitudeRule: HighLatKey | 'auto';
  use24h: boolean;
  /** Minutes after sunrise when the forbidden time ends and Ishraq begins. */
  ishraqOffset: number;
  /** Length (minutes) of the forbidden Zawal window before Dhuhr. */
  zawalMinutes: number;
  /** Length (minutes) of the forbidden window before sunset. */
  sunsetMakruhMinutes: number;
  /** Days added to the calculated Hijri date (moon-sighting correction). */
  hijriAdjust: number;
  /** Prayers the user has removed from the home board. */
  hiddenPrayers: HomePrayerKey[];
}

export const DEFAULT_SETTINGS: Settings = {
  method: 'auto',
  madhab: 'auto',
  highLatitudeRule: 'auto',
  use24h: false,
  ishraqOffset: 15,
  zawalMinutes: 10,
  sunsetMakruhMinutes: 15,
  hijriAdjust: 0,
  hiddenPrayers: [],
};

export const METHOD_LABELS: Record<MethodKey, string> = {
  MuslimWorldLeague: 'Muslim World League',
  Egyptian: 'Egyptian General Authority',
  Karachi: 'Univ. of Islamic Sciences, Karachi',
  UmmAlQura: 'Umm al-Qura, Makkah',
  Dubai: 'Dubai (UAE)',
  MoonsightingCommittee: 'Moonsighting Committee',
  NorthAmerica: 'ISNA (North America)',
  Kuwait: 'Kuwait',
  Qatar: 'Qatar',
  Singapore: 'Singapore / Malaysia / Indonesia',
  Tehran: 'Inst. of Geophysics, Tehran',
  Turkey: 'Diyanet (Turkey)',
};

const COUNTRY_METHOD: Record<string, MethodKey> = {
  PK: 'Karachi', IN: 'Karachi', BD: 'Karachi', AF: 'Karachi', NP: 'Karachi', LK: 'Karachi',
  SA: 'UmmAlQura', YE: 'UmmAlQura', BH: 'UmmAlQura', OM: 'UmmAlQura',
  AE: 'Dubai',
  KW: 'Kuwait',
  QA: 'Qatar',
  EG: 'Egyptian', SD: 'Egyptian', LY: 'Egyptian', SY: 'Egyptian', LB: 'Egyptian', IQ: 'Egyptian', JO: 'Egyptian', PS: 'Egyptian', MA: 'Egyptian', DZ: 'Egyptian', TN: 'Egyptian',
  TR: 'Turkey', AZ: 'Turkey',
  IR: 'Tehran',
  SG: 'Singapore', MY: 'Singapore', ID: 'Singapore', BN: 'Singapore',
  US: 'NorthAmerica', CA: 'NorthAmerica',
  GB: 'MoonsightingCommittee', IE: 'MoonsightingCommittee',
};

const HANAFI_COUNTRIES = new Set([
  'PK', 'IN', 'BD', 'AF', 'TR', 'AZ', 'UZ', 'TJ', 'KZ', 'KG', 'TM', 'NP', 'LK',
]);

export interface ResolvedSettings extends Omit<Settings, 'method' | 'madhab'> {
  method: MethodKey;
  madhab: MadhabKey;
}

/** Replace 'auto' choices with the conventional choice for the user's country. */
export function resolveSettings(
  s: Settings,
  countryCode?: string | null,
): ResolvedSettings {
  const cc = (countryCode ?? '').toUpperCase();
  return {
    ...s,
    method: s.method === 'auto' ? COUNTRY_METHOD[cc] ?? 'MuslimWorldLeague' : s.method,
    madhab: s.madhab === 'auto' ? (HANAFI_COUNTRIES.has(cc) ? 'hanafi' : 'shafi') : s.madhab,
  };
}
