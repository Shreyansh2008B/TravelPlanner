// Geocoding API (Open-Meteo)
export async function searchDestinations(query) {
  if (!query || query.trim().length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    query
  )}&count=10&language=en&format=json`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to search destinations.");
  const data = await res.json();
  return data.results || [];
}

// Weather API (Open-Meteo)
export async function fetchWeatherData(latitude, longitude, timezone = "auto") {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,weathercode,precipitation_probability_max&timezone=${encodeURIComponent(
    timezone
  )}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch weather data.");
  return await res.json();
}

// Frankfurter Currency API
export async function fetchExchangeRate(from = "USD", to = "EUR") {
  if (from === to) return { rate: 1, lastUpdated: new Date().toISOString() };
  const url = `https://api.frankfurter.app/latest?from=${from}&to=${to}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch currency rates.");
  const data = await res.json();
  const rate = data.rates[to];
  return { rate, date: data.date };
}

export async function fetchSupportedCurrencies() {
  const url = "https://api.frankfurter.app/currencies";
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch currency list.");
  return await res.json();
}
