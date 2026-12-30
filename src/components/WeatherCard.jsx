import React, { useState } from "react";
import {
  Sun,
  Moon,
  Droplet,
  Wind,
  Cloud,
  Snowflake,
  Search,
  RefreshCw,
} from "lucide-react";

const getWeatherLabel = (code) => {
  if (code === 0) return "Clear Sky";
  if (code <= 3) return "Partly Cloudy";
  if (code <= 48) return "Foggy";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Rain Showers";
  if (code <= 99) return "Thunderstorm";
  return "Clear";
};

const formatTime = (isoString) => {
  if (!isoString) return "--:--";
  const timePart = isoString.split("T")[1];
  if (!timePart) return isoString;
  const [hours, minutes] = timePart.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const formattedHour = hours % 12 || 12;
  return `${formattedHour}:${String(minutes).padStart(2, "0")} ${period}`;
};

const formatDay = (dateStr) => {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", { weekday: "short" });
};

export const WeatherCard = ({
  location = "CURRENT LOCATION",
  temperature = 0,
  condition = "Clear Sky",
  humidity = 0,
  windSpeed = 0,
  sunrise = "--:--",
  sunset = "--:--",
  forecastDays = [],
}) => {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [weather, setWeather] = useState({
    location,
    temperature,
    condition,
    humidity,
    windSpeed,
    sunrise,
    sunset,
    forecastDays,
  });

  const getWeatherIcon = (cond = "", size = "h-7 w-7") => {
    const lower = cond.toLowerCase();
    if (lower.includes("snow")) return <Snowflake className={size} />;
    if (
      lower.includes("rain") ||
      lower.includes("drizzle") ||
      lower.includes("storm")
    )
      return <Droplet className={size} />;
    if (lower.includes("cloud") || lower.includes("fog"))
      return <Cloud className={size} />;
    return <Sun className={size} />;
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setLoading(true);
    setErrorMsg("");

    try {
      // 1. Get coordinates from city name
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          trimmed,
        )}&count=1&language=en&format=json`,
      );
      if (!geoRes.ok) throw new Error("Location lookup failed");
      const geoData = await geoRes.json();
      const place = geoData.results?.[0];

      if (!place) {
        setErrorMsg(`No location found for "${trimmed}"`);
        return;
      }

      // 2. Fetch live weather for those coordinates
      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto`,
      );
      if (!weatherRes.ok) throw new Error("Weather fetch failed");
      const data = await weatherRes.json();

      const days = (data.daily?.time || []).slice(0, 7).map((d, i) => ({
        day: formatDay(d),
        maxTemp: data.daily.temperature_2m_max[i],
        minTemp: data.daily.temperature_2m_min[i],
      }));

      setWeather({
        location: `${place.name}${place.country_code ? `, ${place.country_code}` : ""}`,
        temperature: data.current.temperature_2m,
        condition: getWeatherLabel(data.current.weather_code),
        humidity: data.current.relative_humidity_2m,
        windSpeed: Math.round(data.current.wind_speed_10m),
        sunrise: formatTime(data.daily?.sunrise?.[0]),
        sunset: formatTime(data.daily?.sunset?.[0]),
        forecastDays: days,
      });
    } catch (err) {
      setErrorMsg("Could not fetch weather. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const today = weather.forecastDays?.[0];

  return (
    <div className="w-full max-w-md border-[3px] border-black bg-[#F7F6F0] font-sans text-black shadow-[8px_8px_0px_#000]">
      {/* Striped Yellow Header */}
      <div
        className="relative h-36 border-b-[3px] border-black px-5 pt-4 overflow-hidden"
        style={{
          backgroundColor: "#F5EB42",
          backgroundImage:
            "repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(0,0,0,0.08) 10px, rgba(0,0,0,0.08) 20px)",
        }}
      >
        <div className="flex justify-end">
          <span className="inline-flex items-center gap-1.5 border-2 border-black bg-[#00E676] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-black shadow-[3px_3px_0px_#000]">
            <span className="h-1.5 w-1.5 rounded-full bg-black" />
            Live
          </span>
        </div>

        <div className="pointer-events-none absolute -bottom-3 right-3 select-none text-7xl font-black tracking-tighter text-black/10">
          {Math.round(weather.temperature)}°
        </div>

        <div className="pointer-events-none absolute bottom-3 right-5 flex items-center">
          <div className="relative h-16 w-16 rounded-full border-2 border-black bg-gradient-to-br from-amber-300 to-orange-500 shadow-[3px_3px_0px_#000]">
            <div className="absolute -bottom-1 -right-2 flex h-9 w-12 items-center justify-center rounded-full border-2 border-black bg-white shadow-[2px_2px_0px_#000]">
              {getWeatherIcon(weather.condition, "h-5 w-5 text-black")}
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-5 flex h-20 w-24 items-center justify-center bg-black text-[#F5EB42]">
          <span className="text-4xl font-black tracking-tight">
            {Math.round(weather.temperature)}°
          </span>
        </div>
      </div>

      {/* Location Search Bar */}
      <form
        onSubmit={handleSearch}
        className="flex gap-2 border-b-[3px] border-black bg-white p-3"
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search city (e.g. Bengaluru, Tokyo)..."
          className="flex-1 border-2 border-black bg-[#F7F6F0] px-3 py-1.5 text-xs font-bold text-black placeholder-neutral-500 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="flex items-center gap-1.5 border-2 border-black bg-black px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-[#F5EB42] hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Search className="h-3.5 w-3.5" />
          )}
          Go
        </button>
      </form>

      {errorMsg && (
        <div className="border-b-[3px] border-black bg-[#E51A1A] px-5 py-2 text-xs font-bold text-white">
          {errorMsg}
        </div>
      )}

      {/* Main Title & Condition Body */}
      <div className="border-b-[3px] border-black px-5 py-5 space-y-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
            {weather.condition || "Current Weather"}
          </div>
          <h2 className="mt-0.5 text-3xl font-black uppercase leading-none tracking-tight text-black">
            {weather.location}
          </h2>
        </div>

        <div className="flex items-start gap-3 pt-1">
          <span className="mt-0.5 h-8 w-1.5 shrink-0 bg-[#E51A1A]" />
          <p className="text-xs font-bold leading-snug text-neutral-800">
            Sunrise at {weather.sunrise} • Sunset at {weather.sunset}
            {today
              ? ` • Today's range ${Math.round(today.minTemp)}° / ${Math.round(
                  today.maxTemp,
                )}°C.`
              : "."}
          </p>
        </div>
      </div>

      {/* 3-Column Brutalist Stats Row */}
      <div className="grid grid-cols-3 divide-x-[3px] divide-black border-b-[3px] border-black bg-[#F7F6F0]">
        <div className="flex flex-col items-center justify-center py-4 px-2">
          <div className="flex items-center gap-1 text-xl font-black text-black">
            <Droplet className="h-4 w-4" />
            <span>{weather.humidity}%</span>
          </div>
          <div className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-neutral-500">
            Humidity
          </div>
        </div>

        <div className="flex flex-col items-center justify-center py-4 px-2">
          <div className="flex items-center gap-1 text-xl font-black text-black">
            <Wind className="h-4 w-4" />
            <span>{weather.windSpeed}</span>
          </div>
          <div className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-neutral-500">
            km/h Wind
          </div>
        </div>

        <div className="flex flex-col items-center justify-center py-4 px-2">
          {today ? (
            <div className="flex items-center gap-1.5 text-lg font-black text-black">
              <span>{Math.round(today.minTemp)}°</span>
              <span className="h-4 w-[2px] bg-black" />
              <span>{Math.round(today.maxTemp)}°</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-lg font-black text-black">
              <Sun className="h-4 w-4" />
              <span>{Math.round(weather.temperature)}°C</span>
            </div>
          )}
          <div className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-neutral-500">
            {today ? "Min | Max" : "Temp"}
          </div>
        </div>
      </div>

      {/* 7-Day Forecast Strip */}
      {weather.forecastDays && weather.forecastDays.length > 0 && (
        <div className="grid grid-cols-7 divide-x-2 divide-black border-b-[3px] border-black bg-white">
          {weather.forecastDays.slice(0, 7).map((day, index) => (
            <div
              key={index}
              className={`flex flex-col items-center justify-center gap-0.5 py-2.5 px-1 ${
                index === 0 ? "bg-[#F5EB42]" : "bg-white"
              }`}
            >
              <span className="text-[9px] font-black uppercase tracking-wider text-neutral-700">
                {day.day}
              </span>
              <span className="text-sm font-black text-black">
                {Math.round(day.maxTemp)}°
              </span>
              <span className="text-[10px] font-bold text-neutral-500">
                {Math.round(day.minTemp)}°
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Solid Black Footer Bar */}
      <div className="flex items-center justify-between bg-black px-5 py-3 text-[11px] font-black uppercase tracking-[0.22em] text-[#F5EB42]">
        <span className="flex items-center gap-1.5">
          <Sun className="h-3.5 w-3.5" />
          {weather.sunrise}
        </span>
        <span className="text-white/40">•</span>
        <span className="flex items-center gap-1.5">
          {weather.sunset}
          <Moon className="h-3.5 w-3.5" />
        </span>
      </div>
    </div>
  );
};
