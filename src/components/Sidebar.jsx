import React, { useState, useRef, useEffect } from "react";
import {
  Home,
  LayoutDashboard,
  CalendarDays,
  Search,
  MapPin,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: Home },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "itinerary", label: "Planner", icon: CalendarDays },
  { id: "search", label: "Live Search", icon: Search },
  { id: "map", label: "Travel Map", icon: MapPin },
];

export const Sidebar = ({ activeView, onViewChange, isOpen, onToggle }) => {
  const [showClouds, setShowClouds] = useState(false);
  const switchTimerRef = useRef(null);
  const endTimerRef = useRef(null);
  const motionTargetRef = useRef(null);

  const clearMotion = () => {
    if (motionTargetRef.current) {
      motionTargetRef.current.classList.remove("animate-screen-motion");
      motionTargetRef.current = null;
    }
    setShowClouds(false);
  };

  useEffect(() => {
    return () => {
      clearTimeout(switchTimerRef.current);
      clearTimeout(endTimerRef.current);
      clearMotion();
    };
  }, []);

  const handleTabClick = (id) => {
    if (id === activeView || showClouds) return;

    const motionTarget = document.querySelector("main") || document.body;
    motionTargetRef.current = motionTarget;
    motionTarget.classList.remove("animate-screen-motion");
    void motionTarget.offsetWidth; // reset animation if clicked again
    motionTarget.classList.add("animate-screen-motion");
    setShowClouds(true);

    // Switch tab right as the two cloud walls meet in the center
    switchTimerRef.current = setTimeout(() => {
      onViewChange(id);
    }, 460);

    // Clean up overlay and screen motion class once clouds part back out
    endTimerRef.current = setTimeout(() => {
      clearMotion();
    }, 980);
  };

  return (
    <>
      {/* Dual Curtain Pure White Cloud Transition (->  <- then <-  ->) */}
      {showClouds && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
        >
          {/* Left Cloud Wall (-> then <-) */}
          <div className="animate-cloud-curtain-left fixed inset-y-0 left-0 w-[62vw]">
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white to-white/80" />
            <div className="absolute -right-24 -top-16 h-80 w-80 rounded-full bg-white blur-xl" />
            <div className="absolute -right-28 top-1/4 h-96 w-96 rounded-full bg-white blur-lg" />
            <div className="absolute -right-20 top-1/2 h-80 w-80 rounded-full bg-white blur-xl" />
            <div className="absolute -right-24 -bottom-16 h-80 w-96 rounded-full bg-white blur-xl" />
          </div>

          {/* Right Cloud Wall (<- then ->) */}
          <div className="animate-cloud-curtain-right fixed inset-y-0 right-0 w-[62vw]">
            <div className="absolute inset-0 bg-gradient-to-l from-white via-white to-white/80" />
            <div className="absolute -left-24 -top-16 h-80 w-80 rounded-full bg-white blur-xl" />
            <div className="absolute -left-28 top-1/4 h-96 w-96 rounded-full bg-white blur-lg" />
            <div className="absolute -left-20 top-1/2 h-80 w-80 rounded-full bg-white blur-xl" />
            <div className="absolute -left-24 -bottom-16 h-80 w-96 rounded-full bg-white blur-xl" />
          </div>
        </div>
      )}

      {/* Expand button when sidebar is collapsed on desktop */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggle}
          title="Open sidebar"
          className="fixed left-4 top-20 z-30 hidden rounded-xl border border-[#DCE5D5] bg-white p-2 text-[#264A32] shadow-xs transition hover:bg-[#E9F2E1] md:flex dark:border-white/10 dark:bg-zinc-900 dark:text-[#A8DF8E] dark:hover:bg-zinc-800"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </button>
      )}

      <aside
        className={`fixed left-0 top-16 z-30 hidden h-[calc(100vh-4rem)] w-56 flex-col justify-between border-r border-[#DCE5D5] bg-[#FAFBF7] p-4 transition-transform duration-300 ease-in-out md:flex dark:border-white/10 dark:bg-zinc-950 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Navigation */}
        <div>
          <div className="mb-3 flex items-center justify-between px-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6C826F] dark:text-zinc-500">
              Workspace
            </span>
            <button
              type="button"
              onClick={onToggle}
              title="Collapse sidebar"
              className="rounded-lg p-1 text-[#5D7360] transition hover:bg-[#E9F2E1] hover:text-[#14291A] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTabClick(id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-[#264A32] text-white shadow-xs dark:bg-[#4A7C59]"
                      : "text-[#3C5844] hover:bg-[#E9F2E1] hover:text-[#14291A] dark:text-zinc-300 dark:hover:bg-zinc-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Settings Section */}
        <div className="border-t border-[#DCE5D5] pt-3 dark:border-white/10">
          <button
            type="button"
            onClick={() => handleTabClick("settings")}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
              activeView === "settings"
                ? "bg-[#264A32] text-white shadow-xs dark:bg-[#4A7C59]"
                : "text-[#3C5844] hover:bg-[#E9F2E1] hover:text-[#14291A] dark:text-zinc-300 dark:hover:bg-zinc-900 dark:hover:text-white"
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>Settings</span>
          </button>

          <div className="mt-2 px-3 text-[11px] font-medium text-[#7C9180] dark:text-zinc-500">
            Pinboard • v1.0
          </div>
        </div>
      </aside>
    </>
  );
};
