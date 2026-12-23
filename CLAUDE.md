# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Salah Time: a React Native CLI app (RN 0.89, New Architecture, Hermes, TypeScript) that shows location-based prayer times. It covers the 5 fard prayers plus Tahajjud, Ishraq, Chasht/Duha, Awwabin and Jumu'ah, and the three makruh (forbidden) windows. The UI is entirely in **Urdu**. Branch `design-1` has the LED mosque-clock design (black panel, 7-segment digits, red scrolling "وقتِ ممنوع" line). `main` has the earlier card-style design.

## Commands

```sh
npm start                       # Metro
npm run android                 # build + run Android
npm run ios                     # build + run iOS (run `cd ios && bundle exec pod install` after adding native deps)
npm test                        # jest
npx jest __tests__/calc.test.ts -t "forbidden"   # single test by name
npx tsc --noEmit                # typecheck
npm run lint                    # eslint
```

Prayer times depend on the local timezone. Run tests with a fixed TZ to get stable printed times, e.g. `TZ=Asia/Karachi npx jest`.

## Architecture

**Calculation is pure and offline** (`src/prayer/`):
- `calc.ts` wraps the `adhan` library. `computeDay(date, location, resolvedSettings)` returns chronologically sorted `PrayerSlot`s (`key`, `category: 'fard' | 'nafl' | 'forbidden'`, `start`, `end`). The extra prayers are derived from adhan's base times:
  - Tahajjud: last third of the *previous* night (from `SunnahTimes` of yesterday) until Fajr.
  - Ishraq: sunrise + `ishraqOffset`.
  - Chasht: from a quarter of daylight until the Zawal window.
  - Awwabin: Maghrib until Isha.
  - Makruh windows: sunrise→Ishraq, `zawalMinutes` before Dhuhr, `sunsetMakruhMinutes` before sunset.
- `computeTimeline` concatenates yesterday, today and tomorrow. `findCurrentAndNext` uses that so "current / next / forbidden" work across midnight (Isha → Tahajjud).
- On Fridays the slot keeps `key: 'dhuhr'` but `name: "Jumu'ah"`. Code that needs to tell them apart checks the name (`urduName`, `homeKey` in `LedHomeScreen`).
- All dates are built with `localNoon()` to avoid DST edge cases.

**Settings** (`src/prayer/settings.ts`, persisted via `hooks/useSettings.ts` in AsyncStorage v3):
- `method` and `madhab` can be `'auto'`. `resolveSettings(settings, countryCode)` maps the country to a calculation method and Hanafi/Shafi'i (e.g. PK → Karachi + Hanafi). Always pass `ResolvedSettings` into calc functions.
- `hiddenPrayers` holds the keys from `HOME_PRAYER_KEYS` (including the pseudo-key `'jumuah'`) that the user removed from the home board. Hidden prayers are also excluded from current/next lookups, but forbidden windows never are.

**Location** (`hooks/useLocation.ts`): `@react-native-community/geolocation`, using `PermissionsAndroid` on Android and `requestAuthorization` on iOS.
- It tries high accuracy first, then falls back to network location.
- The city name comes from BigDataCloud's free client reverse geocode (`localityLanguage=ur`). This is optional; it falls back to coordinates.
- The last location is cached so the app works offline at startup.

**UI** (`src/screens/LedHomeScreen.tsx`, `src/components/led/`):
- `SegmentDisplay` draws 7-segment digits from absolutely positioned `View`s, with dim "ghost" segments behind them. `Marquee` is an Animated translateX loop that moves left→right because Urdu is RTL.
- `useNow()` ticks every second. Heavy calculations are memoised on `todayKey` (local noon timestamp), so they recompute only once per day.
- All user-facing strings live in `src/i18n/ur.ts`. Hijri dates use the tabular algorithm in `utils/hijri.ts`, with a user ±days adjustment.

## Gotchas

- **RTL mirroring is deliberately disabled** natively (`MainApplication.kt` via `I18nUtil`, `SceneDelegate.swift` via `RCTI18nUtil`, `android:supportsRtl="false"`) and in `index.js`. The Urdu layout is built by hand, and automatic mirroring flips the 7-segment digits when the phone language is Urdu. Don't re-enable it. Use explicit `row-reverse` / `textAlign: 'right'` for RTL layouts.
- Wrap times embedded in Urdu sentences in Unicode bidi isolates (`\u2066…\u2069`), or "5:38 AM" renders as "AM 5:38".
- Don't use `new Date(someDateString)` for parsing (Hermes is unreliable). Construct dates from numeric parts or timestamps.
- `TEST_SHOW_FORBIDDEN_LINE` in `LedHomeScreen.tsx` is a `__DEV__`-only switch that forces the red forbidden line to show (with today's Zawal). Keep it `false` when committing.
