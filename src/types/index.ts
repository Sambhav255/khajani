export type PlaceStatus = 'want_to_try' | 'planned' | 'visited';

export const USERS = ['Sambhav', 'Sharbani'] as const;
export type UserName = typeof USERS[number];

export interface Place {
  id: string;
  name: string;
  google_place_id: string | null;
  address: string | null;
  area: string | null;
  lat: number | null;
  lng: number | null;
  photo_url: string | null;
  hours: Record<string, unknown> | null;
  google_rating: number | null;
  price_level: number | null;
  cuisine: string | null;
  note: string | null;
  status: PlaceStatus;
  planned_date: string | null;
  created_at: string;
}

export interface Rating {
  id: string;
  place_id: string;
  user_name: string;
  stars: number;
  note: string | null;
  visited_date: string | null;
  created_at: string;
}

export interface AddPlaceInput {
  name: string;
  google_place_id?: string;
  address?: string;
  area?: string;
  lat?: number;
  lng?: number;
  photo_url?: string;
  hours?: Record<string, unknown>;
  google_rating?: number;
  price_level?: number;
  cuisine?: string;
  note?: string;
}
