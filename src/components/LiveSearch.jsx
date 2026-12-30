import React, { useState, useEffect } from "react";
import {
  Search,
  MapPin,
  Image as ImageIcon,
  Loader2,
  X,
  ExternalLink,
  Maximize2,
  Sparkles,
} from "lucide-react";

const QUICK_PLACES = [
  "Paris",
  "Kyoto",
  "Lauterbrunnen",
  "Bengaluru",
  "Santorini",
  "Tokyo",
];

// Fuzzy autocomplete via same-origin proxy (/api/places) with CORS-safe Open-Meteo fallback
const searchLocationsFuzzy = async (text) => {
  const q = text.trim();
  if (!q) return [];

  try {
    const res = await fetch(
      `/api/places?q=${encodeURIComponent(q)}&limit=6&lang=en`,
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.features)) {
        return data.features.map((f) => {
          const p = f.properties || {};
          const [lon, lat] = f.geometry.coordinates;
          return {
            id: `${p.osm_type || "n"}-${p.osm_id || `${lat}-${lon}`}`,
            name: p.name || p.city || p.state || "Unknown",
            admin1: p.state || p.county || "",
            country: p.country || "",
            latitude: lat,
            longitude: lon,
          };
        });
      }
    }
  } catch {
    // Fall back to Open-Meteo Geocoding API (CORS-enabled)
  }

  const fallbackRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`,
  );
  if (!fallbackRes.ok) return [];
  const fallbackData = await fallbackRes.json();

  return (fallbackData.results || []).map((r) => ({
    id: `om-${r.id}`,
    name: r.name || "Unknown",
    admin1: r.admin1 || "",
    country: r.country || "",
    latitude: r.latitude,
    longitude: r.longitude,
  }));
};

// Fetch place images from Wikimedia Commons (no API key needed)
const fetchPlaceImages = async (placeName) => {
  const cleanPlace = placeName.split(",")[0].trim();

  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrnamespace: "6", // File namespace
    gsrlimit: "12",
    gsrsearch: `${cleanPlace} filetype:bitmap`,
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata",
    iiurlwidth: "800",
    format: "json",
    origin: "*",
  });

  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`);
  const data = await res.json();
  const pages = data?.query?.pages ? Object.values(data.query.pages) : [];

  return pages
    .map((page) => {
      const info = page.imageinfo?.[0];
      if (!info?.thumburl && !info?.url) return null;
      const mime = info.mime || "";
      if (mime && !mime.startsWith("image/")) return null;
      const cleanTitle = (page.title || "")
        .replace(/^File:/i, "")
        .replace(/\.[a-zA-Z0-9]+$/, "")
        .replace(/_/g, " ");
      return {
        id: page.pageid,
        title: cleanTitle,
        thumbUrl: info.thumburl || info.url,
        fullUrl: info.url,
        pageUrl: info.descriptionurl,
        artist:
          info.extmetadata?.Artist?.value?.replace(/<[^>]+>/g, "") ||
          "Wikimedia Commons",
      };
    })
    .filter(Boolean);
};

