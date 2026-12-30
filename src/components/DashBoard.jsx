import React from "react";
import {
  Compass,
  Plus,
  MapPin,
  CalendarDays,
  CloudSun,
  Trash2,
  ArrowRight,
} from "lucide-react";

export const Dashboard = ({
  savedTrips = [],
  onCreateTrip,
  onOpenTrip,
  onRemoveTrip,
}) => {
  if (savedTrips.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-8rem)] w-full items-center justify-center rounded-3xl border border-[#DCE5D5] bg-white p-8 text-center shadow-xs transition-colors dark:border-white/10 dark:bg-zinc-950">
        <div className="max-w-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E9F2E1] text-[#264A32] dark:bg-[#264A32]/50 dark:text-[#A8DF8E]">
            <Compass className="h-7 w-7" />
          </div>

          <h2 className="mt-5 text-2xl font-bold tracking-tight text-[#14291A] dark:text-white">
            You don&apos;t have any trips yet
          </h2>

          <p className="mt-2 text-sm text-[#5D7360] dark:text-zinc-400">
            Start planning your next getaway by creating your first trip.
          </p>

          <button
            type="button"
            onClick={onCreateTrip}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#264A32] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1C3825] active:scale-95 dark:bg-[#4A7C59] dark:hover:bg-[#3A6347]"
          >
            <Plus className="h-4 w-4" />
            Create Trip
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#14291A] dark:text-white">
            Your Saved Trips ({savedTrips.length})
          </h2>
          <p className="text-sm text-[#5D7360] dark:text-zinc-400">
            Select any trip to continue planning or create a new one.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateTrip}
          className="inline-flex items-center gap-2 rounded-full bg-[#264A32] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1C3825] active:scale-95 dark:bg-[#4A7C59]"
        >
          <Plus className="h-4 w-4" />
          New Trip
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {savedTrips.map((trip) => {
          const totalActivities = (trip.days || []).reduce(
            (sum, d) => sum + (d.activities?.length || 0),
            0,
          );

          return (
            <div
              key={trip.id}
              className="flex flex-col justify-between rounded-3xl border border-[#DCE5D5] bg-white p-6 shadow-xs transition hover:shadow-md dark:border-white/10 dark:bg-zinc-950"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4A7C59] dark:text-[#A8DF8E]">
                    <MapPin className="h-3.5 w-3.5" />
                    {trip.destination?.timezone || "Saved Destination"}
                  </div>

                  {trip.weather?.current && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3F7EE] px-2.5 py-1 text-xs font-bold text-[#14291A] dark:bg-zinc-900 dark:text-white">
                      <CloudSun className="h-3.5 w-3.5 text-[#4A7C59]" />
                      {Math.round(trip.weather.current.temperature_2m)}°C
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-2xl font-extrabold text-[#14291A] dark:text-white">
                  {trip.destination?.name}
                  {trip.destination?.country
                    ? `, ${trip.destination.country}`
                    : ""}
                </h3>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-[#E4ECDE] bg-[#FAFBF7] p-3 dark:border-white/10 dark:bg-zinc-900">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-[#6C826F] dark:text-zinc-400">
                      <CalendarDays className="h-3 w-3" />
                      Duration
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[#14291A] dark:text-white">
                      {trip.days?.length || 0} Days
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E4ECDE] bg-[#FAFBF7] p-3 dark:border-white/10 dark:bg-zinc-900">
                    <div className="text-[11px] font-semibold text-[#6C826F] dark:text-zinc-400">
                      Activities
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[#14291A] dark:text-white">
                      {totalActivities} Planned
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#E4ECDE] pt-4 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => onOpenTrip(trip.id)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#264A32] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1C3825] dark:bg-[#4A7C59]"
                >
                  Open Planner
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onRemoveTrip(trip.id)}
                  title="Remove trip"
                  className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
