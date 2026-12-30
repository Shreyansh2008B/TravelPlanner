// Weather condition mappings (WMO code to description & icon style)
export function getWeatherDetails(code) {
  const weatherMap = {
    0: { label: "Clear sky", icon: "Sun", color: "text-amber-400" },
    1: { label: "Mainly clear", icon: "SunDim", color: "text-amber-300" },
    2: { label: "Partly cloudy", icon: "CloudSun", color: "text-blue-300" },
    3: { label: "Overcast", icon: "Cloud", color: "text-slate-400" },
    45: { label: "Foggy", icon: "CloudFog", color: "text-slate-300" },
    48: { label: "Depositing rime fog", icon: "CloudFog", color: "text-slate-300" },
    51: { label: "Light drizzle", icon: "CloudDrizzle", color: "text-blue-400" },
    53: { label: "Moderate drizzle", icon: "CloudDrizzle", color: "text-blue-400" },
    55: { label: "Dense drizzle", icon: "CloudDrizzle", color: "text-blue-500" },
    61: { label: "Slight rain", icon: "CloudRain", color: "text-blue-500" },
    63: { label: "Moderate rain", icon: "CloudRain", color: "text-blue-600" },
    65: { label: "Heavy rain", icon: "CloudRain", color: "text-blue-700" },
    71: { label: "Slight snow", icon: "Snowflake", color: "text-indigo-200" },
    73: { label: "Moderate snow", icon: "Snowflake", color: "text-indigo-300" },
    75: { label: "Heavy snow", icon: "Snowflake", color: "text-indigo-400" },
    80: { label: "Rain showers", icon: "CloudRain", color: "text-blue-500" },
    81: { label: "Moderate showers", icon: "CloudRain", color: "text-blue-600" },
    82: { label: "Violent showers", icon: "CloudLightning", color: "text-amber-500" },
    95: { label: "Thunderstorm", icon: "CloudLightning", color: "text-amber-500" },
  };

  return weatherMap[code] || { label: "Unknown weather", icon: "Cloud", color: "text-slate-400" };
}

// Format local time from timezone string
export function getLocalTime(timezone) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(new Date());
  } catch {
    return "N/A";
  }
}

// Format date into human readable string
export function formatDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

// Format currency values
export function formatCurrency(amount, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}
