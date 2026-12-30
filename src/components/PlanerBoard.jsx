import React from "react";
import { Compass, Sun, Moon, User } from "lucide-react";

export const Header = ({
  theme,
  user,
  isGuest,
  guestName,
  onOpenAuth,
  onSignOut,
  onThemeToggle,
  onHomeClick,
}) => {
  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-[#DCE5D5] bg-[#F7F9F4]/90 px-6 text-[#1E3B28] backdrop-blur-md transition-colors dark:border-white/10 dark:bg-zinc-950/90 dark:text-white">
      <button
        type="button"
        onClick={onHomeClick}
        className="flex items-center gap-3 text-left transition-opacity hover:opacity-85"
        title="Back to Home"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#2B5237] via-[#4C7C4F] to-[#A69C4E] text-white shadow-xs">
          <Compass className="h-5 w-5" />
        </div>
        <div className="leading-none">
          <h1 className="text-base font-extrabold uppercase tracking-tight text-[#1E3B28] dark:text-white">
            Pinboard
          </h1>
          <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.2em] text-[#5B7360] dark:text-zinc-400">
            Travel Dashboard
          </span>
        </div>
      </button>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={user ? onSignOut : onOpenAuth}
          className="flex items-center gap-1.5 rounded-full border border-[#DCE5D5] bg-white px-3.5 py-2 text-xs font-bold text-[#264A32] transition-colors hover:bg-[#E7F0DE] dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          title={
            user
              ? `Signed in as ${user.email}`
              : isGuest
                ? `Guest (${guestName || "Guest"}) — Click to sign in`
                : "Sign In"
          }
        >
          <User className="h-4 w-4" />
          <span>
            {user ? "Sign Out" : isGuest ? guestName || "Guest" : "Sign In"}
          </span>
        </button>

        <button
          type="button"
          onClick={onThemeToggle}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCE5D5] bg-white text-[#2C4735] transition-colors hover:bg-[#E7F0DE] dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          title="Toggle theme"
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>
      </div>
    </header>
  );
};
