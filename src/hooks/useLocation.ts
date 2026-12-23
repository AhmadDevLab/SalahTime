import AsyncStorage from '@react-native-async-storage/async-storage';
import Geolocation from '@react-native-community/geolocation';
import { useCallback, useEffect, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';

const KEY = 'salahtime.location.v1';

export interface UserLocation {
  latitude: number;
  longitude: number;
  label: string;
  countryCode: string | null;
}

type Status = 'loading' | 'ready' | 'error';

Geolocation.setRNConfiguration({
  skipPermissionRequests: false,
  authorizationLevel: 'whenInUse',
  locationProvider: 'auto',
});

async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    const result = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    ]);
    return Object.values(result).some(
      r => r === PermissionsAndroid.RESULTS.GRANTED,
    );
  }
  return new Promise(resolve =>
    Geolocation.requestAuthorization(
      () => resolve(true),
      () => resolve(false),
    ),
  );
}

function getPosition(highAccuracy: boolean) {
  return new Promise<{ latitude: number; longitude: number }>(
    (resolve, reject) =>
      Geolocation.getCurrentPosition(
        pos => resolve(pos.coords),
        () => reject(new Error('مقام معلوم نہیں ہو سکا، GPS آن کر کے دوبارہ کوشش کریں')),
        {
          enableHighAccuracy: highAccuracy,
          timeout: highAccuracy ? 15000 : 20000,
          maximumAge: 10 * 60 * 1000,
        },
      ),
  );
}

/** City name + country code. Prayer times don't need this, so failures are ignored. */
async function reverseGeocode(latitude: number, longitude: number) {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=ur`,
    );
    const j = await res.json();
    const place = j.city || j.locality || j.principalSubdivision;
    return {
      label: [place, j.countryName].filter(Boolean).join(', '),
      countryCode: (j.countryCode as string) || null,
    };
  } catch {
    return null;
  }
}

const coordLabel = (lat: number, lng: number) =>
  `${Math.abs(lat).toFixed(3)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(3)}°${lng >= 0 ? 'E' : 'W'}`;

export function useLocation() {
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      if (!(await ensurePermission())) {
        throw new Error(
          'مقام کی اجازت نہیں دی گئی۔ درست اوقات کے لیے فون کی ترتیبات میں اجازت دیں۔',
        );
      }
      let coords;
      try {
        coords = await getPosition(true);
      } catch {
        coords = await getPosition(false); // fall back to network location
      }
      const { latitude, longitude } = coords;
      const geo = await reverseGeocode(latitude, longitude);
      const loc: UserLocation = {
        latitude,
        longitude,
        label: geo?.label || coordLabel(latitude, longitude),
        countryCode: geo?.countryCode ?? null,
      };
      setLocation(loc);
      setStatus('ready');
      AsyncStorage.setItem(KEY, JSON.stringify(loc)).catch(() => {});
    } catch (e: any) {
      setError(e?.message ?? 'مقام معلوم نہیں ہو سکا');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    // Show the last known location right away, then refresh in the background.
    AsyncStorage.getItem(KEY)
      .then(raw => raw && setLocation(JSON.parse(raw)))
      .catch(() => {})
      .finally(refresh);
  }, [refresh]);

  return { location, status, error, refresh };
}
