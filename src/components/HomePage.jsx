import React, { useEffect, useRef, useState } from "react";
import {
  Compass,
  CloudSun,
  ArrowLeftRight,
  MapPin,
  Leaf,
  ArrowRight,
  CalendarDays,
  Scale,
  ChevronLeft,
  ChevronRight,
  User,
} from "lucide-react";

const fallingLeaves = [
  { left: "10%", delay: "0s", duration: "10s", color: "#FDE047" },
  { left: "28%", delay: "-3s", duration: "12s", color: "#FDE68A" },
  { left: "52%", delay: "-6s", duration: "9s", color: "#FEF08A" },
  { left: "74%", delay: "-2s", duration: "11s", color: "#FDE047" },
  { left: "88%", delay: "-5s", duration: "13s", color: "#FCD34D" },
];

const galleryImages = [
  {
    src: "/LauterbrunnenValley.jpg",
    name: "Lauterbrunnen Valley",
    country: "Switzerland",
  },
  { src: "/MachuPicchu.jpg", name: "Machu Picchu", country: "Peru" },
  { src: "/MilfordSound.jpg", name: "Milford Sound", country: "New Zealand" },
  { src: "/MoraineLake.jpg", name: "Moraine Lake", country: "Canada" },
  { src: "/mtfuji.jpg", name: "Mount Fuji", country: "Japan" },
  { src: "/PangongTso.jpg", name: "Pangong Tso", country: "India" },
  { src: "/SalardeUyuni.jpg", name: "Salar de Uyuni", country: "Bolivia" },
  { src: "/Geirangerfjord.jpg", name: "Geirangerfjord", country: "Norway" },
];

