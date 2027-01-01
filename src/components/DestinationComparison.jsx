import React from "react";
import { MapPin, Clock, X, CloudSun } from "lucide-react";

export const DestinationComparison = ({ destinations, onClose }) => {
  if (!destinations || destinations.length === 0) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md">
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#DCE5D5] bg-[#F7F9F4] p-6 shadow-xl dark:border-white/10 dark:bg-zinc-950">
        <div className="mb-5 flex items-center justify-between border-b border-[#DCE5D5] pb-4 dark:border-white/10">
          <h2 className="text-xl font-extrabold tracking-tight text-[#14291A] dark:text-white">
            Compare Destinations
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE5D5] bg-white text-[#5D7360] transition hover:bg-[#E7F0DE] dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300"
            aria-label="Close comparison"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {destinations.map((dest, index) => (
            <div
              key={index}
              className={`rounded-2xl border bg-white p-5 shadow-xs dark:bg-zinc-900 ${
                index === 0
                  ? "border-[#264A32] ring-1 ring-[#264A32]/20 dark:border-[#A8DF8E]"
                  : "border-[#DCE5D5] dark:border-white/10"
              }`}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-bold text-[#14291A] dark:text-white">
                  {dest.name}, {dest.country}
                </h3>
                <span className="rounded-full bg-[#E9F2E1] px-2.5 py-0.5 text-xs font-semibold text-[#264A32] dark:bg-[#264A32]/50 dark:text-[#A8DF8E]">
                  {dest.currency}
                </span>
              </div>

              <div className="mb-1 flex items-center gap-2 text-3xl font-extrabold text-[#14291A] dark:text-white">
                <CloudSun className="h-6 w-6 text-[#4A7C59] dark:text-[#A8DF8E]" />
                {Math.round(dest.temperature)}°C
              </div>
              <p className="mb-4 text-sm text-[#5D7360] dark:text-zinc-400">
                {dest.condition}
              </p>

              <div className="space-y-1.5 border-t border-[#E4ECDE] pt-3 text-xs text-[#5D7360] dark:border-white/10 dark:text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#4A7C59]" />
                  {dest.latitude?.toFixed(2)}, {dest.longitude?.toFixed(2)}
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#4A7C59]" />
                  {dest.timezone}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
