export const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qi'dah",
  'Dhu al-Hijjah',
];

/**
 * Tabular ("Kuwaiti") Hijri conversion. It can differ from the local
 * moon-sighting by ±1–2 days, so the user can adjust it in Settings.
 */
export function toHijri(date: Date, adjustDays = 0) {
  const d = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + adjustDays,
  );
  const day = d.getDate();
  let m = d.getMonth() + 1;
  let y = d.getFullYear();
  if (m < 3) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  const jd =
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524;

  const iyear = 10631 / 30;
  const epoch = 1948084;
  const shift1 = 8.01 / 60;
  let z = jd - epoch;
  const cyc = Math.floor(z / 10631);
  z -= 10631 * cyc;
  const j = Math.floor((z - shift1) / iyear);
  const year = 30 * cyc + j;
  z -= Math.floor(j * iyear + shift1);
  let month = Math.floor((z + 28.5001) / 29.5);
  if (month === 13) {
    month = 12;
  }
  const hday = z - Math.floor(29.5001 * month - 29);
  return { day: hday, month, year, monthName: HIJRI_MONTHS[month - 1] };
}

export function formatHijri(date: Date, adjustDays = 0) {
  const h = toHijri(date, adjustDays);
  return `${h.day} ${h.monthName} ${h.year} AH`;
}
