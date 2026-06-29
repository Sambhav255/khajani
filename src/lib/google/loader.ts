import { setOptions } from '@googlemaps/js-api-loader';

let initialized = false;

export function getGoogleMapsLoader(): void {
  if (initialized) return;
  initialized = true;
  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) {
    throw new Error('Missing env var: NEXT_PUBLIC_GOOGLE_MAPS_API_KEY must be set');
  }
  setOptions({
    key: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
    v: 'weekly',
  });
}
