import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Search,
  MapPin,
  CloudSun,
  Clock,
  CalendarDays,
  Plus,
  Trash2,
  Scale,
  Save,
  Check,
  Utensils,
  Camera,
  Train,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
  Circle,
  Wallet,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { BudgetConverter } from "./BudgetConverter";

const CATEGORY_META = {
  sightseeing: { label: "Sightseeing", icon: Camera },
  food: { label: "Food", icon: Utensils },
  transport: { label: "Transport", icon: Train },
};

const createEmptyDays = (count = 5) =>
  Array.from({ length: count }, (_, i) => ({
    day: i + 1,
    activities: [],
  }));

const formatDayDate = (startDateStr, dayOffset) => {
  if (!startDateStr) return null;
  const date = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  date.setDate(date.getDate() + dayOffset);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
};

const weatherLabel = (code) => {
  if (code === 0) return "Clear sky";
  if ([1, 2, 3].includes(code)) return "Partly cloudy";
  if ([45, 48].includes(code)) return "Foggy";
  if ([51, 53, 55, 61, 63, 65].includes(code)) return "Rain";
  if ([71, 73, 75].includes(code)) return "Snow";
  if ([80, 81, 82].includes(code)) return "Rain showers";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  return "Cloudy";
};

const searchLocationsFuzzy = async (text) => {
  const q = text.trim();
  if (!q) return [];

  try {
    const res = await fetch(
      `/api/places?q=${encodeURIComponent(q)}&limit=8&lang=en`,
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
            timezone: p.timezone || "",
          };
        });
      }
    }
  } catch {
    // Fall back to Open-Meteo Geocoding API (CORS-enabled)
  }

  const fallbackRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`,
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
    timezone: r.timezone || "",
  }));
};

// Fetch the best representative photo for a destination from Wikipedia with Unsplash fallback
const fetchDestinationCover = async (placeName) => {
  const title = placeName.split(",")[0].trim();
  const params = new URLSearchParams({
    action: "query",
    prop: "pageimages",
    format: "json",
    piprop: "original",
    titles: title,
    origin: "*",
  });
  try {
    const res = await fetch(`https://en.wikipedia.org/w/api.php?${params}`);
    const data = await res.json();
    const pages = data?.query?.pages;
    if (pages) {
      const page = Object.values(pages)[0];
      if (page?.original?.source) return page.original.source;
    }
  } catch { /* silent */ }
  // Fallback to Unsplash for a high-quality travel photo if Wikipedia has none
  return `https://source.unsplash.com/featured/?${encodeURIComponent(title)},landmark,travel`;
};

