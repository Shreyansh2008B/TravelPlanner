import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Home, LayoutDashboard, CalendarDays, Search, MapPin, Settings as SettingsIcon } from "lucide-react";
import { Header } from "./components/PlanerBoard";
import { Sidebar } from "./components/Sidebar";
import { HomePage } from "./components/HomePage";
import { Dashboard } from "./components/DashBoard";
import { TripPlannerCard } from "./components/TripPlannerCard";
import { LiveSearch } from "./components/LiveSearch";
import { MapView } from "./components/MapView";
import { Settings } from "./components/Settings";
import { AuthModal } from "./components/AuthModal";
import { supabase } from "./lib/supabase";

const STORAGE_KEY = "pinboard_saved_trips_v1";

// Background videos — cycle in strict order: forest → winter → flower → …
const BG_VIDEOS = ["/forest.mp4", "/winter.mp4", "/flower.mp4"];

const getNextVideo = (current) => {
  const idx = BG_VIDEOS.indexOf(current);
  return BG_VIDEOS[(idx + 1) % BG_VIDEOS.length];
};

const fromDbRow = (row) => ({
  id: row.id,
  destination: row.destination,
  coverImage: row.cover_image || null,
  startDate: row.start_date || "",
  budgetCurrency: row.budget_currency || "INR",
  expectedBudget: row.expected_budget ?? "",
  actualSpent: row.actual_spent ?? "",
  weather: row.weather,
  budgetInfo: row.budget_info,
  days: row.days || [],
  compareCity: row.compare_city,
  compareWeather: row.compare_weather,
  savedAt: row.saved_at,
});

const toDbRow = (trip, userId) => ({
  id: trip.id,
  user_id: userId,
  destination: trip.destination,
  cover_image: trip.coverImage || null,
  start_date: trip.startDate || null,
  budget_currency: trip.budgetCurrency || "INR",
  expected_budget:
    trip.expectedBudget === "" ? null : Number(trip.expectedBudget),
  actual_spent: trip.actualSpent === "" ? null : Number(trip.actualSpent),
  weather: trip.weather,
  budget_info: trip.budgetInfo,
  days: trip.days,
  compare_city: trip.compareCity,
  compare_weather: trip.compareWeather,
  saved_at: trip.savedAt || new Date().toISOString(),
});

