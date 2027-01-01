import React, { useState, useEffect, useRef } from "react";
import {
  MapPin,
  Compass,
  Search,
  Plus,
  Navigation,
  Globe,
  Star,
  ExternalLink,
} from "lucide-react";

const POPULAR_DESTINATIONS = [
  { id: "paris", name: "Paris", country: "France", lat: 48.8566, lon: 2.3522, desc: "City of Light & Art", img: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=600&q=80" },
  { id: "tokyo", name: "Tokyo", country: "Japan", lat: 35.6762, lon: 139.6503, desc: "Neon & Tradition", img: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=600&q=80" },
  { id: "kyoto", name: "Kyoto", country: "Japan", lat: 35.0116, lon: 135.7681, desc: "Temples & Bamboo", img: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=600&q=80" },
  { id: "lauterbrunnen", name: "Lauterbrunnen", country: "Switzerland", lat: 46.5932, lon: 7.9092, desc: "Valley of 72 Waterfalls", img: "https://images.unsplash.com/photo-1527668752550-256d04130097?auto=format&fit=crop&w=600&q=80" },
  { id: "bengaluru", name: "Bengaluru", country: "India", lat: 12.9716, lon: 77.5946, desc: "Garden City & Tech Hub", img: "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=600&q=80" },
  { id: "santorini", name: "Santorini", country: "Greece", lat: 36.3932, lon: 25.4615, desc: "Caldera Sunsets", img: "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=600&q=80" },
  { id: "newyork", name: "New York", country: "United States", lat: 40.7128, lon: -74.0060, desc: "The Big Apple", img: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=600&q=80" },
  { id: "bali", name: "Bali", country: "Indonesia", lat: -8.3405, lon: 115.0920, desc: "Island of the Gods", img: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=600&q=80" },
];

export const MapView = ({ savedTrips = [], onOpenTrip, onCreateTrip }) => {
  const [selectedPlace, setSelectedPlace] = useState(POPULAR_DESTINATIONS[0]);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const mapContainerRef = useRef(null);

  // Live Geocoding API integration (using same logic as TripPlannerCard)
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        // Same logic as TripPlannerCard.searchLocationsFuzzy
        const fallbackRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=8&language=en&format=json`
        );
        const data = await fallbackRes.json();
        const results = (data.results || []).map((r) => ({
          id: `om-${r.id}`,
          name: r.name || "Unknown",
          country: r.country || "",
          latitude: r.latitude,
          longitude: r.longitude,
          timezone: r.timezone || "",
        }));
        setSuggestions(results);
      } catch {
        setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectSuggestion = (loc) => {
    const newPlace = {
      id: loc.id,
      name: loc.name,
      country: loc.country || "Unknown",
      lat: loc.latitude,
      lon: loc.longitude,
      desc: "Searched Location",
      img: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=600&q=80",
    };
    setSelectedPlace(newPlace);
    setSearchQuery(loc.name);
    setSuggestions([]);
  };

  // Combine saved trips with popular destinations
  const allPlaces = [
    ...savedTrips
      .filter((t) => t.destination?.latitude && t.destination?.longitude)
      .map((t) => ({
        id: t.id,
        name: t.destination.name,
        country: t.destination.country || "Saved Trip",
        lat: t.destination.latitude,
        lon: t.destination.longitude,
        desc: `${t.days?.length || 0} Days Itinerary`,
        img: t.coverImage || "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=600&q=80",
        isSaved: true,
        tripId: t.id,
      })),
    ...POPULAR_DESTINATIONS,
  ];

  const filteredPlaces = allPlaces.filter((p) =>
    `${p.name} ${p.country}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header */}
      <div className="rounded-3xl border border-[#DCE5D5] bg-white p-6 shadow-xs dark:border-white/10 dark:bg-zinc-950">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-[#14291A] dark:text-white">
              <Globe className="h-6 w-6 text-[#4A7C59]" />
              Interactive Travel Map
            </h2>
            <p className="mt-1 text-sm text-[#5D7360] dark:text-zinc-400">
              Explore your saved trips and popular global destinations on the map.
            </p>
          </div>
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C826F] dark:text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search map destinations..."
              className="w-full rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] py-2.5 pl-10 pr-4 text-sm text-[#14291A] placeholder-[#6C826F] outline-none transition focus:border-[#4A7C59] focus:bg-white dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-400"
            />
            {suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 z-20 max-h-60 overflow-y-auto rounded-2xl border border-[#DCE5D5] bg-white shadow-xl dark:border-white/10 dark:bg-zinc-900">
                {suggestions.map((s) => (
                  <button key={s.id} onClick={() => handleSelectSuggestion(s)} className="w-full px-4 py-2.5 text-left text-sm hover:bg-[#E9F2E1] text-[#14291A] dark:text-white dark:hover:bg-zinc-800">
                    {s.name}, {s.country}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Map & Detail Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive OpenStreetMap Embed */}
        <div className="overflow-hidden rounded-3xl border border-[#DCE5D5] bg-white shadow-md lg:col-span-8 dark:border-white/10 dark:bg-zinc-950">
          <div className="relative h-[480px] w-full bg-zinc-900">
            <iframe
              title="Interactive Travel Map"
              width="100%"
              height="100%"
              frameBorder="0"
              scrolling="no"
              marginHeight="0"
              marginWidth="0"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${selectedPlace.lon - 2}%2C${selectedPlace.lat - 2}%2C${selectedPlace.lon + 2}%2C${selectedPlace.lat + 2}&layer=mapnik&marker=${selectedPlace.lat}%2C${selectedPlace.lon}`}
              className="h-full w-full border-0 filter dark:invert dark:hue-rotate-180 dark:contrast-125"
            />
            <div className="absolute bottom-4 left-4 rounded-xl border border-white/20 bg-black/75 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md">
              📍 Centered on: <span className="text-[#A8DF8E] font-bold">{selectedPlace.name}, {selectedPlace.country}</span> ({selectedPlace.lat.toFixed(2)}°, {selectedPlace.lon.toFixed(2)}°)
            </div>
          </div>
        </div>

        {/* Selected Destination Card & Quick List */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          {/* Selected Destination Details */}
          <div className="overflow-hidden rounded-3xl border border-[#DCE5D5] bg-white shadow-md dark:border-white/10 dark:bg-zinc-950">
            <div className="relative h-40 w-full overflow-hidden bg-zinc-900">
              <img
                src={selectedPlace.img}
                alt={selectedPlace.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-4 text-white">
                <span className="rounded-full bg-[#264A32] px-2.5 py-0.5 text-[10px] font-bold text-[#A8DF8E]">
                  {selectedPlace.isSaved ? "Saved Trip" : "Popular Spot"}
                </span>
                <h3 className="text-xl font-extrabold">{selectedPlace.name}, {selectedPlace.country}</h3>
              </div>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-[#5D7360] dark:text-zinc-300">{selectedPlace.desc}</p>

              <div className="flex items-center justify-between gap-3 pt-2">
                {selectedPlace.isSaved ? (
                  <button
                    type="button"
                    onClick={() => onOpenTrip(selectedPlace.tripId)}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#264A32] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1C3825] dark:bg-[#4A7C59]"
                  >
                    Open Trip Planner <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onCreateTrip}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#264A32] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1C3825] dark:bg-[#4A7C59]"
                  >
                    Plan Trip Here <Plus className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Places Quick Select List */}
          <div className="flex-1 rounded-3xl border border-[#DCE5D5] bg-white p-5 shadow-xs dark:border-white/10 dark:bg-zinc-950">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#6C826F] dark:text-zinc-400">
              Locations ({filteredPlaces.length})
            </h4>
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {filteredPlaces.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => setSelectedPlace(place)}
                  className={`flex w-full items-center justify-between rounded-xl p-2.5 text-left text-xs font-semibold transition ${
                    selectedPlace.id === place.id
                      ? "bg-[#264A32] text-white dark:bg-[#4A7C59]"
                      : "bg-[#F8FAF5] text-[#14291A] hover:bg-[#E9F2E1] dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#4A7C59] dark:text-[#A8DF8E]" />
                    <span className="truncate">{place.name}, {place.country}</span>
                  </span>
                  <span className="text-[10px] opacity-75">{place.isSaved ? "Saved" : "Explore"}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