export const TripPlannerCard = ({
  savedTrip,
  onSaveTrip,
  onRemoveTrip,
  onNewTrip,
}) => {
  // Primary destination search + live suggestions
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Selected destination & weather
  const [destination, setDestination] = useState(null);
  const [coverImage, setCoverImage] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const localTimeRef = useRef(null); // direct DOM ref — avoids re-render every second

  // Start date for the itinerary
  const [startDate, setStartDate] = useState("");

  // Expected budget & actual spent (editable anytime, including after saving)
  const [budgetCurrency, setBudgetCurrency] = useState(() => {
    try {
      const s = JSON.parse(localStorage.getItem("tp_settings_v1") || "{}");
      return s.currency || "INR";
    } catch { return "INR"; }
  });
  const [expectedBudget, setExpectedBudget] = useState("");
  const [actualSpent, setActualSpent] = useState("");

  // Last converted budget (captured from your BudgetConverter component)
  const [budgetInfo, setBudgetInfo] = useState(null);

  // Custom-length itinerary
  const [days, setDays] = useState(createEmptyDays(5));
  const [selectedDay, setSelectedDay] = useState(1);
  const [activityTitle, setActivityTitle] = useState("");
  const [activityCategory, setActivityCategory] = useState("sightseeing");

  // Comparison destination + live suggestions
  const [compareQuery, setCompareQuery] = useState("London");
  const [compareResults, setCompareResults] = useState([]);
  const [showCompareSuggestions, setShowCompareSuggestions] = useState(false);
  const [compareCity, setCompareCity] = useState(null);
  const [compareWeather, setCompareWeather] = useState(null);
  const [comparing, setComparing] = useState(false);

  // Save / Validation feedback
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Listen for settings changes (e.g. default currency)
  useEffect(() => {
    const onSettingsChanged = (e) => {
      const s = e.detail || {};
      if (s.currency && !savedTrip?.budgetCurrency) {
        setBudgetCurrency(s.currency);
      }
    };
    window.addEventListener("tp-settings-changed", onSettingsChanged);
    return () => window.removeEventListener("tp-settings-changed", onSettingsChanged);
  }, [savedTrip]);

  // 1. Load selected savedTrip
  useEffect(() => {
    if (savedTrip) {
      if (savedTrip.destination) {
        setDestination(savedTrip.destination);
        setQuery(
          `${savedTrip.destination.name}${
            savedTrip.destination.country
              ? `, ${savedTrip.destination.country}`
              : ""
          }`,
        );
      }
      if (savedTrip.startDate) setStartDate(savedTrip.startDate);
      if (savedTrip.budgetCurrency) setBudgetCurrency(savedTrip.budgetCurrency);
      if (savedTrip.expectedBudget !== undefined)
        setExpectedBudget(String(savedTrip.expectedBudget));
      if (savedTrip.actualSpent !== undefined)
        setActualSpent(String(savedTrip.actualSpent));
      if (savedTrip.weather) setWeather(savedTrip.weather);
      if (savedTrip.coverImage) setCoverImage(savedTrip.coverImage);
      if (savedTrip.budgetInfo) setBudgetInfo(savedTrip.budgetInfo);
      if (savedTrip.days?.length) setDays(savedTrip.days);
      if (savedTrip.compareCity) {
        setCompareCity(savedTrip.compareCity);
        setCompareQuery(savedTrip.compareCity.name);
      }
      if (savedTrip.compareWeather) setCompareWeather(savedTrip.compareWeather);
    }
  }, [savedTrip]);

  // 2. Live clock — update DOM directly to avoid re-rendering the whole component every second
  useEffect(() => {
    if (!destination?.timezone) {
      if (localTimeRef.current) localTimeRef.current.textContent = "";
      return;
    }
    const updateClock = () => {
      if (!localTimeRef.current) return;
      try {
        const formatted = new Intl.DateTimeFormat("en-US", {
          timeZone: destination.timezone,
          weekday: "short",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }).format(new Date());
        localTimeRef.current.textContent = `· ${formatted}`;
      } catch {
        localTimeRef.current.textContent = "";
      }
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, [destination?.timezone]);

  // 3. Live fuzzy autocomplete for main destination search
  useEffect(() => {
    const trimmed = query.trim();
    if (!showSuggestions || trimmed.length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchLocationsFuzzy(trimmed);
        setSearchResults(results);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, showSuggestions]);

  // 4. Live fuzzy autocomplete for comparison city search
  useEffect(() => {
    const trimmed = compareQuery.trim();
    if (!showCompareSuggestions || trimmed.length < 2) {
      setCompareResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const results = await searchLocationsFuzzy(trimmed);
        setCompareResults(results);
      } catch {
        setCompareResults([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [compareQuery, showCompareSuggestions]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setShowSuggestions(true);
    setSearching(true);
    try {
      const results = await searchLocationsFuzzy(query);
      setSearchResults(results);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectLocation = async (loc) => {
    setDestination(loc);
    setCoverImage(null); // reset while fetching
    setSaveError("");
    setShowSuggestions(false);
    setSearchResults([]);
    setQuery(`${loc.name}${loc.country ? `, ${loc.country}` : ""}`);

    // Fetch destination cover image and weather in parallel
    const label = `${loc.name}${loc.country ? `, ${loc.country}` : ""}`;
    fetchDestinationCover(label).then((url) => {
      if (url) setCoverImage(url);
    });

    setLoadingWeather(true);
    try {
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7`,
      );
      const data = await res.json();
      setWeather(data);
      if (data?.timezone) {
        setDestination((prev) =>
          prev ? { ...prev, timezone: data.timezone } : prev,
        );
      }
    } catch {
      setWeather(null);
    } finally {
      setLoadingWeather(false);
    }
  };

  const handleSelectCompareCity = async (city) => {
    setCompareCity(city);
    setCompareQuery(`${city.name}${city.country ? `, ${city.country}` : ""}`);
    setShowCompareSuggestions(false);
    setCompareResults([]);
    setComparing(true);
    try {
      const wxRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude}&longitude=${city.longitude}&current=temperature_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7`,
      );
      const wxData = await wxRes.json();
      setCompareWeather(wxData);
      if (wxData?.timezone) {
        setCompareCity((prev) =>
          prev ? { ...prev, timezone: wxData.timezone } : prev,
        );
      }
    } finally {
      setComparing(false);
    }
  };

  const handleCompare = async (e) => {
    e.preventDefault();
    if (!compareQuery.trim()) return;
    setComparing(true);
    try {
      const results = await searchLocationsFuzzy(compareQuery);
      const city = results[0];
      if (!city) return;
      await handleSelectCompareCity(city);
    } finally {
      setComparing(false);
    }
  };

  const handleAddDay = () => {
    const nextDay = days.length + 1;
    setDays((prev) => [...prev, { day: nextDay, activities: [] }]);
    setSelectedDay(nextDay);
  };

  const handleRemoveDay = (dayNum) => {
    if (days.length <= 1) return;
    const updated = days
      .filter((d) => d.day !== dayNum)
      .map((d, idx) => ({ ...d, day: idx + 1 }));
    setDays(updated);
    setSelectedDay((prev) => Math.min(prev, updated.length));
  };

  const handleAddActivity = (e) => {
    e.preventDefault();
    if (!activityTitle.trim()) return;
    const newItem = {
      id: Date.now(),
      title: activityTitle.trim(),
      category: activityCategory,
      completed: false,
    };
    setDays((prev) =>
      prev.map((d) =>
        d.day === selectedDay
          ? { ...d, activities: [...d.activities, newItem] }
          : d,
      ),
    );
    setActivityTitle("");
    setSaveError("");
  };

  // Toggle completed state for a task
  const handleToggleActivity = (dayNum, id) => {
    setDays((prev) =>
      prev.map((d) =>
        d.day === dayNum
          ? {
              ...d,
              activities: d.activities.map((a) =>
                a.id === id ? { ...a, completed: !a.completed } : a,
              ),
            }
          : d,
      ),
    );
  };

  const handleRemoveActivity = (dayNum, id) => {
    setDays((prev) =>
      prev.map((d) =>
        d.day === dayNum
          ? { ...d, activities: d.activities.filter((a) => a.id !== id) }
          : d,
      ),
    );
  };

  const handleSaveTrip = () => {
    const totalActivities = days.reduce(
      (sum, d) => sum + d.activities.length,
      0,
    );

    if (!destination) {
      setSaveError(
        "Please fill in your trip details first — search and select a destination before saving.",
      );
      return;
    }

    if (totalActivities === 0) {
      setSaveError(
        "Please add at least one activity to your itinerary before saving.",
      );
      return;
    }

    setSaveError("");
    const payload = {
      id: savedTrip?.id || `trip-${Date.now()}`,
      destination,
      coverImage: coverImage || savedTrip?.coverImage || null,
      startDate,
      budgetCurrency,
      expectedBudget: expectedBudget === "" ? "" : Number(expectedBudget),
      actualSpent: actualSpent === "" ? "" : Number(actualSpent),
      weather,
      budgetInfo,
      days,
      compareCity,
      compareWeather,
      savedAt: new Date().toISOString(),
    };

    if (onSaveTrip) onSaveTrip(payload);

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleRemoveTrip = () => {
    if (savedTrip?.id && onRemoveTrip) onRemoveTrip(savedTrip.id);
    setDestination(null);
    setStartDate("");
    setBudgetCurrency("INR");
    setExpectedBudget("");
    setActualSpent("");
    setWeather(null);
    setQuery("");
    setBudgetInfo(null);
    setDays(createEmptyDays(5));
    setSelectedDay(1);
    setCompareCity(null);
    setCompareWeather(null);
    setCompareQuery("London");
    setSaveError("");
    setSavedNotice(false);
  };

  // Budget comparison calculations
  const expectedNum = expectedBudget === "" ? null : Number(expectedBudget);
  const spentNum = actualSpent === "" ? null : Number(actualSpent);
  const hasComparison =
    expectedNum !== null &&
    spentNum !== null &&
    !Number.isNaN(expectedNum) &&
    !Number.isNaN(spentNum);
  const budgetDiff = hasComparison ? expectedNum - spentNum : 0; // >0 means saved/less, <0 means overspent
  const spentPercent =
    hasComparison && expectedNum > 0
      ? Math.min(Math.round((spentNum / expectedNum) * 100), 100)
      : 0;

  const activeDayData = days.find((d) => d.day === selectedDay) || days[0];
  const activeDayDate = formatDayDate(startDate, selectedDay - 1);
  const activeDayCompletedCount = activeDayData.activities.filter(
    (a) => a.completed,
  ).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header Bar + New / Remove / Save Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/15 bg-black/35 p-6 text-white shadow-xl backdrop-blur-md">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
            Trip Workspace
          </h2>
          <p className="mt-1 text-sm text-white/75">
            Search a destination, plan your {days.length}-day trip, track your
            budget vs actual spend, and save your progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onNewTrip && (
            <button
              type="button"
              onClick={onNewTrip}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <Plus className="h-4 w-4" />
              New Trip
            </button>
          )}

          {(destination || savedTrip) && (
            <button
              type="button"
              onClick={handleRemoveTrip}
              className="inline-flex items-center gap-2 rounded-full border border-red-400/30 bg-red-500/15 px-4 py-2.5 text-sm font-semibold text-red-200 transition hover:bg-red-500/30"
            >
              <Trash2 className="h-4 w-4" />
              Remove Trip
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveTrip}
            className="inline-flex items-center gap-2 rounded-full bg-[#A8DF8E] px-5 py-2.5 text-sm font-bold text-[#14291A] shadow-lg transition hover:bg-[#95d178] active:scale-95"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4" />
                Trip Saved
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Trip
              </>
            )}
          </button>
        </div>
      </div>

      {/* Empty-Trip Validation Warning */}
      {saveError && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-400/40 bg-amber-500/20 px-4 py-3 text-sm font-medium text-amber-100 backdrop-blur-md">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
          <span>{saveError}</span>
        </div>
      )}

      {/* 1. DESTINATION SEARCH & LIVE SUGGESTIONS */}
      <div className="rounded-3xl border border-white/15 bg-black/35 p-6 text-white shadow-xl backdrop-blur-md">
        <form onSubmit={handleSearch} className="relative flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
            <input
              type="text"
              value={query}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder="Search city (e.g. Paris)..."
              className="w-full rounded-xl border border-white/15 bg-white/10 py-2.5 pl-10 pr-4 text-sm text-white placeholder-white/50 outline-none transition focus:border-[#A8DF8E]/70 focus:bg-white/15"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="inline-flex items-center gap-2 rounded-xl bg-[#A8DF8E] px-5 py-2.5 text-sm font-bold text-[#14291A] transition hover:bg-[#95d178] disabled:opacity-60"
          >
            {searching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Search"
            )}
          </button>
        </form>

        {/* Live Matching Locations Dropdown */}
        {showSuggestions && searchResults.length > 0 && (
          <div className="mt-3 max-h-60 divide-y divide-white/10 overflow-y-auto rounded-2xl border border-white/15 bg-black/60 backdrop-blur-md">
            {searchResults.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => handleSelectLocation(loc)}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition hover:bg-white/15"
              >
                <span className="flex items-center gap-2 font-semibold text-white">
                  <MapPin className="h-4 w-4 text-[#A8DF8E]" />
                  {loc.name}
                  {loc.admin1 ? `, ${loc.admin1}` : ""}
                  {loc.country ? `, ${loc.country}` : ""}
                </span>
                <span className="text-xs text-white/60">
                  {loc.latitude.toFixed(2)}°, {loc.longitude.toFixed(2)}°
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Selected Destination Coordinates, Timezone & 7-Day Forecast */}
        {destination && (
          <div className="mt-6 space-y-5 border-t border-white/15 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-white/65">
                  {destination.latitude.toFixed(4)}° N,{" "}
                  {destination.longitude.toFixed(4)}° E
                </div>
                <h3 className="text-2xl font-extrabold text-white">
                  {destination.name}, {destination.country}
                </h3>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-[#A8DF8E]">
                <Clock className="h-4 w-4" />
                <span>{destination.timezone || "Loading timezone..."}</span>
                <span ref={localTimeRef} />
              </div>
            </div>

            {loadingWeather ? (
              <div className="flex items-center gap-2 text-sm text-white/70">
                <Loader2 className="h-4 w-4 animate-spin" />
                Fetching live forecast...
              </div>
            ) : (
              weather?.current && (
                <>
                  <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-white/10 bg-white/10 p-5">
                    <div className="flex items-center gap-3">
                      <CloudSun className="h-10 w-10 text-[#A8DF8E]" />
                      <div>
                        <div className="text-3xl font-extrabold text-white">
                          {Math.round(weather.current.temperature_2m)}°C
                        </div>
                        <div className="text-xs font-medium text-white/75">
                          {weatherLabel(weather.current.weather_code)}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-white/80">
                      Humidity:{" "}
                      <strong>{weather.current.relative_humidity_2m}%</strong>
                    </div>
                    <div className="text-xs text-white/80">
                      Wind:{" "}
                      <strong>{weather.current.wind_speed_10m} km/h</strong>
                    </div>
                  </div>

                  {/* 7-Day Forecast Strip */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                    {weather.daily.time.map((dateStr, idx) => (
                      <div
                        key={dateStr}
                        className="rounded-xl border border-white/10 bg-white/10 p-3 text-center"
                      >
                        <div className="text-[11px] font-bold text-white/70">
                          {new Date(dateStr).toLocaleDateString("en-US", {
                            weekday: "short",
                            day: "numeric",
                          })}
                        </div>
                        <div className="mt-1 text-sm font-extrabold text-white">
                          {Math.round(weather.daily.temperature_2m_max[idx])}°
                        </div>
                        <div className="text-[11px] text-white/55">
                          {Math.round(weather.daily.temperature_2m_min[idx])}°
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )
            )}
          </div>
        )}
      </div>

      {/* 2. MIDDLE GRID: BudgetConverter + CITY COMPARISON */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex justify-center lg:col-span-5 lg:justify-start">
          <BudgetConverter
            onConvert={(amount, from, to) =>
              setBudgetInfo({ amount, from, to })
            }
          />
        </div>

        {/* Compare City */}
        <div className="rounded-3xl border border-white/15 bg-black/35 p-6 text-white shadow-xl backdrop-blur-md lg:col-span-7">
          <h3 className="flex items-center gap-2 text-lg font-bold text-white">
            <Scale className="h-5 w-5 text-[#A8DF8E]" />
            Compare Destinations Weather
          </h3>

          <form onSubmit={handleCompare} className="mt-3 flex gap-2">
            <input
              type="text"
              value={compareQuery}
              onFocus={() => setShowCompareSuggestions(true)}
              onChange={(e) => {
                setCompareQuery(e.target.value);
                setShowCompareSuggestions(true);
              }}
              placeholder="Compare with city (e.g. London)"
              className="flex-1 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm text-white placeholder-white/50 outline-none transition focus:border-[#A8DF8E]/70 focus:bg-white/15"
            />
            <button
              type="submit"
              disabled={comparing}
              className="rounded-xl bg-[#A8DF8E] px-4 py-2 text-sm font-bold text-[#14291A] transition hover:bg-[#95d178] disabled:opacity-60"
            >
              {comparing ? "..." : "Compare"}
            </button>
          </form>

          {showCompareSuggestions && compareResults.length > 0 && (
            <div className="mt-2 max-h-48 divide-y divide-white/10 overflow-y-auto rounded-xl border border-white/15 bg-black/60 backdrop-blur-md">
              {compareResults.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => handleSelectCompareCity(city)}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs font-semibold text-white transition hover:bg-white/15"
                >
                  <span>
                    {city.name}
                    {city.country ? `, ${city.country}` : ""}
                  </span>
                  <span className="font-normal text-white/60">
                    {city.latitude.toFixed(1)}°, {city.longitude.toFixed(1)}°
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
              <div className="text-xs font-semibold uppercase text-white/60">
                Primary
              </div>
              <div className="mt-1 text-lg font-bold text-white">
                {destination ? `${destination.name}` : "Select a city"}
              </div>
              {weather?.current && (
                <div className="mt-2 space-y-1 text-xs text-white/80">
                  <div>
                    Temp:{" "}
                    <strong>
                      {Math.round(weather.current.temperature_2m)}°C
                    </strong>
                  </div>
                  <div>
                    Wind: <strong>{weather.current.wind_speed_10m} km/h</strong>
                  </div>
                  <div>Timezone: {destination.timezone}</div>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
              <div className="text-xs font-semibold uppercase text-white/60">
                Comparison
              </div>
              <div className="mt-1 text-lg font-bold text-white">
                {compareCity ? compareCity.name : "Click Compare"}
              </div>
              {compareWeather?.current && (
                <div className="mt-2 space-y-1 text-xs text-white/80">
                  <div>
                    Temp:{" "}
                    <strong>
                      {Math.round(compareWeather.current.temperature_2m)}°C
                    </strong>
                  </div>
                  <div>
                    Wind:{" "}
                    <strong>
                      {compareWeather.current.wind_speed_10m} km/h
                    </strong>
                  </div>
                  <div>Timezone: {compareCity.timezone}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. EXPECTED BUDGET VS ACTUAL SPENT */}
      <div className="rounded-3xl border border-white/15 bg-black/35 p-6 text-white shadow-xl backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-white">
              <Wallet className="h-5 w-5 text-[#A8DF8E]" />
              Trip Budget Tracker
            </h3>
            <p className="mt-0.5 text-xs text-white/65">
              Set your expected budget now, and update your actual spend anytime
              — even after saving the trip.
            </p>
          </div>

          <select
            value={budgetCurrency}
            onChange={(e) => setBudgetCurrency(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white outline-none transition focus:border-[#A8DF8E]/70"
          >
            <option value="INR" className="bg-zinc-900 text-white">
              INR (₹)
            </option>
            <option value="USD" className="bg-zinc-900 text-white">
              USD ($)
            </option>
            <option value="EUR" className="bg-zinc-900 text-white">
              EUR (€)
            </option>
            <option value="GBP" className="bg-zinc-900 text-white">
              GBP (£)
            </option>
            <option value="JPY" className="bg-zinc-900 text-white">
              JPY (¥)
            </option>
          </select>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="expected-budget"
              className="mb-1.5 block text-xs font-semibold text-white/80"
            >
              Expected Budget ({budgetCurrency})
            </label>
            <input
              id="expected-budget"
              type="number"
              min="0"
              step="any"
              value={expectedBudget}
              onChange={(e) => setExpectedBudget(e.target.value)}
              placeholder="e.g. 25000"
              className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white placeholder-white/45 outline-none transition focus:border-[#A8DF8E]/70 focus:bg-white/15"
            />
          </div>

          <div>
            <label
              htmlFor="actual-spent"
              className="mb-1.5 block text-xs font-semibold text-white/80"
            >
              Actual Spent ({budgetCurrency})
            </label>
            <input
              id="actual-spent"
              type="number"
              min="0"
              step="any"
              value={actualSpent}
              onChange={(e) => setActualSpent(e.target.value)}
              placeholder="Enter amount spent after/during trip"
              className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white placeholder-white/45 outline-none transition focus:border-[#A8DF8E]/70 focus:bg-white/15"
            />
          </div>
        </div>

        {/* Live Comparison Result */}
        {hasComparison && (
          <div className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-white/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
              <span className="flex items-center gap-2">
                {budgetDiff >= 0 ? (
                  <>
                    <TrendingDown className="h-4 w-4 text-[#A8DF8E]" />
                    <span className="text-[#A8DF8E]">
                      Under budget by {budgetCurrency}{" "}
                      {Math.abs(budgetDiff).toLocaleString()}
                    </span>
                  </>
                ) : (
                  <>
                    <TrendingUp className="h-4 w-4 text-red-300" />
                    <span className="text-red-300">
                      Over budget by {budgetCurrency}{" "}
                      {Math.abs(budgetDiff).toLocaleString()}
                    </span>
                  </>
                )}
              </span>
              <span className="text-xs font-semibold text-white/75">
                {spentPercent}% used
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  budgetDiff >= 0 ? "bg-[#A8DF8E]" : "bg-red-400"
                }`}
                style={{ width: `${spentPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* 4. CUSTOM-LENGTH DAY-BY-DAY ITINERARY */}
      <div className="rounded-3xl border border-white/15 bg-black/35 p-6 text-white shadow-xl backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-white">
              <CalendarDays className="h-5 w-5 text-[#A8DF8E]" />
              Itinerary Planner
            </h3>
            <p className="mt-0.5 text-xs text-white/65">
              {activeDayData.activities.length > 0
                ? `${activeDayCompletedCount} of ${activeDayData.activities.length} activities completed on Day ${selectedDay}`
                : `Add activities for Day ${selectedDay}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white outline-none transition focus:border-[#A8DF8E]/70 [color-scheme:dark]"
            />
            <button
              type="button"
              onClick={handleAddDay}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Day
            </button>
          </div>
        </div>

        {/* Day Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {days.map((d) => {
            const isSelected = d.day === selectedDay;
            return (
              <div
                key={d.day}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  isSelected
                    ? "border-[#A8DF8E] bg-[#A8DF8E] text-[#14291A]"
                    : "border-white/15 bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedDay(d.day)}
                  className="outline-none"
                >
                  Day {d.day}
                </button>
                {days.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveDay(d.day)}
                    title={`Remove Day ${d.day}`}
                    className={`rounded-full p-0.5 transition ${
                      isSelected
                        ? "hover:bg-black/15"
                        : "text-white/60 hover:bg-white/20 hover:text-white"
                    }`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Active Day Header */}
        <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4">
          <div className="text-sm font-bold text-white">
            Day {selectedDay}
            {activeDayDate && (
              <span className="ml-2 font-normal text-white/65">
                · {activeDayDate}
              </span>
            )}
          </div>
        </div>

        {/* Add Activity Form */}
        <form
          onSubmit={handleAddActivity}
          className="mt-3 flex flex-wrap gap-2 sm:flex-nowrap"
        >
          <input
            type="text"
            value={activityTitle}
            onChange={(e) => setActivityTitle(e.target.value)}
            placeholder={`Add an activity for Day ${selectedDay}...`}
            className="flex-1 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm text-white placeholder-white/50 outline-none transition focus:border-[#A8DF8E]/70 focus:bg-white/15"
          />
          <select
            value={activityCategory}
            onChange={(e) => setActivityCategory(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white outline-none transition focus:border-[#A8DF8E]/70"
          >
            <option value="sightseeing" className="bg-zinc-900 text-white">
              Sightseeing
            </option>
            <option value="food" className="bg-zinc-900 text-white">
              Food
            </option>
            <option value="transport" className="bg-zinc-900 text-white">
              Transport
            </option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#A8DF8E] px-4 py-2 text-sm font-bold text-[#14291A] transition hover:bg-[#95d178]"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>

        {/* Activities List */}
        <div className="mt-4 space-y-2">
          {activeDayData.activities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/20 bg-white/5 p-6 text-center text-xs text-white/60">
              No activities planned for Day {selectedDay} yet.
            </div>
          ) : (
            activeDayData.activities.map((item) => {
              const meta =
                CATEGORY_META[item.category] || CATEGORY_META.sightseeing;
              const Icon = meta.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 transition hover:bg-white/15"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleActivity(selectedDay, item.id)}
                    className="flex flex-1 items-center gap-3 text-left"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#A8DF8E]" />
                    ) : (
                      <Circle className="h-5 w-5 shrink-0 text-white/45" />
                    )}
                    <span
                      className={`text-sm font-medium ${
                        item.completed
                          ? "text-white/50 line-through"
                          : "text-white"
                      }`}
                    >
                      {item.title}
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#A8DF8E]">
                      <Icon className="h-3 w-3" />
                      {meta.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveActivity(selectedDay, item.id)}
                      title="Delete activity"
                      className="rounded-lg p-1.5 text-white/50 transition hover:bg-red-500/20 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