export default function App() {
  const [activeView, setActiveView] = useState("home");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Only play background video outside of Home and Planner (itinerary)
  const showBgVideo = activeView !== "home" && activeView !== "itinerary";

  // Random background video state
  const [bgVideo, setBgVideo] = useState(
    () => BG_VIDEOS[Math.floor(Math.random() * BG_VIDEOS.length)],
  );
  const bgVideoRef = useRef(null);

  const [user, setUser] = useState(null);
  const [isGuest, setIsGuest] = useState(
    () => localStorage.getItem("isGuest") === "true",
  );
  const [guestName, setGuestName] = useState(() => {
    try {
      const saved = localStorage.getItem("guestName");
      return saved ? JSON.parse(saved).name : "Guest";
    } catch {
      return "Guest";
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [savedTrips, setSavedTrips] = useState([]);
  const [activeTripId, setActiveTripId] = useState(null);

  // Apply saved settings (theme, font size, accent) on startup, then listen for changes
  useEffect(() => {
    const applyFromStorage = () => {
      try {
        const s = JSON.parse(localStorage.getItem("tp_settings_v1") || "{}");
        // Theme
        const theme = s.theme || "dark";
        if (theme === "dark") document.documentElement.classList.add("dark");
        else if (theme === "light") document.documentElement.classList.remove("dark");
        else document.documentElement.classList.toggle("dark", window.matchMedia("(prefers-color-scheme: dark)").matches);
        // Font size
        const sizeMap = { Small: "14px", Default: "16px", Large: "18px" };
        document.documentElement.style.fontSize = sizeMap[s.fontSize] || "16px";
        // Accent color
        if (s.accentColor) {
          document.documentElement.style.setProperty("--accent-dark", s.accentColor);
        }
      } catch { document.documentElement.classList.add("dark"); }
    };

    applyFromStorage();

    const onSettingsChanged = (e) => {
      const s = e.detail || {};
      // Update display name in App state
      if (s.displayName) setGuestName(s.displayName);
    };

    window.addEventListener("tp-settings-changed", onSettingsChanged);
    return () => window.removeEventListener("tp-settings-changed", onSettingsChanged);
  }, []);

  // (video loop is handled by onEnded on the <video> element below)

  // Pause background video when browser tab is hidden
  useEffect(() => {
    const onVisibility = () => {
      const v = bgVideoRef.current;
      if (!v) return;
      if (document.hidden) {
        v.pause();
      } else {
        v.play().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Listen to Supabase auth state
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        setIsGuest(false);
        localStorage.removeItem("isGuest");
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        setIsGuest(false);
        localStorage.removeItem("isGuest");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Load trips from Supabase when signed in, or localStorage when signed out
  useEffect(() => {
    const loadTrips = async () => {
      if (user) {
        const { data, error } = await supabase
          .from("trips")
          .select("*")
          .order("saved_at", { ascending: false });

        if (!error && data) {
          setSavedTrips(data.map(fromDbRow));
        }
      } else {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) setSavedTrips(parsed);
          } else {
            setSavedTrips([]);
          }
        } catch {
          setSavedTrips([]);
        }
      }
    };

    loadTrips();
  }, [user]);

  const handleSaveTrip = useCallback(async (tripData) => {
    const exists = savedTrips.some((t) => t.id === tripData.id);
    const updated = exists
      ? savedTrips.map((t) => (t.id === tripData.id ? tripData : t))
      : [tripData, ...savedTrips];

    setSavedTrips(updated);
    setActiveTripId(tripData.id);

    if (user) {
      await supabase.from("trips").upsert(toDbRow(tripData, user.id));
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    }
  }, [savedTrips, user]);

  const handleRemoveTrip = useCallback(async (tripId) => {
    const updated = savedTrips.filter((t) => t.id !== tripId);
    setSavedTrips(updated);
    if (activeTripId === tripId) setActiveTripId(null);

    if (user) {
      await supabase.from("trips").delete().eq("id", tripId);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    }
  }, [savedTrips, activeTripId, user]);

  const handleCreateNewTrip = useCallback(() => {
    setActiveTripId(null);
    setActiveView("itinerary");
  }, []);

  const handleOpenTrip = useCallback((tripId) => {
    setActiveTripId(tripId);
    setActiveView("itinerary");
  }, []);

  const handleSignOut = useCallback(async () => {
    await supabase.auth.signOut();
    setIsGuest(false);
    localStorage.removeItem("isGuest");
    setActiveTripId(null);
  }, []);

  const handleGuestSignIn = useCallback((name) => {
    setIsGuest(true);
    setGuestName(name || "Guest");
  }, []);

  const activeTrip = useMemo(
    () => savedTrips.find((t) => t.id === activeTripId) || null,
    [savedTrips, activeTripId]
  );

  if (activeView === "home") {
    return (
      <>
        <HomePage
          onNavigate={setActiveView}
          user={user}
          isGuest={isGuest}
          guestName={guestName}
          onOpenAuth={() => setAuthModalOpen(true)}
          onSignOut={handleSignOut}
        />
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onGuestSignIn={handleGuestSignIn}
        />
      </>
    );
  }

  return (
    <div
      className={`relative min-h-screen overflow-hidden ${
        activeView === "itinerary"
          ? "bg-black text-white"
          : "bg-[#FAFBF7] text-[#14291A]"
      }`}
    >
      {/* Random Full-Screen Background Video (hidden on Planner tab) */}
      {showBgVideo && (
        <>
          <video
            ref={bgVideoRef}
            key={bgVideo}
            src={bgVideo}
            autoPlay
            muted
            playsInline
            preload="metadata"
            onEnded={() => setBgVideo((prev) => getNextVideo(prev))}
            className="pointer-events-none fixed inset-0 z-0 h-full w-full object-cover transform-gpu will-change-transform"
          />
          <div className="pointer-events-none fixed inset-0 z-0 bg-black/20" />
        </>
      )}

      <div className="relative z-10 min-h-screen bg-transparent">
        <Header
          user={user}
          isGuest={isGuest}
          guestName={guestName}
          onOpenAuth={() => setAuthModalOpen(true)}
          onSignOut={handleSignOut}
          onHomeClick={() => setActiveView("home")}
        />

        <div className="flex pt-16">
          <Sidebar
            activeView={activeView}
            onViewChange={setActiveView}
            isOpen={sidebarOpen}
            onToggle={() => setSidebarOpen((prev) => !prev)}
          />

          <main
            className={`w-full flex-1 bg-transparent p-4 pb-24 transition-[margin] duration-300 ease-in-out md:pb-8 md:p-8 ${
              sidebarOpen ? "md:ml-56" : "md:ml-0"
            }`}
          >


            {activeView === "dashboard" && (
              <Dashboard
                savedTrips={savedTrips}
                onCreateTrip={handleCreateNewTrip}
                onOpenTrip={handleOpenTrip}
                onRemoveTrip={handleRemoveTrip}
              />
            )}

            {activeView === "itinerary" && (
              <TripPlannerCard
                key={activeTripId || "new-trip"}
                savedTrip={activeTrip}
                onSaveTrip={handleSaveTrip}
                onRemoveTrip={handleRemoveTrip}
                onNewTrip={handleCreateNewTrip}
              />
            )}

            {activeView === "search" && <LiveSearch />}

            {activeView === "map" && (
              <MapView
                savedTrips={savedTrips}
                onOpenTrip={handleOpenTrip}
                onCreateTrip={handleCreateNewTrip}
              />
            )}

            {activeView === "settings" && (
              <Settings
                user={user}
                isGuest={isGuest}
                guestName={guestName}
                onSignOut={handleSignOut}
                onOpenAuth={() => setAuthModalOpen(true)}
              />
            )}
          </main>
        </div>

        {/* Fixed Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-0 inset-x-0 z-40 flex md:hidden border-t border-white/15 bg-black/70 backdrop-blur-md">
          {[
            { id: "home",      label: "Home",      icon: Home },
            { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
            { id: "itinerary", label: "Planner",   icon: CalendarDays },
            { id: "search",    label: "Search",    icon: Search },
            { id: "map",       label: "Map",       icon: MapPin },
            { id: "settings",  label: "Settings",  icon: SettingsIcon },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-3 text-[10px] font-semibold transition-colors ${
                activeView === id
                  ? "text-[#A8DF8E]"
                  : "text-white/50 hover:text-white/80"
              }`}
            >
              <Icon className={`h-5 w-5 ${activeView === id ? "text-[#A8DF8E]" : ""}`} />
              {label}
            </button>
          ))}
        </nav>

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onGuestSignIn={handleGuestSignIn}
        />
      </div>
    </div>
  );
}
