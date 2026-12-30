export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const q = String(req.query?.q || "").trim();
  const limit = Math.min(Math.max(Number(req.query?.limit) || 8, 1), 15);
  const lang = String(req.query?.lang || "en");

  if (!q) {
    return res.status(200).json({ type: "FeatureCollection", features: [] });
  }

  // Try Photon first (server-side avoids browser CORS blocks)
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=${limit}&lang=${encodeURIComponent(lang)}`;
    const photonRes = await fetch(photonUrl, {
      headers: {
        "User-Agent": "PinboardTravelPlanner/1.0 (https://travelplanner-indol.vercel.app)",
        Accept: "application/json",
      },
    });

    if (photonRes.ok) {
      const data = await photonRes.json();
      res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
      return res.status(200).json(data);
    }
  } catch {
    // Fall through to Open-Meteo Geocoding fallback
  }

  // Fallback to Open-Meteo Geocoding API (formatted as Photon-compatible GeoJSON)
  try {
    const fallbackUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=${limit}&language=${encodeURIComponent(lang)}&format=json`;
    const fallbackRes = await fetch(fallbackUrl);

    if (!fallbackRes.ok) {
      return res.status(502).json({ error: "Geocoding upstream unavailable", features: [] });
    }

    const fallbackData = await fallbackRes.json();
    const features = (fallbackData.results || []).map((r) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [r.longitude, r.latitude],
      },
      properties: {
        osm_type: "om",
        osm_id: r.id,
        name: r.name,
        city: r.name,
        state: r.admin1 || "",
        country: r.country || "",
        timezone: r.timezone || "",
      },
    }));

    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    return res.status(200).json({ type: "FeatureCollection", features });
  } catch {
    return res.status(502).json({ error: "Failed to fetch locations", features: [] });
  }
}
