import React, { useState, useEffect } from "react";
import {
  Sun,
  Moon,
  Monitor,
  User,
  Globe,
  Palette,
  Bell,
  Shield,
  Trash2,
  Save,
  CheckCircle2,
  ChevronRight,
  Coins,
  MapPin,
  Type,
  LogOut,
  Camera,
} from "lucide-react";

const CURRENCIES = ["INR", "USD", "EUR", "GBP", "JPY", "AUD", "CAD", "SGD", "AED"];
const LANGUAGES = ["English", "Hindi", "Spanish", "French", "Japanese", "German", "Portuguese"];
const FONT_SIZES = ["Small", "Default", "Large"];
const ACCENT_COLORS = [
  { name: "Forest Green", value: "#264A32", dark: "#4A7C59" },
  { name: "Ocean Blue",   value: "#1D4ED8", dark: "#3B82F6" },
  { name: "Sunset Rose",  value: "#9D174D", dark: "#EC4899" },
  { name: "Amber",        value: "#92400E", dark: "#F59E0B" },
  { name: "Violet",       value: "#4C1D95", dark: "#8B5CF6" },
  { name: "Slate",        value: "#1E3A5F", dark: "#60A5FA" },
];

const STORAGE_KEY = "tp_settings_v1";

const defaultSettings = {
  theme: "dark",
  accentColor: ACCENT_COLORS[0].value,
  fontSize: "Default",
  displayName: "Guest",
  homecity: "",
  currency: "INR",
  language: "English",
  notifications: { tripReminders: true, weatherAlerts: true, appUpdates: false },
};

