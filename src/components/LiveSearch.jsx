import React, { useState, useEffect, useCallback } from "react";
import {
  Search,
  MapPin,
  Image as ImageIcon,
  Loader2,
  X,
  ExternalLink,
  Maximize2,
  Sparkles,
  Clock,
  Copy,
  Check,
  Filter,
} from "lucide-react";

const QUICK_PLACES = [
  "Paris",
  "Kyoto",
  "Lauterbrunnen",
  "Bengaluru",
  "Santorini",
  "Tokyo",
  "New York",
  "Bali",
];

const CATEGORIES = [
  { id: "all", label: "All", keyword: "" },
  { id: "nature", label: "🌿 Nature", keyword: "nature landscape" },
  {
    id: "architecture",
    label: "🏛️ Architecture",
    keyword: "architecture building",
  },
  { id: "landmark", label: "📍 Landmark", keyword: "landmark monument" },
  { id: "street", label: "🛤️ Street", keyword: "street city" },
  { id: "food", label: "🍜 Food", keyword: "food cuisine" },
];

const MAX_RECENT = 6;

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
    /* fall through */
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

// Fetch real, high-resolution photos via Wikimedia Commons API (no API key required)
const fetchPlaceImages = async (placeName, categoryKeyword = "") => {
  const base = placeName.split(",")[0].trim();
  const query = categoryKeyword ? `${base} ${categoryKeyword}` : base;

  const url =
    `https://commons.wikimedia.org/w/api.php` +
    `?action=query` +
    `&generator=search` +
    `&gsrnamespace=6` + // File namespace (images)
    `&gsrsearch=${encodeURIComponent(query)}` +
    `&gsrlimit=18` + // Fetch extra so we can filter out SVGs/docs
    `&prop=imageinfo` +
    `&iiprop=url|extmetadata|mime` +
    `&iiurlwidth=800` + // Optimized thumbnail width
    `&format=json` +
    `&origin=*`; // Enables CORS

  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch images");

  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});

  return pages
    .map((page) => {
      const info = page.imageinfo?.[0];
      if (!info) return null;

      // Keep only standard raster photos (skip SVGs, PDFs, TIFs, etc.)
      const allowedMimes = ["image/jpeg", "image/png", "image/webp"];
      if (!allowedMimes.includes(info.mime)) return null;

      // Clean up the file title for display
      const rawTitle = page.title
        .replace(/^File:/i, "")
        .replace(/\.[^.]+$/, "")
        .replace(/_/g, " ");
      const artistRaw = info.extmetadata?.Artist?.value || "Wikimedia Commons";
      const artist =
        artistRaw.replace(/<[^>]*>/g, "").trim() || "Wikimedia Commons";

      return {
        id: String(page.pageid),
        title: rawTitle,
        thumbUrl: info.thumburl || info.url,
        fullUrl: info.url,
        pageUrl:
          info.descriptionurl ||
          `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
        artist: artist.length > 45 ? artist.slice(0, 45) + "…" : artist,
      };
    })
    .filter(Boolean)
    .slice(0, 12);
};

// Skeleton card for loading state
const SkeletonCard = () => (
  <div className="overflow-hidden rounded-2xl border border-[#DCE5D5] bg-white dark:border-white/10 dark:bg-zinc-950 animate-pulse">
    <div className="h-56 w-full bg-[#E9F2E1] dark:bg-zinc-800" />
    <div className="p-3.5 space-y-2">
      <div className="h-3 w-3/4 rounded bg-[#DCE5D5] dark:bg-zinc-700" />
      <div className="h-2.5 w-1/2 rounded bg-[#E9F2E1] dark:bg-zinc-800" />
    </div>
  </div>
);

export const LiveSearch = () => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState("");
  const [images, setImages] = useState([]);
  const [loadingImages, setLoadingImages] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [lightboxImg, setLightboxImg] = useState(null);
  const [activeCategory, setActiveCategory] = useState("all");
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tp_recent_searches") || "[]");
    } catch {
      return [];
    }
  });
  const [copied, setCopied] = useState(false);

  // Escape key closes lightbox
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setLightboxImg(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Debounced autocomplete
  useEffect(() => {
    const trimmed = query.trim();
    if (!showSuggestions || trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setSuggestions(await searchLocationsFuzzy(trimmed));
      } catch {
        setSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, showSuggestions]);

  const addToRecent = useCallback((label) => {
    setRecentSearches((prev) => {
      const updated = [label, ...prev.filter((p) => p !== label)].slice(
        0,
        MAX_RECENT,
      );
      localStorage.setItem("tp_recent_searches", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearRecent = () => {
    setRecentSearches([]);
    localStorage.removeItem("tp_recent_searches");
  };

  const loadImagesForPlace = useCallback(
    async (placeLabel, catId = activeCategory) => {
      if (!placeLabel.trim()) return;
      const cat = CATEGORIES.find((c) => c.id === catId) || CATEGORIES[0];
      setSelectedPlace(placeLabel.trim());
      setQuery(placeLabel.trim());
      setShowSuggestions(false);
      setSuggestions([]);
      setErrorMsg("");
      setLoadingImages(true);
      setImages([]);
      addToRecent(placeLabel.trim());

      try {
        const results = await fetchPlaceImages(placeLabel.trim(), cat.keyword);
        setImages(results);
        if (results.length === 0) {
          setErrorMsg(
            `No images found for "${placeLabel}" in this category. Try another filter.`,
          );
        }
      } catch {
        setErrorMsg("Could not load images right now. Please try again.");
      } finally {
        setLoadingImages(false);
      }
    },
    [activeCategory, addToRecent],
  );

  const handleCategoryChange = (catId) => {
    setActiveCategory(catId);
    if (selectedPlace) loadImagesForPlace(selectedPlace, catId);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    loadImagesForPlace(query);
  };

  const handleCopyUrl = async () => {
    if (!lightboxImg?.fullUrl) return;
    await navigator.clipboard.writeText(lightboxImg.fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
          {images.length > 0 && (
            <span className="rounded-full bg-[#E9F2E1] px-3 py-1 text-xs font-semibold text-[#264A32] dark:bg-zinc-800 dark:text-[#A8DF8E]">
              {images.length} photos
            </span>
          )}
        </div>

        {/* Search Input */}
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
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              placeholder="Search a place (e.g. Kyoto, Paris, Bengaluru)..."
              className="w-full rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] py-3 pl-10 pr-4 text-sm text-[#14291A] placeholder-[#6C826F] outline-none transition focus:border-[#4A7C59] focus:bg-white dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-400 dark:focus:border-[#6BA377] dark:focus:bg-zinc-800"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSuggestions([]);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6C826F] hover:text-[#14291A] dark:text-zinc-400 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loadingImages || !query.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#264A32] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1C3825] disabled:opacity-50 dark:bg-[#4A7C59] dark:hover:bg-[#3A6347]"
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
          <div className="mt-2 max-h-60 divide-y divide-[#E4ECDE] overflow-y-auto rounded-2xl border border-[#DCE5D5] bg-[#FAFBF7] shadow-lg dark:divide-white/10 dark:border-white/15 dark:bg-zinc-900">
            {suggestions.map((loc) => {
              const label = `${loc.name}${loc.country ? `, ${loc.country}` : ""}`;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onMouseDown={() => loadImagesForPlace(label)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition hover:bg-[#E9F2E1] dark:hover:bg-zinc-800"
                >
                  <span className="flex items-center gap-2 font-semibold text-[#14291A] dark:text-white">
                    <MapPin className="h-4 w-4 text-[#4A7C59] dark:text-[#A8DF8E]" />
                    {loc.name}
                    {loc.admin1 ? `, ${loc.admin1}` : ""}
                    {loc.country ? `, ${loc.country}` : ""}
                  </span>
                  <span className="text-xs text-[#6C826F] dark:text-zinc-400">
                    View photos →
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Quick-Pick Chips */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C826F] dark:text-zinc-400">
            <Sparkles className="h-3.5 w-3.5 text-[#4A7C59]" /> Popular:
          </span>
          {QUICK_PLACES.map((place) => (
            <button
              key={place}
              type="button"
              onClick={() => loadImagesForPlace(place)}
              className="rounded-full border border-[#DCE5D5] bg-[#FAFBF7] px-3 py-1 text-xs font-semibold text-[#264A32] transition hover:border-[#4A7C59] hover:bg-[#E9F2E1] dark:border-white/10 dark:bg-zinc-900 dark:text-[#A8DF8E] dark:hover:bg-zinc-800"
            >
              {place}
            </button>
          ))}
        </div>

        {/* Recent Searches */}
        {recentSearches.length > 0 && !selectedPlace && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E9F2E1] pt-4 dark:border-white/10">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C826F] dark:text-zinc-400">
              <Clock className="h-3.5 w-3.5" /> Recent:
            </span>
            {recentSearches.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => loadImagesForPlace(r)}
                className="rounded-full bg-[#F3F7EE] px-3 py-1 text-xs font-medium text-[#4A7C59] transition hover:bg-[#E9F2E1] dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              >
                {r}
              </button>
            ))}
            <button
              type="button"
              onClick={clearRecent}
              className="ml-auto text-xs text-[#6C826F] underline-offset-2 hover:underline dark:text-zinc-500"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Category Filter Tabs — only shown after a search */}
      {selectedPlace && (
        <div className="flex flex-wrap items-center gap-2 px-1">
          <Filter className="h-4 w-4 text-[#6C826F] dark:text-zinc-400" />
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                activeCategory === cat.id
                  ? "border-[#264A32] bg-[#264A32] text-white dark:border-[#4A7C59] dark:bg-[#4A7C59]"
                  : "border-[#DCE5D5] bg-white text-[#264A32] hover:bg-[#E9F2E1] dark:border-white/10 dark:bg-zinc-900 dark:text-[#A8DF8E] dark:hover:bg-zinc-800"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}

      {/* Loading — Skeleton Grid */}
      {loadingImages && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {/* Error / Empty */}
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
                className="group cursor-pointer overflow-hidden rounded-2xl border border-[#DCE5D5] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-zinc-950"
              >
                <div className="relative h-56 w-full overflow-hidden bg-[#F3F7EE] dark:bg-zinc-900">
                  <img
                    src={img.thumbUrl}
                    alt={img.title}
                    loading="lazy"
                    onError={(e) => {
                      const card = e.currentTarget.closest("div.group");
                      if (card) card.style.display = "none";
                    }}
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
      {!loadingImages && !errorMsg && images.length === 0 && !selectedPlace && (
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

      {/* Fullscreen Lightbox */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-zinc-950"
          >
            {/* Close */}
            <button
              type="button"
              onClick={() => setLightboxImg(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2 text-white transition hover:bg-black/80"
              title="Close (Esc)"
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
              <div className="flex items-center gap-2">
                {/* Copy URL */}
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  title="Copy image URL"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5D5] px-4 py-2 text-xs font-semibold text-[#264A32] transition hover:bg-[#E9F2E1] dark:border-white/10 dark:text-[#A8DF8E] dark:hover:bg-zinc-800"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? "Copied!" : "Copy URL"}
                </button>
                {/* Source link */}
                {lightboxImg.pageUrl && (
                  <a
                    href={lightboxImg.pageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#264A32] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1C3825] dark:bg-[#4A7C59]"
                  >
                    Source <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
