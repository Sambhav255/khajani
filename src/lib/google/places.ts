import { importLibrary } from '@googlemaps/js-api-loader';
import { getGoogleMapsLoader } from './loader';

const KATHMANDU_BOUNDS = {
  north: 27.80,
  south: 27.62,
  east: 85.45,
  west: 85.20,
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

export async function searchPlaces(query: string): Promise<PlaceSuggestion[]> {
  getGoogleMapsLoader(); // ensure singleton is created (sets API key)
  await importLibrary('places');

  return new Promise((resolve) => {
    const service = new google.maps.places.AutocompleteService();
    service.getPlacePredictions(
      {
        input: query,
        locationBias: new google.maps.LatLngBounds(
          new google.maps.LatLng(KATHMANDU_BOUNDS.south, KATHMANDU_BOUNDS.west),
          new google.maps.LatLng(KATHMANDU_BOUNDS.north, KATHMANDU_BOUNDS.east)
        ),
        types: ['restaurant', 'food', 'cafe', 'bar', 'meal_takeaway'],
      },
      (predictions, status) => {
        if (status !== google.maps.places.PlacesServiceStatus.OK || !predictions) {
          resolve([]);
          return;
        }
        resolve(
          predictions.map((p) => ({
            placeId: p.place_id,
            mainText: p.structured_formatting.main_text,
            secondaryText: p.structured_formatting.secondary_text,
            description: p.description,
          }))
        );
      }
    );
  });
}

export async function fetchPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
  getGoogleMapsLoader(); // ensure singleton is created (sets API key)
  await importLibrary('places');

  const mapDiv = document.createElement('div');
  const map = new google.maps.Map(mapDiv);
  const service = new google.maps.places.PlacesService(map);

  return new Promise((resolve) => {
    service.getDetails(
      {
        placeId,
        fields: [
          'name',
          'place_id',
          'formatted_address',
          'address_components',
          'geometry',
          'photos',
          'opening_hours',
          'rating',
          'price_level',
          'vicinity',
        ],
      },
      (place, status) => {
        if (status !== google.maps.places.PlacesServiceStatus.OK || !place) {
          resolve(null);
          return;
        }

        let area: string | null = null;
        const areaTypes = ['neighborhood', 'sublocality_level_1', 'sublocality', 'locality'];
        for (const type of areaTypes) {
          const component = place.address_components?.find((c) => c.types.includes(type));
          if (component) {
            area = component.long_name;
            break;
          }
        }

        let photo_url: string | null = null;
        if (place.photos && place.photos.length > 0) {
          photo_url = place.photos[0].getUrl({ maxWidth: 800, maxHeight: 600 });
        }

        let hours: Record<string, unknown> | null = null;
        if (place.opening_hours) {
          hours = {
            weekday_text: place.opening_hours.weekday_text,
            periods: place.opening_hours.periods?.map((p) => ({
              open: p.open,
              close: p.close,
            })),
          };
        }

        resolve({
          name: place.name ?? '',
          google_place_id: place.place_id ?? placeId,
          address: place.formatted_address ?? place.vicinity ?? '',
          area,
          lat: place.geometry?.location?.lat() ?? 0,
          lng: place.geometry?.location?.lng() ?? 0,
          photo_url,
          hours,
          google_rating: place.rating ?? null,
          price_level: place.price_level ?? null,
        });
      }
    );
  });
}