const load = () => {
  try { return { ...defaultSettings, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") }; }
  catch { return defaultSettings; }
};

const save = (s) => localStorage.setItem(STORAGE_KEY, JSON.stringify(s));

// Section wrapper
const Section = ({ title, icon: Icon, children }) => (
  <div className="rounded-2xl border border-[#DCE5D5] bg-white p-6 dark:border-white/10 dark:bg-zinc-900">
    <h3 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#6C826F] dark:text-zinc-400">
      <Icon className="h-4 w-4" />
      {title}
    </h3>
    <div className="space-y-5">{children}</div>
  </div>
);

// Toggle switch
const Toggle = ({ checked, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
      checked ? "bg-[#264A32] dark:bg-[#4A7C59]" : "bg-zinc-200 dark:bg-zinc-700"
    }`}
  >
    <span
      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
        checked ? "translate-x-6" : "translate-x-1"
      }`}
    />
  </button>
);

// Row for a setting item
const Row = ({ label, description, children }) => (
  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
    <div className="min-w-0">
      <p className="text-sm font-semibold text-[#14291A] dark:text-white">{label}</p>
      {description && <p className="mt-0.5 text-xs text-[#6C826F] dark:text-zinc-400">{description}</p>}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

export const Settings = ({ user, isGuest, guestName, onSignOut, onOpenAuth }) => {
  const [settings, setSettings] = useState(load);
  const [saved, setSaved] = useState(false);
  const [avatarLetter, setAvatarLetter] = useState("");

  useEffect(() => {
    const name = user?.email || guestName || "G";
    setAvatarLetter(name[0].toUpperCase());
  }, [user, guestName]);

  const update = (key, value) => setSettings((prev) => ({ ...prev, [key]: value }));
  const updateNested = (parent, key, value) =>
    setSettings((prev) => ({ ...prev, [parent]: { ...prev[parent], [key]: value } }));

  const applySettings = (s) => {
    // Theme
    if (s.theme === "dark") {
      document.documentElement.classList.add("dark");
    } else if (s.theme === "light") {
      document.documentElement.classList.remove("dark");
    } else {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.classList.toggle("dark", prefersDark);
    }

    // Font size
    const sizeMap = { Small: "14px", Default: "16px", Large: "18px" };
    document.documentElement.style.fontSize = sizeMap[s.fontSize] || "16px";

    // Accent color as CSS variable
    const accent = ACCENT_COLORS.find((c) => c.value === s.accentColor);
    if (accent) {
      document.documentElement.style.setProperty("--accent", accent.dark);
      document.documentElement.style.setProperty("--accent-dark", accent.value);
    }
  };

  const handleSave = () => {
    save(settings);
    applySettings(settings);

    // Persist display name so App.jsx can read it
    localStorage.setItem("guestName", JSON.stringify({ name: settings.displayName }));

    // Notify App.jsx and other components
    window.dispatchEvent(
      new CustomEvent("tp-settings-changed", { detail: settings })
    );

    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  // Apply saved settings on first mount too
  useEffect(() => { applySettings(settings); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleClearData = () => {
    if (window.confirm("This will clear all saved trips and settings. Are you sure?")) {
      localStorage.clear();
      window.location.reload();
    }
  };

  const displayEmail = user?.email || (isGuest ? `${guestName || "Guest"} (Guest)` : "Not signed in");

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#14291A] dark:text-white">
            Settings
          </h2>
          <p className="mt-1 text-sm text-[#5D7360] dark:text-zinc-400">
            Manage your preferences, profile, and app behaviour.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-xl bg-[#264A32] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1C3825] dark:bg-[#4A7C59] dark:hover:bg-[#3A6347]"
        >
          {saved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saved ? "Saved!" : "Save Changes"}
        </button>
      </div>

      {/* Profile */}
      <Section title="Profile" icon={User}>
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#2B5237] via-[#4C7C4F] to-[#A8DF8E] text-2xl font-extrabold text-white shadow">
              {avatarLetter}
            </div>
            <button
              type="button"
              title="Change avatar (coming soon)"
              className="absolute -bottom-1 -right-1 rounded-full bg-[#264A32] p-1 text-white shadow dark:bg-[#4A7C59]"
            >
              <Camera className="h-3 w-3" />
            </button>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#14291A] dark:text-white">{displayEmail}</p>
            <p className="mt-0.5 text-xs text-[#6C826F] dark:text-zinc-400">
              {user ? "Signed in" : isGuest ? "Browsing as guest" : "Not signed in"}
            </p>
          </div>
          <div className="ml-auto shrink-0">
            {user || isGuest ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#264A32] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1C3825] dark:bg-[#4A7C59]"
              >
                Sign In <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <Row label="Display Name" description="Shown in the app header">
          <input
            type="text"
            value={settings.displayName}
            onChange={(e) => update("displayName", e.target.value)}
            className="w-40 rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] px-3 py-2 text-sm text-[#14291A] outline-none transition focus:border-[#4A7C59] dark:border-white/15 dark:bg-zinc-800 dark:text-white"
          />
        </Row>
      </Section>

      {/* Appearance */}
      <Section title="Appearance" icon={Palette}>
        <Row label="Theme" description="Controls light / dark mode across the app">
          <div className="flex flex-wrap gap-1.5">
            {[
              { value: "light",  icon: Sun,     label: "Light" },
              { value: "dark",   icon: Moon,    label: "Dark"  },
              { value: "system", icon: Monitor, label: "Auto"  },
            ].map(({ value, icon: Icon, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => update("theme", value)}
                title={label}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  settings.theme === value
                    ? "border-[#264A32] bg-[#264A32] text-white dark:border-[#4A7C59] dark:bg-[#4A7C59]"
                    : "border-[#DCE5D5] bg-[#FAFBF7] text-[#264A32] hover:bg-[#E9F2E1] dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>
        </Row>

        <Row label="Accent Color" description="Highlight color used across buttons and active states">
          <div className="flex flex-wrap gap-2">
            {ACCENT_COLORS.map((color) => (
              <button
                key={color.value}
                type="button"
                onClick={() => update("accentColor", color.value)}
                title={color.name}
                className={`h-7 w-7 rounded-full transition-transform ${
                  settings.accentColor === color.value ? "scale-125 ring-2 ring-white ring-offset-2 ring-offset-zinc-900" : "hover:scale-110"
                }`}
                style={{ backgroundColor: color.dark }}
              />
            ))}
          </div>
        </Row>

        <Row label="Font Size" description="Adjusts base text size">
          <div className="flex flex-wrap gap-1.5">
            {FONT_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => update("fontSize", size)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  settings.fontSize === size
                    ? "border-[#264A32] bg-[#264A32] text-white dark:border-[#4A7C59] dark:bg-[#4A7C59]"
                    : "border-[#DCE5D5] bg-[#FAFBF7] text-[#264A32] hover:bg-[#E9F2E1] dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </Row>
      </Section>

      {/* Travel Preferences */}
      <Section title="Travel Preferences" icon={Globe}>
        <Row label="Home City" description="Your default departure city for trip planning">
          <div className="flex items-center gap-2 rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] px-3 py-2 dark:border-white/15 dark:bg-zinc-800">
            <MapPin className="h-3.5 w-3.5 text-[#6C826F] dark:text-zinc-400" />
            <input
              type="text"
              value={settings.homecity}
              onChange={(e) => update("homecity", e.target.value)}
              placeholder="e.g. Bengaluru"
              className="w-32 bg-transparent text-sm text-[#14291A] outline-none placeholder-[#6C826F] dark:text-white dark:placeholder-zinc-500"
            />
          </div>
        </Row>

        <Row label="Default Currency" description="Used in budget calculations">
          <div className="flex items-center gap-2 rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] px-3 py-2 dark:border-white/15 dark:bg-zinc-800">
            <Coins className="h-3.5 w-3.5 text-[#6C826F] dark:text-zinc-400" />
            <select
              value={settings.currency}
              onChange={(e) => update("currency", e.target.value)}
              className="bg-transparent text-sm text-[#14291A] outline-none dark:text-white"
            >
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </Row>

        <Row label="Language" description="App display language">
          <div className="flex items-center gap-2 rounded-xl border border-[#D4DEC9] bg-[#F8FAF5] px-3 py-2 dark:border-white/15 dark:bg-zinc-800">
            <Type className="h-3.5 w-3.5 text-[#6C826F] dark:text-zinc-400" />
            <select
              value={settings.language}
              onChange={(e) => update("language", e.target.value)}
              className="bg-transparent text-sm text-[#14291A] outline-none dark:text-white"
            >
              {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </Row>
      </Section>

      {/* Notifications */}
      <Section title="Notifications" icon={Bell}>
        <Row label="Trip Reminders" description="Get reminders before your upcoming trips">
          <Toggle
            checked={settings.notifications.tripReminders}
            onChange={(v) => updateNested("notifications", "tripReminders", v)}
          />
        </Row>
        <Row label="Weather Alerts" description="Be notified of weather changes at your destination">
          <Toggle
            checked={settings.notifications.weatherAlerts}
            onChange={(v) => updateNested("notifications", "weatherAlerts", v)}
          />
        </Row>
        <Row label="App Updates" description="News about new features and improvements">
          <Toggle
            checked={settings.notifications.appUpdates}
            onChange={(v) => updateNested("notifications", "appUpdates", v)}
          />
        </Row>
      </Section>

      {/* Privacy & Data */}
      <Section title="Privacy & Data" icon={Shield}>
        <Row label="Saved Trips" description="All your trip data is stored locally on this device">
          <span className="rounded-full bg-[#E9F2E1] px-3 py-1 text-xs font-semibold text-[#264A32] dark:bg-zinc-800 dark:text-[#A8DF8E]">
            Local only
          </span>
        </Row>
        <Row label="Clear All Data" description="Wipe all trips, settings, and local storage">
          <button
            type="button"
            onClick={handleClearData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear Data
          </button>
        </Row>
      </Section>

      {/* App Info */}
      <div className="px-2 text-center text-xs text-[#7C9180] dark:text-zinc-600">
        Pinboard Travel Planner · v1.0 · Built with React + Vite + Tailwind
      </div>
    </div>
  );
};
