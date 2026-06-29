import { importLibrary } from '@googlemaps/js-api-loader';
import { getGoogleMapsLoader } from './loader';

const KATHMANDU_BOUNDS = {
  north: 27.80,
  south: 27.62,
  east: 85.45,
  west: 85.20,
};

const PRICE_LEVEL_MAP: Record<string, number> = {
  FREE: 0,
  INEXPENSIVE: 1,
  MODERATE: 2,
  EXPENSIVE: 3,
  VERY_EXPENSIVE: 4,
};

export interface PlaceSuggestion {
  placeId: string;
  mainText: string;
  secondaryText: string;
  description: string;
}

export interface PlaceDetails {
  name: string;
  google_place_id: string;
  address: string;
  area: string | null;
  lat: number;
  lng: number;
  photo_url: string | null;
  hours: Record<string, unknown> | null;
  google_rating: number | null;
  price_level: number | null;
}

// Session token persists across search queries and is cleared after fetchFields —
// this groups autocomplete + detail lookup into a single billing session.
let activeSessionToken: google.maps.places.AutocompleteSessionToken | null = null;
const predictionCache = new Map<string, google.maps.places.PlacePrediction>();

function extractArea(components: google.maps.places.AddressComponent[] | undefined): string | null {
  const areaTypes = ['neighborhood', 'sublocality_level_1', 'sublocality', 'locality'];
  for (const type of areaTypes) {
    const component = components?.find((c) => c.types.includes(type));
    if (component?.longText) return component.longText;
  }
  return null;
}

export async function searchPlaces(query: string): Promise<PlaceSuggestion[]> {
  getGoogleMapsLoader();
  const { AutocompleteSuggestion, AutocompleteSessionToken } =
    await importLibrary('places') as google.maps.PlacesLibrary;

  if (!activeSessionToken) {
    activeSessionToken = new AutocompleteSessionToken();
  }

  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input: query,
    sessionToken: activeSessionToken,
    locationBias: KATHMANDU_BOUNDS,
  });

  const results: PlaceSuggestion[] = [];
  for (const suggestion of suggestions) {
    const prediction = suggestion.placePrediction;
    if (!prediction) continue;
    predictionCache.set(prediction.placeId, prediction);
    results.push({
      placeId: prediction.placeId,
      mainText: prediction.mainText?.text ?? prediction.text.text,
      secondaryText: prediction.secondaryText?.text ?? '',
      description: prediction.text.text,
    });
  }
  return results;
}

export async function fetchPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
  getGoogleMapsLoader();
  const { Place } = await importLibrary('places') as google.maps.PlacesLibrary;

  try {
    // Reuse cached prediction so the session token is automatically forwarded
    const cached = predictionCache.get(placeId);
    const place = cached ? cached.toPlace() : new Place({ id: placeId });

    await place.fetchFields({
      fields: [
        'id',
        'displayName',
        'formattedAddress',
        'addressComponents',
        'location',
        'photos',
        'regularOpeningHours',
        'rating',
        'priceLevel',
      ],
    });

    // End the billing session after the first fetchFields call
    activeSessionToken = null;
    predictionCache.clear();

    let photo_url: string | null = null;
    if (place.photos && place.photos.length > 0) {
      photo_url = place.photos[0].getURI({ maxWidth: 800, maxHeight: 600 });
    }

    let hours: Record<string, unknown> | null = null;
    if (place.regularOpeningHours) {
      hours = {
        weekday_text: place.regularOpeningHours.weekdayDescriptions,
        periods: place.regularOpeningHours.periods?.map((p) => ({
          open: p.open,
          close: p.close,
        })),
      };
    }

    const price_level =
      place.priceLevel && place.priceLevel in PRICE_LEVEL_MAP
        ? PRICE_LEVEL_MAP[place.priceLevel]
        : null;

    return {
      name: place.displayName ?? '',
      google_place_id: place.id ?? placeId,
      address: place.formattedAddress ?? '',
      area: extractArea(place.addressComponents),
      lat: place.location?.lat() ?? 0,
      lng: place.location?.lng() ?? 0,
      photo_url,
      hours,
      google_rating: place.rating ?? null,
      price_level,
    };
  } catch {
    return null;
  }
}
