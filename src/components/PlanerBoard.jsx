import React from "react";
import { Compass, User } from "lucide-react";

export const Header = ({
  user,
  isGuest,
  guestName,
  onOpenAuth,
  onSignOut,
  onHomeClick,
}) => {
  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-white/15 bg-black/45 px-6 text-white backdrop-blur-md">
      <button
        type="button"
        onClick={onHomeClick}
        className="flex items-center gap-3 text-left transition-opacity hover:opacity-85"
        title="Back to Home"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#2B5237] via-[#4C7C4F] to-[#A8DF8E] text-white shadow-sm">
          <Compass className="h-5 w-5" />
        </div>
        <div className="leading-none">
          <h1 className="text-base font-extrabold uppercase tracking-tight text-white">
            Pinboard
          </h1>
          <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.2em] text-[#A8DF8E]">
            Travel Dashboard
          </span>
        </div>
      </button>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={user ? onSignOut : onOpenAuth}
          className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-sm transition-colors hover:border-[#A8DF8E]/50 hover:bg-white/20"
        >
          <User className="h-4 w-4 text-[#A8DF8E]" />
          <span>
            {user ? "Sign Out" : isGuest ? guestName || "Guest" : "Sign In"}
          </span>
        </button>
      </div>
    </header>
  );
};
