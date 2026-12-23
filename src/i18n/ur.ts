import type { PrayerSlot } from '../prayer/calc';
import type { MethodKey } from '../prayer/settings';

export const KALIMA = 'لَا إِلٰهَ إِلَّا اللّٰهُ مُحَمَّدٌ رَّسُولُ اللّٰهِ';

const NAMES: Record<string, string> = {
  tahajjud: 'تہجد',
  fajr: 'فجر',
  sunrise: 'طلوعِ آفتاب',
  ishraq: 'اشراق',
  chasht: 'چاشت',
  zawal: 'زوال',
  dhuhr: 'ظہر',
  jumuah: 'جمعہ',
  asr: 'عصر',
  sunset: 'غروبِ آفتاب',
  maghrib: 'مغرب',
  awwabin: 'اوابین',
  isha: 'عشاء',
};

export function homeKeyName(key: string) {
  return NAMES[key] ?? key;
}

export function urduName(slot: Pick<PrayerSlot, 'key' | 'name'>) {
  if (slot.key === 'dhuhr' && slot.name.startsWith('Jumu')) {
    return NAMES.jumuah;
  }
  return NAMES[slot.key] ?? slot.name;
}

export const ur = {
  appName: 'نماز کے اوقات',
  jumuah: NAMES.jumuah,
  remaining: 'باقی وقت',
  nextPrayer: 'اگلی نماز',
  timeLimit: 'وقت باقی',
  until: 'تا',
  now: 'جاری',
  hijri: 'ہجری',
  findingLocation: 'آپ کا مقام معلوم کیا جا رہا ہے…',
  locationUnavailable: 'مقام دستیاب نہیں',
  retry: 'دوبارہ کوشش کے لیے یہاں دبائیں',
  forbidden: 'وقتِ ممنوع',
  forbiddenLine: (name: string, start: string, end: string) =>
    `⚠ وقتِ ممنوع ⚠   ${name}: ${start} تا ${end}   ◆   اس وقت کوئی نماز ادا نہ کریں`,
  qibla: 'قبلہ',
  fromNorth: 'شمال سے',
};

export const URDU_DAYS = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];
export const URDU_MONTHS = [
  'جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون',
  'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر',
];
export const URDU_HIJRI_MONTHS = [
  'محرم', 'صفر', 'ربیع الاول', 'ربیع الثانی', 'جمادی الاول', 'جمادی الثانی',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذوالقعدہ', 'ذوالحجہ',
];

export const URDU_METHOD_LABELS: Record<MethodKey, string> = {
  MuslimWorldLeague: 'مسلم ورلڈ لیگ',
  Egyptian: 'مصری جنرل اتھارٹی',
  Karachi: 'جامعہ علوم اسلامیہ، کراچی',
  UmmAlQura: 'ام القریٰ، مکہ مکرمہ',
  Dubai: 'دبئی (متحدہ عرب امارات)',
  MoonsightingCommittee: 'مون سائٹنگ کمیٹی',
  NorthAmerica: 'اسنا (شمالی امریکہ)',
  Kuwait: 'کویت',
  Qatar: 'قطر',
  Singapore: 'سنگاپور / ملائیشیا / انڈونیشیا',
  Tehran: 'تہران',
  Turkey: 'دیانت (ترکی)',
};