export const HomePage = ({
  onNavigate,
  user,
  isGuest,
  guestName,
  onOpenAuth,
  onSignOut,
}) => {
  const videoRef = useRef(null);
  const switchTimerRef = useRef(null);
  const endTimerRef = useRef(null);
  const [slide, setSlide] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Clean up transition timers if HomePage unmounts early
  useEffect(() => {
    return () => {
      clearTimeout(switchTimerRef.current);
      clearTimeout(endTimerRef.current);
    };
  }, []);

  const handleNavigate = (page) => {
    if (isTransitioning) return;

    if (page !== "home" && !user && !isGuest) {
      onOpenAuth();
      return;
    }

    if (page === "home") {
      onNavigate("home");
      return;
    }

    // Play the pure white cloud curtain animation before switching views
    setIsTransitioning(true);

    switchTimerRef.current = setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.pause();
      }
      onNavigate(page);
    }, 460);

    endTimerRef.current = setTimeout(() => {
      setIsTransitioning(false);
    }, 980);
  };

  // Play video only while HomePage is active; pause & reset when leaving
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.play().catch(() => {});

    return () => {
      video.pause();
      video.currentTime = 0;
    };
  }, []);

  // Smooth GPU parallax on scroll with zero React re-renders
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.style.transform = `translate3d(0, ${window.scrollY * 0.22}px, 0)`;
          }
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Trigger falling entrance animation when elements scroll into view
  useEffect(() => {
    const elements = document.querySelectorAll(".scroll-fall");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
          }
        });
      },
      { threshold: 0.15 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFBF7] font-sans text-[#14291A]">
      {/* ===== PURE WHITE CLOUD CURTAIN TRANSITION (->  <- then <-  ->) ===== */}
      {isTransitioning && (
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

          {/* Subtle center loading badge */}
          <div className="fixed inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3 text-[#264A32]">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E9F2E1] shadow-sm">
                <Compass
                  className="h-6 w-6 animate-spin"
                  style={{ animationDuration: "1.8s" }}
                />
              </div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em]">
                Loading Dashboard
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ===== NATURE-THEMED LIGHT FROSTED NAVBAR ===== */}
      <nav className="fixed top-0 left-0 right-0 z-50 w-full border-b border-[#DCE5D5]/80 bg-[#F7F9F4]/90 text-[#1F3A28] shadow-xs backdrop-blur-md">
        {/* Decorative top-left botanical leaf accent */}
        <svg
          viewBox="0 0 120 80"
          className="pointer-events-none absolute top-0 left-0 h-16 w-24 text-[#5A7E56]/35"
          fill="currentColor"
        >
          <path d="M0,0 C18,18 32,38 42,68 C22,52 10,32 0,0 Z" />
          <path d="M18,0 C36,12 52,24 68,40 C46,32 28,20 18,0 Z" />
          <path d="M40,0 C56,8 70,14 88,22 C68,20 52,14 40,0 Z" />
        </svg>

        {/* Decorative top-right botanical leaf accent */}
        <svg
          viewBox="0 0 120 80"
          className="pointer-events-none absolute top-0 right-0 h-16 w-24 text-[#5A7E56]/35"
          fill="currentColor"
        >
          <path d="M120,0 C102,18 88,38 78,68 C98,52 110,32 120,0 Z" />
          <path d="M102,0 C84,12 68,24 52,40 C74,32 92,20 102,0 Z" />
          <path d="M80,0 C64,8 50,14 32,22 C52,20 68,14 80,0 Z" />
        </svg>

        <div className="relative z-10 mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Botanical Logo + Brand */}
          <button
            type="button"
            onClick={() => handleNavigate("home")}
            className="flex shrink-0 items-center gap-2.5 text-left transition-opacity hover:opacity-85"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#2B5237] via-[#4C7C4F] to-[#A69C4E] text-white shadow-xs">
              <Compass className="h-5 w-5" />
            </div>
            <div className="leading-none">
              <div className="text-base font-extrabold tracking-tight text-[#1E3B28]">
                PINBOARD
              </div>
              <div className="mt-0.5 text-[8px] font-semibold uppercase tracking-[0.2em] text-[#5B7360]">
                Earth • Travel
              </div>
            </div>
          </button>

          {/* Right: Profile & Primary CTA */}
          <div className="flex shrink-0 items-center gap-3">
            {/* Profile / Sign In / Sign Out Button */}
            <button
              type="button"
              onClick={user ? onSignOut : onOpenAuth}
              className="flex items-center gap-1.5 rounded-full border border-[#D4DEC9] bg-white/90 px-3.5 py-2 text-xs font-bold text-[#264A32] transition-colors hover:bg-[#E7F0DE]"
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

            {/* Forest Green Pill CTA */}
            <button
              type="button"
              onClick={() => handleNavigate("dashboard")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#264A32] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#1C3825] active:scale-95"
            >
              <Leaf className="h-3.5 w-3.5 text-[#A8DF8E]" />
              Start Trip
            </button>
          </div>
        </div>
      </nav>

      {/* ===== FULL-SCREEN VIDEO HERO SECTION ===== */}
      <section className="relative flex min-h-screen items-center overflow-hidden pt-16">
        {/* Background Video with GPU-accelerated parallax */}
        <video
          ref={videoRef}
          src="/video_1.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="pointer-events-none absolute inset-0 h-full w-full object-cover will-change-transform"
        />

        {/* Stronger directional gradient so left text is crisp over bright clouds */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-black/20" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30" />

        {/* Subtle Falling Gold Particles */}
        {fallingLeaves.map((leaf, i) => (
          <span
            key={i}
            className="pointer-events-none absolute top-0 z-[2] h-2 w-2 rounded-full opacity-0 animate-leaf-drift"
            style={{
              left: leaf.left,
              backgroundColor: leaf.color,
              animationDelay: leaf.delay,
              animationDuration: leaf.duration,
            }}
          />
        ))}

        {/* Hero Main Content */}
        <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-6 py-20 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="lg:col-span-7 text-white">
            <h1 className="max-w-xl text-4xl font-extrabold leading-[1.06] tracking-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)] sm:text-5xl lg:text-[54px]">
              Pinboard helps you plan every journey in nature
            </h1>

            <p className="mt-4 max-w-lg text-sm font-medium leading-relaxed text-zinc-100 drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)] sm:text-base">
              Start with live city weather, convert currencies on the fly, and
              keep your entire trip plan organized inside one calm workspace.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleNavigate("itinerary")}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-black text-black shadow-lg transition hover:bg-[#E3F4B4] active:scale-95"
              >
                Start Planning
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleNavigate("search")}
                className="inline-flex items-center gap-2 rounded-lg border border-white/40 bg-black/50 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-black/70"
              >
                Explore Destinations
              </button>
            </div>
          </div>
        </div>

        {/* Organic White Grass Edge Transition */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-8 bg-[#FAFBF7] [clip-path:polygon(0%_100%,4%_45%,9%_100%,15%_35%,22%_100%,30%_50%,37%_100%,46%_30%,54%_100%,63%_45%,70%_100%,79%_35%,86%_100%,94%_55%,100%_100%)]" />
      </section>

      {/* ===== LOWER SECTION (STAGGERED FALLING ANIMATION ON SCROLL) ===== */}
      <section className="mx-auto max-w-5xl px-6 py-20 text-center">
        {/* Feature Strip */}
        <div className="scroll-fall flex flex-wrap items-center justify-center gap-3">
          {[
            "Open-Meteo Weather",
            "Frankfurter FX",
            "7-Day Forecast",
            "Smart Planner",
          ].map((badge) => (
            <span
              key={badge}
              className="rounded-lg border border-[#D8E2D0] bg-white px-4 py-2 text-xs font-bold tracking-wide text-[#436148] shadow-xs"
            >
              {badge}
            </span>
          ))}
        </div>
        <p
          className="scroll-fall mt-3 text-[11px] font-medium text-[#6C826F]"
          style={{ transitionDelay: "100ms" }}
        >
          Powered by live, key-free weather and currency APIs
        </p>

        {/* Section Heading */}
        <h2
          className="scroll-fall mx-auto mt-14 max-w-2xl text-2xl font-bold tracking-tight text-[#14291A] sm:text-3xl"
          style={{ transitionDelay: "150ms" }}
        >
          Pinboard is a travel planning hub{" "}
          <span className="font-normal text-[#637866]">
            designed to keep your entire trip calm and organized
          </span>
        </h2>

        {/* Hub Preview Cards — each falls in sequentially */}
        <div className="mt-10 grid grid-cols-1 gap-4 rounded-2xl border border-[#DCE5D5] bg-white p-6 text-left shadow-sm md:grid-cols-3">
          <div
            onClick={() => handleNavigate("dashboard")}
            className="scroll-fall group cursor-pointer rounded-xl border border-[#E5ECE0] bg-[#F8FAF5] p-5 transition hover:border-[#234B2E] hover:shadow-sm"
            style={{ transitionDelay: "100ms" }}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E3F4B4] text-[#1B3A24]">
              <CloudSun className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-black text-[#14291A]">
              Live Weather Card
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#5D7360]">
              Search any city by name for current temp, humidity, wind, sunrise,
              sunset, and a 7-day forecast.
            </p>
          </div>

          <div
            onClick={() => handleNavigate("dashboard")}
            className="scroll-fall group cursor-pointer rounded-xl border border-[#E5ECE0] bg-[#F8FAF5] p-5 transition hover:border-[#234B2E] hover:shadow-sm"
            style={{ transitionDelay: "220ms" }}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E3F4B4] text-[#1B3A24]">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-black text-[#14291A]">
              Budget Converter
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#5D7360]">
              Convert between INR, EUR, USD, GBP, and JPY using live Frankfurter
              exchange rates.
            </p>
          </div>

          <div
            onClick={() => handleNavigate("itinerary")}
            className="scroll-fall group cursor-pointer rounded-xl border border-[#E5ECE0] bg-[#F8FAF5] p-5 transition hover:border-[#234B2E] hover:shadow-sm"
            style={{ transitionDelay: "340ms" }}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E3F4B4] text-[#1B3A24]">
              <CalendarDays className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-black text-[#14291A]">
              Planner & Compare
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#5D7360]">
              Line up your daily stops and compare destination budgets side by
              side.
            </p>
          </div>
        </div>

        {/* Bottom 3-Column Highlights */}
        <div className="mt-10 grid grid-cols-1 gap-6 text-left sm:grid-cols-3">
          <div className="scroll-fall" style={{ transitionDelay: "120ms" }}>
            <div className="flex items-center gap-1.5 text-xs font-black text-[#14291A]">
              <Leaf className="h-3.5 w-3.5 text-[#3B7A3E]" />
              Calm by design
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#637866]">
              Inspired by open skies and greenery so trip planning feels light
              instead of cluttered.
            </p>
          </div>
          <div className="scroll-fall" style={{ transitionDelay: "240ms" }}>
            <div className="flex items-center gap-1.5 text-xs font-black text-[#14291A]">
              <MapPin className="h-3.5 w-3.5 text-[#3B7A3E]" />
              Global city lookup
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#637866]">
              Instant geocoding resolves coordinates for cities worldwide with
              no API key setup.
            </p>
          </div>
          <div className="scroll-fall" style={{ transitionDelay: "360ms" }}>
            <div className="flex items-center gap-1.5 text-xs font-black text-[#14291A]">
              <Scale className="h-3.5 w-3.5 text-[#3B7A3E]" />
              Built to expand
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#637866]">
              Plug in additional currencies, custom activities, or live map
              routes as your app grows.
            </p>
          </div>
        </div>
      </section>

      {/* ===== FULL-SCREEN IMAGE SLIDER (SMOOTH SLIDE + NAME & COUNTRY) ===== */}
      <section className="relative h-screen w-full overflow-hidden bg-[#FAFBF7]">
        <div
          className="flex h-full w-full transition-transform duration-700 ease-out will-change-transform"
          style={{ transform: `translate3d(-${slide * 100}%, 0, 0)` }}
        >
          {galleryImages.map((item, i) => (
            <div key={item.src} className="relative h-full w-full shrink-0">
              <img
                src={item.src}
                alt={`${item.name}, ${item.country}`}
                loading={i === 0 ? "eager" : "lazy"}
                decoding="async"
                className="h-full w-full object-cover"
              />

              {/* Subtle bottom gradient so text stays easy to read */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />

              {/* Place Name & Country */}
              <div className="absolute bottom-16 left-6 z-10 text-white sm:left-12">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-white/85">
                  <MapPin className="h-3.5 w-3.5" />
                  {item.country}
                </div>
                <h3 className="mt-1 text-3xl font-extrabold tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)] sm:text-5xl">
                  {item.name}
                </h3>
              </div>
            </div>
          ))}
        </div>

        {/* Soft Frosted White Left / Right Arrows */}
        <button
          type="button"
          onClick={() =>
            setSlide((prev) =>
              prev === 0 ? galleryImages.length - 1 : prev - 1,
            )
          }
          aria-label="Previous image"
          className="absolute left-6 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-white/25 text-white shadow-sm backdrop-blur-md transition hover:bg-white hover:text-[#14291A]"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setSlide((prev) => (prev + 1) % galleryImages.length)}
          aria-label="Next image"
          className="absolute right-6 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-white/25 text-white shadow-sm backdrop-blur-md transition hover:bg-white hover:text-[#14291A]"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Minimal Frosted Pill Dots */}
        <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/30 bg-white/20 px-3 py-2 backdrop-blur-md">
          {galleryImages.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setSlide(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === slide
                  ? "w-7 bg-white shadow-sm"
                  : "w-2 bg-white/60 hover:bg-white/90"
              }`}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
