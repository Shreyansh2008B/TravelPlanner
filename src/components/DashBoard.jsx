import React from "react";
import {
  Compass,
  Plus,
  MapPin,
  CalendarDays,
  CloudSun,
  Trash2,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

// Fallback cover images from your /public folder
const COVER_IMAGES = [
  "/mtfuji.jpg",
  "/LauterbrunnenValley.jpg",
  "/Geirangerfjord.jpg",
  "/MoraineLake.jpg",
  "/MilfordSound.jpg",
  "/MachuPicchu.jpg",
  "/PangongTso.jpg",
  "/SalardeUyuni.jpg",
];

export const Dashboard = React.memo(({
  savedTrips = [],
  onCreateTrip,
  onOpenTrip,
  onRemoveTrip,
}) => {
  const totalDays = savedTrips.reduce(
    (sum, t) => sum + (t.days?.length || 0),
    0,
  );
  const totalActivities = savedTrips.reduce(
    (sum, t) =>
      sum +
      (t.days || []).reduce((dSum, d) => dSum + (d.activities?.length || 0), 0),
    0,
  );

  // Empty State — Transparent Hero over global background video
  if (savedTrips.length === 0) {
    return (
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-transparent p-8 text-white backdrop-blur-[2px] md:p-14">
          <div className="relative z-10 max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/25 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-[#A8DF8E] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Your Travel Pinboard
            </div>

            <h2 className="mt-5 text-3xl font-extrabold tracking-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)] md:text-5xl">
              Where are you headed next?
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.7)] md:text-base">
              You don&apos;t have any saved trips yet. Build day-by-day
              itineraries, check live weather, and organize every stop in one
              place.
            </p>

            <button
              type="button"
              onClick={onCreateTrip}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#A8DF8E] px-6 py-3 text-sm font-bold text-[#14291A] shadow-lg transition hover:bg-[#95d178] active:scale-95"
            >
              <Plus className="h-4 w-4" />
              Plan Your First Trip
            </button>
          </div>
        </div>

        {/* Visual Inspiration Strip */}
        <div>
          <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-white/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
            Popular Inspiration
          </h3>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { name: "Mount Fuji", country: "Japan", img: "/mtfuji.jpg" },
              {
                name: "Geirangerfjord",
                country: "Norway",
                img: "/Geirangerfjord.jpg",
              },
              {
                name: "Moraine Lake",
                country: "Canada",
                img: "/MoraineLake.jpg",
              },
              { name: "Pangong Tso", country: "India", img: "/PangongTso.jpg" },
            ].map((place) => (
              <button
                key={place.name}
                type="button"
                onClick={onCreateTrip}
                className="group relative h-40 overflow-hidden rounded-2xl border border-white/15 bg-black/25 text-left shadow-lg backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-[#A8DF8E]/60"
              >
                <img
                  src={place.img}
                  alt={place.name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-3 left-3 text-white">
                  <div className="text-sm font-bold">{place.name}</div>
                  <div className="text-[11px] text-white/80">
                    {place.country}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Populated Dashboard — Transparent Hero & Glass Trip Cards
  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Transparent Hero Banner with Live Stats */}
      <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-transparent p-7 text-white backdrop-blur-[2px] md:p-9">
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#A8DF8E] drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]">
              <Compass className="h-3.5 w-3.5" />
              Pinboard Overview
            </div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] md:text-4xl">
              Your Saved Trips
            </h2>
            <p className="mt-1.5 text-sm text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.7)]">
              Select a trip to continue planning your itinerary or start a new
              adventure.
            </p>
          </div>

          <button
            type="button"
            onClick={onCreateTrip}
            className="inline-flex w-fit items-center gap-2 rounded-full bg-[#A8DF8E] px-6 py-3 text-sm font-bold text-[#14291A] shadow-lg transition hover:bg-[#95d178] active:scale-95"
          >
            <Plus className="h-4 w-4" />
            New Trip
          </button>
        </div>

        {/* Summary Metrics Row */}
        <div className="relative z-10 mt-7 grid grid-cols-3 gap-3 border-t border-white/20 pt-6 sm:max-w-lg">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-white/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]">
              Trips
            </div>
            <div className="mt-1 text-2xl font-extrabold drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
              {savedTrips.length}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-white/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]">
              Total Days
            </div>
            <div className="mt-1 text-2xl font-extrabold drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
              {totalDays}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-white/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]">
              Activities
            </div>
            <div className="mt-1 text-2xl font-extrabold drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
              {totalActivities}
            </div>
          </div>
        </div>
      </div>

      {/* Trip Cards Grid — Translucent Frosted Glass */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {savedTrips.map((trip, index) => {
          const tripActivities = (trip.days || []).reduce(
            (sum, d) => sum + (d.activities?.length || 0),
            0,
          );
          const coverImg =
            trip.coverImage || COVER_IMAGES[index % COVER_IMAGES.length];

          return (
            <div
              key={trip.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-white/15 bg-black/35 text-white shadow-xl backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-[#A8DF8E]/50 hover:bg-black/45"
            >
              {/* Card Image Header */}
              <div className="relative h-44 w-full overflow-hidden">
                <img
                  src={coverImg}
                  alt={trip.destination?.name || "Trip destination"}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                {trip.weather?.current && (
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-3 py-1 text-xs font-bold text-white">
                    <CloudSun className="h-3.5 w-3.5 text-[#A8DF8E]" />
                    {Math.round(trip.weather.current.temperature_2m)}°C
                  </span>
                )}

                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#A8DF8E]">
                    <MapPin className="h-3 w-3" />
                    {trip.destination?.timezone || "Saved Destination"}
                  </div>
                  <h3 className="mt-0.5 truncate text-xl font-extrabold">
                    {trip.destination?.name}
                    {trip.destination?.country
                      ? `, ${trip.destination.country}`
                      : ""}
                  </h3>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-white/70">
                      <CalendarDays className="h-3.5 w-3.5" />
                      Duration
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-white">
                      {trip.days?.length || 0} Days
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-white/70">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Activities
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-white">
                      {tripActivities} Planned
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/15 pt-4">
                  <button
                    type="button"
                    onClick={() => onOpenTrip(trip.id)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#A8DF8E] px-4 py-2 text-xs font-bold text-[#14291A] transition hover:bg-[#95d178]"
                  >
                    Open Planner
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveTrip(trip.id)}
                    title="Remove trip"
                    className="inline-flex items-center gap-1 rounded-full border border-red-400/30 bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-500/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