export const LiveSearch = () => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [selectedPlace, setSelectedPlace] = useState("");
  const [images, setImages] = useState([]);
  const [loadingImages, setLoadingImages] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [lightboxImg, setLightboxImg] = useState(null);

  // Debounced live location suggestions
  useEffect(() => {
    const trimmed = query.trim();
    if (!showSuggestions || trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const results = await searchLocationsFuzzy(trimmed);
        setSuggestions(results);
      } catch {
        setSuggestions([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, showSuggestions]);

  const loadImagesForPlace = async (placeLabel) => {
    if (!placeLabel.trim()) return;
    setSelectedPlace(placeLabel.trim());
    setQuery(placeLabel.trim());
    setShowSuggestions(false);
    setSuggestions([]);
    setErrorMsg("");
    setLoadingImages(true);

    try {
      const results = await fetchPlaceImages(placeLabel.trim());
      setImages(results);
      if (results.length === 0) {
        setErrorMsg(
          `No images found for "${placeLabel}". Try another place name.`,
        );
      }
    } catch {
      setErrorMsg("Could not load images right now. Please try again.");
      setImages([]);
    } finally {
      setLoadingImages(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    loadImagesForPlace(query);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header & Search Box */}
      <div className="rounded-3xl border border-[#DCE5D5] bg-white p-6 shadow-xs dark:border-white/10 dark:bg-zinc-950">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-[#14291A] dark:text-white">
              <ImageIcon className="h-6 w-6 text-[#4A7C59]" />
              Live Place Search
            </h2>
            <p className="mt-1 text-sm text-[#5D7360] dark:text-zinc-400">
              Type any city or destination to preview real photos before you
              plan.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="relative mt-5 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C826F] dark:text-zinc-400" />
            <input
              type="text"
              value={query}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder="Search a place (e.g. Kyoto, Paris, Bengaluru)..."
              className="w-full rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] py-3 pl-10 pr-4 text-sm text-[#14291A] placeholder-[#6C826F] outline-none transition focus:border-[#4A7C59] focus:bg-white dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-400 dark:focus:border-[#6BA377] dark:focus:bg-zinc-800"
            />
          </div>

          <button
            type="submit"
            disabled={loadingImages}
            className="inline-flex items-center gap-2 rounded-xl bg-[#264A32] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1C3825] disabled:opacity-60 dark:bg-[#4A7C59] dark:hover:bg-[#3A6347]"
          >
            {loadingImages ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Search"
            )}
          </button>
        </form>

        {/* Autocomplete Dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="mt-2 max-h-60 divide-y divide-[#E4ECDE] overflow-y-auto rounded-2xl border border-[#DCE5D5] bg-[#FAFBF7] dark:divide-white/10 dark:border-white/15 dark:bg-zinc-900">
            {suggestions.map((loc) => {
              const label = `${loc.name}${loc.country ? `, ${loc.country}` : ""}`;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => loadImagesForPlace(label)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition hover:bg-[#E9F2E1] dark:hover:bg-zinc-800"
                >
                  <span className="flex items-center gap-2 font-semibold text-[#14291A] dark:text-white">
                    <MapPin className="h-4 w-4 text-[#4A7C59] dark:text-[#A8DF8E]" />
                    {loc.name}
                    {loc.admin1 ? `, ${loc.admin1}` : ""}
                    {loc.country ? `, ${loc.country}` : ""}
                  </span>
                  <span className="text-xs text-[#6C826F] dark:text-zinc-400">
                    View photos
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Quick-Pick Chips */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C826F] dark:text-zinc-400">
            <Sparkles className="h-3.5 w-3.5 text-[#4A7C59]" />
            Popular:
          </span>
          {QUICK_PLACES.map((place) => (
            <button
              key={place}
              type="button"
              onClick={() => loadImagesForPlace(place)}
              className="rounded-full border border-[#DCE5D5] bg-[#FAFBF7] px-3 py-1 text-xs font-semibold text-[#264A32] transition hover:bg-[#E9F2E1] dark:border-white/10 dark:bg-zinc-900 dark:text-[#A8DF8E] dark:hover:bg-zinc-800"
            >
              {place}
            </button>
          ))}
        </div>
      </div>

      {/* Loading State */}
      {loadingImages && (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-[#DCE5D5] bg-white py-16 text-[#5D7360] dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-400">
          <Loader2 className="h-7 w-7 animate-spin text-[#4A7C59]" />
          <p className="mt-3 text-sm font-medium">
            Fetching images for {selectedPlace}...
          </p>
        </div>
      )}

      {/* Error / Empty Message */}
      {!loadingImages && errorMsg && (
        <div className="rounded-3xl border border-dashed border-[#DCE5D5] bg-white p-10 text-center text-sm text-[#5D7360] dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-400">
          {errorMsg}
        </div>
      )}

      {/* Image Gallery Grid */}
      {!loadingImages && images.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-lg font-bold text-[#14291A] dark:text-white">
              Photos of {selectedPlace}
            </h3>
            <span className="text-xs font-medium text-[#6C826F] dark:text-zinc-400">
              {images.length} results
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((img) => (
              <div
                key={img.id}
                onClick={() => setLightboxImg(img)}
                className="group cursor-pointer overflow-hidden rounded-2xl border border-[#DCE5D5] bg-white shadow-xs transition hover:shadow-md dark:border-white/10 dark:bg-zinc-950"
              >
                <div className="relative h-56 w-full overflow-hidden bg-[#F3F7EE] dark:bg-zinc-900">
                  <img
                    src={img.thumbUrl}
                    alt={img.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/25">
                    <span className="rounded-full bg-white/90 p-2 text-[#14291A] opacity-0 shadow-xs transition group-hover:opacity-100">
                      <Maximize2 className="h-4 w-4" />
                    </span>
                  </div>
                </div>

                <div className="p-3.5">
                  <p className="truncate text-sm font-semibold text-[#14291A] dark:text-white">
                    {img.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#6C826F] dark:text-zinc-400">
                    {img.artist}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Initial Empty State */}
      {!loadingImages && !errorMsg && images.length === 0 && (
        <div className="rounded-3xl border border-dashed border-[#DCE5D5] bg-white py-16 text-center dark:border-white/10 dark:bg-zinc-950">
          <ImageIcon className="mx-auto h-10 w-10 text-[#6C826F] opacity-60" />
          <p className="mt-3 text-sm font-semibold text-[#14291A] dark:text-white">
            Search any place to explore its photos
          </p>
          <p className="mt-1 text-xs text-[#6C826F] dark:text-zinc-400">
            Try typing a city above or click one of the popular destinations.
          </p>
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-zinc-950"
          >
            <button
              type="button"
              onClick={() => setLightboxImg(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2 text-white transition hover:bg-black/80"
              title="Close"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="max-h-[75vh] overflow-hidden bg-zinc-950">
              <img
                src={lightboxImg.fullUrl}
                alt={lightboxImg.title}
                className="mx-auto max-h-[75vh] w-auto object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#14291A] dark:text-white">
                  {lightboxImg.title}
                </p>
                <p className="text-xs text-[#6C826F] dark:text-zinc-400">
                  {lightboxImg.artist}
                </p>
              </div>
              {lightboxImg.pageUrl && (
                <a
                  href={lightboxImg.pageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#264A32] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1C3825] dark:bg-[#4A7C59]"
                >
                  Source
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
