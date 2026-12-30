import React from "react";
import { MapPin, Clock, X } from "lucide-react";

export const DestinationComparison = ({ destinations, onClose }) => {
  if (!destinations || destinations.length === 0) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-zxl z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-xl border border-border w-full max-w-3xl max-h-[90vh] overflow-y-auto relative p-6">
        <div className="flex justify-between items-center pb-4 border-b border-border mb-4">
          <h2 className="text-xl font-bold">Compare Destinations</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close comparison"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {destinations.map((dest, index) => (
            <div
              key={index}
              className={
                "rounded-xl border border-border bg-card p-5 " +
                (index === 0 ? "border-primary" : "")
              }
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium">
                  {dest.name}, {dest.country}
                </h3>
                <span className="text-xs text-muted-foreground">
                  {dest.currency}
                </span>
              </div>
              <div className="text-2xl font-bold mb-2">
                {Math.round(dest.temperature)}°C
              </div>
              <p className="text-muted-foreground text-sm mb-4">
                {dest.condition}
              </p>
              <div className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                <MapPin className="h-3 w-3" /> {dest.latitude?.toFixed(2)},{" "}
                {dest.longitude?.toFixed(2)}
              </div>
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" /> {dest.timezone}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
