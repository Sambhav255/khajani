'use client';

import { useEffect, useRef, useState } from 'react';
import { importLibrary } from '@googlemaps/js-api-loader';
import { getGoogleMapsLoader } from '@/lib/google/loader';
import { Place, PlaceStatus } from '@/types';
import { PlaceMiniCard } from '@/components/places/PlaceMiniCard';

const KATHMANDU_CENTER = { lat: 27.7172, lng: 85.3240 };

const PIN_COLORS: Record<PlaceStatus, string> = {
  want_to_try: '#f43f5e',
  planned: '#0ea5e9',
  visited: '#10b981',
};

function makePinSvgUrl(color: string): string {
  const svg = `<svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 0C6.268 0 0 6.268 0 14C0 24.5 14 36 14 36C14 36 28 24.5 28 14C28 6.268 21.732 0 14 0Z" fill="${color}"/>
    <circle cx="14" cy="14" r="6" fill="white" opacity="0.9"/>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

interface KhajaniMapProps {
  places: Place[];
}

export function KhajaniMap({ places }: KhajaniMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<Map<string, google.maps.Marker>>(new Map());
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const rootRef = useRef<ReturnType<typeof import('react-dom/client')['createRoot']> | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Initialize map once
  useEffect(() => {
    if (!mapRef.current) return;

    async function init() {
      try {
        getGoogleMapsLoader();
        const { Map } = await importLibrary('maps') as google.maps.MapsLibrary;

        const map = new Map(mapRef.current!, {
          center: KATHMANDU_CENTER,
          zoom: 13,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: 'greedy',
          clickableIcons: false,
        });

        mapInstanceRef.current = map;
        infoWindowRef.current = new google.maps.InfoWindow({ disableAutoPan: false });

        map.addListener('click', () => setSelectedPlace(null));
        setMapReady(true);
      } catch (err) {
        console.error('Map init failed:', err);
      }
    }

    init();
  }, []);

  // Cleanup React root on unmount to prevent leak
  useEffect(() => () => {
    rootRef.current?.unmount();
    rootRef.current = null;
  }, []);

  // Sync markers when places array changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const existingIds = new Set(markersRef.current.keys());
    const newIds = new Set(places.map((p) => p.id));

    // Remove stale markers
    for (const id of existingIds) {
      if (!newIds.has(id)) {
        markersRef.current.get(id)?.setMap(null);
        markersRef.current.delete(id);
      }
    }

    // Add or update markers
    for (const place of places) {
      if (!place.lat || !place.lng) continue;

      if (!markersRef.current.has(place.id)) {
        const marker = new google.maps.Marker({
          map: mapInstanceRef.current,
          position: { lat: place.lat, lng: place.lng },
          title: place.name,
          icon: {
            url: makePinSvgUrl(PIN_COLORS[place.status]),
            scaledSize: new google.maps.Size(28, 36),
            anchor: new google.maps.Point(14, 36),
          },
        });

        marker.addListener('click', () => {
          setSelectedPlace(place);
        });

        markersRef.current.set(place.id, marker);
      } else {
        // Update icon if status changed
        markersRef.current.get(place.id)!.setIcon({
          url: makePinSvgUrl(PIN_COLORS[place.status]),
          scaledSize: new google.maps.Size(28, 36),
          anchor: new google.maps.Point(14, 36),
        });
      }
    }
  }, [places, mapReady]);

  // Render PlaceMiniCard inside InfoWindow when a place is selected
  useEffect(() => {
    if (!infoWindowRef.current || !mapInstanceRef.current) return;

    if (!selectedPlace) {
      infoWindowRef.current.close();
      return;
    }

    // Reuse or create a container div for the React root
    if (!containerRef.current) {
      containerRef.current = document.createElement('div');
    }

    infoWindowRef.current.setContent(containerRef.current);

    const marker = markersRef.current.get(selectedPlace.id);
    if (marker) {
      infoWindowRef.current.open(mapInstanceRef.current, marker);
    }

    // Lazily create/reuse React root
    import('react-dom/client').then(({ createRoot }) => {
      import('react').then(({ createElement }) => {
        if (!rootRef.current) {
          rootRef.current = createRoot(containerRef.current!);
        }
        rootRef.current.render(
          createElement(PlaceMiniCard, {
            place: selectedPlace,
            onClose: () => setSelectedPlace(null),
          })
        );
      });
    });
  }, [selectedPlace]);

  return (
    <div className="relative w-full h-full">
      <div ref={mapRef} className="w-full h-full" />

      {/* Status legend */}
      <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm rounded-2xl shadow-md px-3.5 py-3 flex flex-col gap-2">
        {(Object.entries(PIN_COLORS) as [PlaceStatus, string][]).map(([status, color]) => (
          <div key={status} className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
            <span className="text-xs font-medium text-gray-600">
              {status === 'want_to_try' ? 'Want to try' : status === 'planned' ? 'Planned' : 'Visited'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
