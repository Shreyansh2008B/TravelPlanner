import React, { useState, useEffect } from "react";
import { Header } from "./components/PlanerBoard";
import { Sidebar } from "./components/Sidebar";
import { HomePage } from "./components/HomePage";
import { Dashboard } from "./components/DashBoard";
import { TripPlannerCard } from "./components/TripPlannerCard";
import { LiveSearch } from "./components/LiveSearch";
import { AuthModal } from "./components/AuthModal";
import { supabase } from "./lib/supabase";

const STORAGE_KEY = "pinboard_saved_trips_v1";

const fromDbRow = (row) => ({
  id: row.id,
  destination: row.destination,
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
  const [theme, setTheme] = useState("light");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [user, setUser] = useState(null);
  const [isGuest, setIsGuest] = useState(
    () => localStorage.getItem("isGuest") === "true"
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

  const handleSaveTrip = async (tripData) => {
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
  };

  const handleRemoveTrip = async (tripId) => {
    const updated = savedTrips.filter((t) => t.id !== tripId);
    setSavedTrips(updated);
    if (activeTripId === tripId) setActiveTripId(null);

    if (user) {
      await supabase.from("trips").delete().eq("id", tripId);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    }
  };

  const handleCreateNewTrip = () => {
    setActiveTripId(null);
    setActiveView("itinerary");
  };

  const handleOpenTrip = (tripId) => {
    setActiveTripId(tripId);
    setActiveView("itinerary");
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setIsGuest(false);
    localStorage.removeItem("isGuest");
    setActiveTripId(null);
  };

  const handleGuestSignIn = (name) => {
    setIsGuest(true);
    setGuestName(name || "Guest");
  };

  const activeTrip = savedTrips.find((t) => t.id === activeTripId) || null;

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
    <div className={theme === "dark" ? "dark" : ""}>
      <div className="min-h-screen bg-[#FAFBF7] text-[#14291A] transition-colors dark:bg-zinc-950 dark:text-white">
        <Header
          theme={theme}
          user={user}
          isGuest={isGuest}
          guestName={guestName}
          onOpenAuth={() => setAuthModalOpen(true)}
          onSignOut={handleSignOut}
          onHomeClick={() => setActiveView("home")}
          onThemeToggle={() =>
            setTheme((t) => (t === "light" ? "dark" : "light"))
          }
        />

        <div className="flex pt-16">
          <Sidebar
            activeView={activeView}
            onViewChange={setActiveView}
            isOpen={sidebarOpen}
            onToggle={() => setSidebarOpen((prev) => !prev)}
          />

          <main
            className={`w-full flex-1 p-5 transition-[margin] duration-300 ease-in-out md:p-8 ${
              sidebarOpen ? "md:ml-56" : "md:ml-0"
            }`}
          >
            {/* Mobile View Tabs */}
            <div className="mb-5 flex gap-2 overflow-x-auto md:hidden">
              {[
                { id: "home", label: "Home" },
                { id: "dashboard", label: "Dashboard" },
                { id: "weather", label: "Weather" },
                { id: "itinerary", label: "Planner" },
                { id: "search", label: "Live Search" },
                { id: "settings", label: "Settings" },
              ].map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveView(id)}
                  className={`flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    activeView === id
                      ? "bg-[#264A32] text-white shadow-xs dark:bg-[#4A7C59]"
                      : "border border-[#DCE5D5] bg-white text-[#3C5844] dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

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
          </main>
        </div>

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onGuestSignIn={handleGuestSignIn}
        />
      </div>
    </div>
  );
}
