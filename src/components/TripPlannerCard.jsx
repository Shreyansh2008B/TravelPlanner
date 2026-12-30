import React, { useState, useEffect } from "react";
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
  const [weather, setWeather] = useState(null);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [localTime, setLocalTime] = useState("");

  // Start date for the itinerary
  const [startDate, setStartDate] = useState("");

  // Expected budget & actual spent (editable anytime, including after saving)
  const [budgetCurrency, setBudgetCurrency] = useState("INR");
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
      if (savedTrip.budgetInfo) setBudgetInfo(savedTrip.budgetInfo);
      if (savedTrip.days?.length) setDays(savedTrip.days);
      if (savedTrip.compareCity) {
        setCompareCity(savedTrip.compareCity);
        setCompareQuery(savedTrip.compareCity.name);
      }
      if (savedTrip.compareWeather) setCompareWeather(savedTrip.compareWeather);
    }
  }, [savedTrip]);

  // 2. Live clock for destination's timezone
  useEffect(() => {
    if (!destination?.timezone) return;
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-US", {
          timeZone: destination.timezone,
          weekday: "short",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }).format(new Date());
        setLocalTime(formatted);
      } catch {
        setLocalTime("");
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
    setSaveError("");
    setShowSuggestions(false);
    setSearchResults([]);
    setQuery(`${loc.name}${loc.country ? `, ${loc.country}` : ""}`);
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
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#DCE5D5] bg-white p-6 shadow-xs dark:border-white/10 dark:bg-zinc-950">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#14291A] dark:text-white">
            Trip Workspace
          </h2>
          <p className="mt-1 text-sm text-[#5D7360] dark:text-zinc-400">
            Search a destination, plan your {days.length}-day trip, track your
            budget vs actual spend, and save your progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onNewTrip && (
            <button
              type="button"
              onClick={onNewTrip}
              className="inline-flex items-center gap-2 rounded-full border border-[#DCE5D5] bg-[#FAFBF7] px-4 py-2.5 text-sm font-semibold text-[#14291A] transition hover:bg-[#E9F2E1] dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800"
            >
              <Plus className="h-4 w-4" />
              New Trip
            </button>
          )}

          {(destination || savedTrip) && (
            <button
              type="button"
              onClick={handleRemoveTrip}
              className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
            >
              <Trash2 className="h-4 w-4" />
              Remove Trip
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveTrip}
            className="inline-flex items-center gap-2 rounded-full bg-[#264A32] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1C3825] active:scale-95 dark:bg-[#4A7C59]"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4 text-[#A8DF8E]" />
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
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      {/* 1. DESTINATION SEARCH & LIVE SUGGESTIONS */}
      <div className="rounded-3xl border border-[#DCE5D5] bg-white p-6 shadow-xs dark:border-white/10 dark:bg-zinc-950">
        <form onSubmit={handleSearch} className="relative flex gap-2">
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
              placeholder="Search city (e.g. Paris)..."
              className="w-full rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] py-2.5 pl-10 pr-4 text-sm text-[#14291A] placeholder-[#6C826F] outline-none transition focus:border-[#4A7C59] focus:bg-white dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-400 dark:focus:border-[#6BA377] dark:focus:bg-zinc-800"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="inline-flex items-center gap-2 rounded-xl bg-[#264A32] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1C3825] disabled:opacity-60"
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
          <div className="mt-3 max-h-60 divide-y divide-[#E4ECDE] overflow-y-auto rounded-2xl border border-[#DCE5D5] bg-[#FAFBF7] dark:divide-white/10 dark:border-white/15 dark:bg-zinc-900">
            {searchResults.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => handleSelectLocation(loc)}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition hover:bg-[#E9F2E1] dark:hover:bg-zinc-800"
              >
                <span className="flex items-center gap-2 font-semibold text-[#14291A] dark:text-white">
                  <MapPin className="h-4 w-4 text-[#4A7C59] dark:text-[#A8DF8E]" />
                  {loc.name}
                  {loc.admin1 ? `, ${loc.admin1}` : ""}
                  {loc.country ? `, ${loc.country}` : ""}
                </span>
                <span className="text-xs text-[#6C826F] dark:text-zinc-400">
                  {loc.latitude.toFixed(2)}°, {loc.longitude.toFixed(2)}°
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Selected Destination Coordinates, Timezone & 7-Day Forecast */}
        {destination && (
          <div className="mt-6 space-y-5 border-t border-[#E4ECDE] pt-6 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#5B7360] dark:text-zinc-400">
                  {destination.latitude.toFixed(4)}° N,{" "}
                  {destination.longitude.toFixed(4)}° E
                </div>
                <h3 className="text-2xl font-extrabold text-[#14291A] dark:text-white">
                  {destination.name}, {destination.country}
                </h3>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE5D5] bg-[#F3F7EE] px-4 py-2 text-xs font-semibold text-[#1E3B28] dark:border-white/10 dark:bg-zinc-900 dark:text-[#A8DF8E]">
                <Clock className="h-4 w-4" />
                <span>{destination.timezone || "Loading timezone..."}</span>
                {localTime && <span>· {localTime}</span>}
              </div>
            </div>

            {loadingWeather ? (
              <div className="flex items-center gap-2 text-sm text-[#5D7360] dark:text-zinc-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                Fetching live forecast...
              </div>
            ) : (
              weather?.current && (
                <>
                  <div className="flex flex-wrap items-center gap-6 rounded-2xl bg-[#F3F7EE] p-5 dark:bg-zinc-900">
                    <div className="flex items-center gap-3">
                      <CloudSun className="h-10 w-10 text-[#4A7C59]" />
                      <div>
                        <div className="text-3xl font-extrabold text-[#14291A] dark:text-white">
                          {Math.round(weather.current.temperature_2m)}°C
                        </div>
                        <div className="text-xs font-medium text-[#5D7360] dark:text-zinc-400">
                          {weatherLabel(weather.current.weather_code)}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-[#3C5844] dark:text-zinc-300">
                      Humidity:{" "}
                      <strong>{weather.current.relative_humidity_2m}%</strong>
                    </div>
                    <div className="text-xs text-[#3C5844] dark:text-zinc-300">
                      Wind:{" "}
                      <strong>{weather.current.wind_speed_10m} km/h</strong>
                    </div>
                  </div>

                  {/* 7-Day Forecast Strip */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                    {weather.daily.time.map((dateStr, idx) => (
                      <div
                        key={dateStr}
                        className="rounded-xl border border-[#E4ECDE] bg-[#FAFBF7] p-3 text-center dark:border-white/10 dark:bg-zinc-900"
                      >
                        <div className="text-[11px] font-bold text-[#5B7360] dark:text-zinc-400">
                          {new Date(dateStr).toLocaleDateString("en-US", {
                            weekday: "short",
                            day: "numeric",
                          })}
                        </div>
                        <div className="mt-1 text-sm font-extrabold text-[#14291A] dark:text-white">
                          {Math.round(weather.daily.temperature_2m_max[idx])}°
                        </div>
                        <div className="text-[11px] text-[#6C826F] dark:text-zinc-500">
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
        <div className="rounded-3xl border border-[#DCE5D5] bg-white p-6 shadow-xs lg:col-span-7 dark:border-white/10 dark:bg-zinc-950">
          <h3 className="flex items-center gap-2 text-lg font-bold text-[#14291A] dark:text-white">
            <Scale className="h-5 w-5 text-[#4A7C59]" />
            Compare Destinations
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
              className="flex-1 rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] px-4 py-2 text-sm text-[#14291A] placeholder-[#6C826F] outline-none transition focus:border-[#4A7C59] focus:bg-white dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-400 dark:focus:border-[#6BA377] dark:focus:bg-zinc-800"
            />
            <button
              type="submit"
              disabled={comparing}
              className="rounded-xl bg-[#264A32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1C3825] disabled:opacity-60"
            >
              {comparing ? "..." : "Compare"}
            </button>
          </form>

          {showCompareSuggestions && compareResults.length > 0 && (
            <div className="mt-2 max-h-48 divide-y divide-[#E4ECDE] overflow-y-auto rounded-xl border border-[#DCE5D5] bg-[#FAFBF7] dark:divide-white/10 dark:border-white/15 dark:bg-zinc-900">
              {compareResults.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => handleSelectCompareCity(city)}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs font-semibold text-[#14291A] transition hover:bg-[#E9F2E1] dark:text-white dark:hover:bg-zinc-800"
                >
                  <span>
                    {city.name}
                    {city.country ? `, ${city.country}` : ""}
                  </span>
                  <span className="font-normal text-[#6C826F] dark:text-zinc-400">
                    {city.latitude.toFixed(1)}°, {city.longitude.toFixed(1)}°
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#E4ECDE] bg-[#FAFBF7] p-4 dark:border-white/10 dark:bg-zinc-900">
              <div className="text-xs font-semibold uppercase text-[#6C826F] dark:text-zinc-400">
                Primary
              </div>
              <div className="mt-1 text-lg font-bold text-[#14291A] dark:text-white">
                {destination ? `${destination.name}` : "Select a city"}
              </div>
              {weather?.current && (
                <div className="mt-2 space-y-1 text-xs text-[#3C5844] dark:text-zinc-300">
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

            <div className="rounded-2xl border border-[#E4ECDE] bg-[#FAFBF7] p-4 dark:border-white/10 dark:bg-zinc-900">
              <div className="text-xs font-semibold uppercase text-[#6C826F] dark:text-zinc-400">
                Comparison
              </div>
              <div className="mt-1 text-lg font-bold text-[#14291A] dark:text-white">
                {compareCity ? compareCity.name : "Click Compare"}
              </div>
              {compareWeather?.current && (
                <div className="mt-2 space-y-1 text-xs text-[#3C5844] dark:text-zinc-300">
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
      <div className="rounded-3xl border border-[#DCE5D5] bg-white p-6 shadow-xs dark:border-white/10 dark:bg-zinc-950">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-[#14291A] dark:text-white">
              <Wallet className="h-5 w-5 text-[#4A7C59]" />
              Trip Budget Tracker
            </h3>
            <p className="mt-0.5 text-xs text-[#6C826F] dark:text-zinc-400">
              Set your expected budget now, and update your actual spend anytime
              — even after saving the trip.
            </p>
          </div>

          <select
            value={budgetCurrency}
            onChange={(e) => setBudgetCurrency(e.target.value)}
            className="rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] px-3 py-1.5 text-xs font-semibold text-[#14291A] outline-none transition focus:border-[#4A7C59] dark:border-white/15 dark:bg-zinc-900 dark:text-white"
          >
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
            <option value="JPY">JPY (¥)</option>
          </select>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="expected-budget"
              className="mb-1.5 block text-xs font-semibold text-[#3C5844] dark:text-zinc-300"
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
              className="w-full rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] px-4 py-2.5 text-sm font-semibold text-[#14291A] placeholder-[#6C826F] outline-none transition focus:border-[#4A7C59] focus:bg-white dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-400 dark:focus:border-[#6BA377] dark:focus:bg-zinc-800"
            />
          </div>

          <div>
            <label
              htmlFor="actual-spent"
              className="mb-1.5 block text-xs font-semibold text-[#3C5844] dark:text-zinc-300"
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
              className="w-full rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] px-4 py-2.5 text-sm font-semibold text-[#14291A] placeholder-[#6C826F] outline-none transition focus:border-[#4A7C59] focus:bg-white dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-400 dark:focus:border-[#6BA377] dark:focus:bg-zinc-800"
            />
          </div>
        </div>

        {/* Live Comparison Result */}
        {hasComparison && (
          <div className="mt-4 space-y-2.5">
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold ${
                budgetDiff > 0
                  ? "border-[#CFE0C5] bg-[#F1F7EC] text-[#264A32] dark:border-[#4A7C59]/40 dark:bg-[#264A32]/25 dark:text-[#A8DF8E]"
                  : budgetDiff < 0
                    ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                    : "border-[#DCE5D5] bg-[#FAFBF7] text-[#3C5844] dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-200"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {budgetDiff > 0 ? (
                  <>
                    <TrendingDown className="h-4 w-4" />
                    You spent <strong>less</strong> than expected by{" "}
                    {Math.abs(budgetDiff).toLocaleString()} {budgetCurrency}
                  </>
                ) : budgetDiff < 0 ? (
                  <>
                    <TrendingUp className="h-4 w-4" />
                    You spent <strong>more</strong> than expected by{" "}
                    {Math.abs(budgetDiff).toLocaleString()} {budgetCurrency}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    You spent the <strong>exact</strong> expected budget
                  </>
                )}
              </span>

              {expectedNum > 0 && (
                <span className="text-xs opacity-80">
                  {Math.round((spentNum / expectedNum) * 100)}% of budget used
                </span>
              )}
            </div>

            {expectedNum > 0 && (
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E4ECDE] dark:bg-zinc-800">
                <div
                  style={{ width: `${spentPercent}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    budgetDiff < 0 ? "bg-red-500" : "bg-[#4A7C59]"
                  }`}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. CUSTOM-LENGTH ITINERARY BUILDER */}
      <div className="rounded-3xl border border-[#DCE5D5] bg-white p-6 shadow-xs dark:border-white/10 dark:bg-zinc-950">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-[#14291A] dark:text-white">
              <CalendarDays className="h-5 w-5 text-[#4A7C59]" />
              {days.length}-Day Planner
              {activeDayDate && (
                <span className="rounded-full bg-[#E9F2E1] px-2.5 py-0.5 text-xs font-semibold text-[#264A32] dark:bg-[#264A32]/50 dark:text-[#A8DF8E]">
                  {activeDayDate}
                </span>
              )}
            </h3>
            {activeDayData.activities.length > 0 && (
              <p className="mt-0.5 text-xs text-[#6C826F] dark:text-zinc-400">
                {activeDayCompletedCount} of {activeDayData.activities.length}{" "}
                tasks marked done
              </p>
            )}
          </div>

          {/* Start Date Picker */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="trip-start-date"
              className="text-xs font-semibold text-[#5D7360] dark:text-zinc-400"
            >
              Start Day:
            </label>
            <input
              id="trip-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] px-3 py-1.5 text-xs font-semibold text-[#14291A] outline-none transition focus:border-[#4A7C59] dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-[#6BA377]"
            />
          </div>
        </div>

        {/* Day Tabs */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {days.map((d) => {
            const labelDate = formatDayDate(startDate, d.day - 1);
            const doneCount = d.activities.filter((a) => a.completed).length;
            return (
              <div key={d.day} className="group flex items-center">
                <button
                  type="button"
                  onClick={() => setSelectedDay(d.day)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    selectedDay === d.day
                      ? "bg-[#264A32] text-white"
                      : "border border-[#DCE5D5] bg-[#FAFBF7] text-[#3C5844] hover:bg-[#E9F2E1] dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  }`}
                >
                  <span>
                    Day {d.day}
                    {labelDate ? ` · ${labelDate}` : ""} ({doneCount}/
                    {d.activities.length})
                  </span>
                  {days.length > 1 && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveDay(d.day);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.stopPropagation();
                          handleRemoveDay(d.day);
                        }
                      }}
                      title={`Remove Day ${d.day}`}
                      className="rounded p-0.5 opacity-70 transition hover:bg-black/20 hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </span>
                  )}
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={handleAddDay}
            className="inline-flex items-center gap-1 rounded-xl border border-dashed border-[#4A7C59] px-3 py-1.5 text-xs font-semibold text-[#264A32] transition hover:bg-[#E9F2E1] dark:border-[#6BA377] dark:text-[#A8DF8E] dark:hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Day
          </button>
        </div>

        {/* Add Activity Form */}
        <form
          onSubmit={handleAddActivity}
          className="mt-4 flex flex-wrap gap-2"
        >
          <select
            value={activityCategory}
            onChange={(e) => setActivityCategory(e.target.value)}
            className="rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] px-3 py-2 text-sm text-[#14291A] outline-none transition focus:border-[#4A7C59] dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-[#6BA377]"
          >
            <option value="sightseeing">Sightseeing</option>
            <option value="food">Food</option>
            <option value="transport">Transport</option>
          </select>

          <input
            type="text"
            value={activityTitle}
            onChange={(e) => setActivityTitle(e.target.value)}
            placeholder={`Add activity for Day ${selectedDay}...`}
            className="min-w-[220px] flex-1 rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] px-4 py-2 text-sm text-[#14291A] placeholder-[#6C826F] outline-none transition focus:border-[#4A7C59] focus:bg-white dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-400 dark:focus:border-[#6BA377] dark:focus:bg-zinc-800"
          />

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#264A32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1C3825]"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>

        {/* Activities List with Mark Done Button */}
        <div className="mt-4 space-y-2">
          {activeDayData.activities.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#DCE5D5] py-6 text-center text-xs text-[#6C826F] dark:border-white/10 dark:text-zinc-400">
              No activities added for Day {selectedDay} yet.
            </p>
          ) : (
            activeDayData.activities.map((item) => {
              const Meta = CATEGORY_META[item.category];
              const Icon = Meta.icon;
              const isDone = Boolean(item.completed);
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between rounded-xl border px-4 py-2.5 transition ${
                    isDone
                      ? "border-[#CFE0C5] bg-[#F1F7EC] dark:border-[#4A7C59]/40 dark:bg-[#264A32]/20"
                      : "border-[#E4ECDE] bg-[#FAFBF7] dark:border-white/10 dark:bg-zinc-900"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleActivity(selectedDay, item.id)}
                      title={isDone ? "Mark as not done" : "Mark task done"}
                      className="rounded-full text-[#4A7C59] transition hover:scale-110 dark:text-[#A8DF8E]"
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Circle className="h-5 w-5 text-[#9BB09D] dark:text-zinc-500" />
                      )}
                    </button>

                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E9F2E1] text-[#264A32] dark:bg-[#264A32]/50 dark:text-[#A8DF8E]">
                      <Icon className="h-4 w-4" />
                    </span>

                    <div>
                      <div
                        className={`text-sm font-semibold ${
                          isDone
                            ? "text-[#5D7360] line-through dark:text-zinc-400"
                            : "text-[#14291A] dark:text-white"
                        }`}
                      >
                        {item.title}
                      </div>
                      <div className="text-[11px] uppercase tracking-wider text-[#6C826F] dark:text-zinc-400">
                        {Meta.label} {isDone ? "· Done" : ""}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveActivity(selectedDay, item.id)}
                    className="rounded-lg p-1.5 text-[#7C9180] transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    title="Remove activity"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
