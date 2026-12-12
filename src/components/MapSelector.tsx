"use client";

import { useEffect, useState, useRef, useSyncExternalStore } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet icons issue in Next.js
const icon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  shadowSize: [41, 41],
});

L.Marker.prototype.options.icon = icon;

interface MapSelectorProps {
  onLocationSelected: (lat: number, lng: number, address?: string) => void;
  externalCoordinates: { lat: number; lng: number } | null;
}

interface OSMPlace {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  type: string;
}

function OpenStreetMapSearch({ onPlaceSelect }: { onPlaceSelect: (place: OSMPlace) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<OSMPlace[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const debounceRef = useRef<number | null>(null);

  const fetchPlaces = async (searchQuery: string) => {
    if (!searchQuery || searchQuery.trim().length < 3) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    try {
      // Free open-source search engine locked to Hyderabad bounds and India
      const hyderabadViewBox = "78.20,17.60,78.70,17.20"; // minLng, maxLat, maxLng, minLat
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=10&countrycodes=in&viewbox=${hyderabadViewBox}&bounded=1`);
      const data = await res.json();
      setResults(data);
      setIsOpen(true);
    } catch (e) {
      console.error("OSM Search failed", e);
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      fetchPlaces(val);
    }, 500); // 500ms delay to prevent API spam
  };

  const handleSelect = (place: OSMPlace) => {
    setQuery("");
    setIsOpen(false);
    onPlaceSelect(place);
  };

  return (
    <div className="absolute top-4 left-4 right-4 z-[1000]">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={handleInput}
          placeholder="Search location in Hyderabad (e.g. Phoenix Mall, Jubilee Hills)"
          className="w-full bg-black/90 backdrop-blur-md border border-white/20 p-3 text-sm outline-none focus:border-[#0055ff] transition-colors text-white font-mono shadow-lg"
        />
        
        {isOpen && results.length > 0 && (
          <ul className="absolute top-full left-0 right-0 max-h-48 overflow-y-auto bg-black/95 border border-white/20 border-t-0 z-50 shadow-2xl">
            {results.map(place => (
              <li 
                key={place.place_id} 
                onClick={() => handleSelect(place)}
                className="p-3 border-b border-white/10 hover:bg-[#0055ff]/20 cursor-pointer text-xs font-mono text-white/80 transition-colors"
                title={place.display_name}
              >
                <div className="font-semibold text-white mb-1 truncate">{place.display_name.split(',')[0]}</div>
                <div className="text-white/50 truncate text-[10px]">{place.display_name}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function LocationMarker({ onLocationSelected, externalCoordinates }: MapSelectorProps) {
  const [clickedPos, setClickedPos] = useState<L.LatLng | null>(null);
  const map = useMap();

  useEffect(() => {
    if (externalCoordinates) {
      const { lat, lng } = externalCoordinates;
      if (!isNaN(lat) && !isNaN(lng)) {
        const newPos = new L.LatLng(lat, lng);
        queueMicrotask(() => setClickedPos(newPos));
        map.flyTo(newPos, map.getZoom() < 13 ? 14 : map.getZoom(), { animate: true, duration: 1.5 });
      }
    }
  }, [externalCoordinates, map]);

  useMapEvents({
    click(e) {
      setClickedPos(e.latlng);
      // Let's do a reverse geocode automatically!
      fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${e.latlng.lat}&lon=${e.latlng.lng}`)
        .then(res => res.json())
        .then(data => {
            onLocationSelected(e.latlng.lat, e.latlng.lng, data.display_name);
        })
        .catch(() => {
            onLocationSelected(e.latlng.lat, e.latlng.lng);
        });
    },
  });

  return clickedPos === null ? null : <Marker position={clickedPos} />;
}

const emptySubscribe = () => () => {};

export default function MapSelector({ onLocationSelected, externalCoordinates }: MapSelectorProps) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const defaultCenter: [number, number] = [17.3850, 78.4867]; // Hyderabad

  if (!mounted) return <div className="h-80 border border-white/20 bg-black flex items-center justify-center mono-label text-white/50">Loading Cartography Module...</div>;

  const handlePlaceSelect = (place: OSMPlace) => {
    const lat = parseFloat(place.lat);
    const lng = parseFloat(place.lon);
    onLocationSelected(lat, lng, place.display_name);
  };

  return (
    <div className="h-80 w-full relative z-0 border border-white/20">
      <style>{`
        .leaflet-layer {
          filter: grayscale(60%) contrast(120%) brightness(80%);
        }
        .leaflet-control-zoom-in,
        .leaflet-control-zoom-out {
          filter: invert(100%);
        }
        .leaflet-container {
          background: #000;
        }
      `}</style>

      {/* The fully free dropdown menu overlapping the map */}
      <OpenStreetMapSearch onPlaceSelect={handlePlaceSelect} />

      <MapContainer 
        center={defaultCenter} 
        zoom={12} 
        style={{ height: "100%", width: "100%", zIndex: 0 }}
        attributionControl={false}
      >
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        />
        <LocationMarker onLocationSelected={onLocationSelected} externalCoordinates={externalCoordinates} />
      </MapContainer>
      
      {/* Target Reticle Overlay */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-20 z-0">
        <div className="w-[100px] h-[1px] bg-white absolute"></div>
        <div className="w-[1px] h-[100px] bg-white absolute"></div>
        <div className="w-[8px] h-[8px] rounded-full border border-white absolute"></div>
      </div>
    </div>
  );
}
