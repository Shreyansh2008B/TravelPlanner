import React, { useState } from "react";
import { X, Loader2, LogIn, UserPlus, AlertCircle, KeyRound, User } from "lucide-react";
import { supabase } from "../lib/supabase";

export const AuthModal = ({ isOpen, onClose, onGuestSignIn }) => {
  const [mode, setMode] = useState("signin"); // "signin" | "signup" | "forgot" | "guest"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [notice, setNotice] = useState("");

  // Load guest name from localStorage on mount
  const [guestName, setGuestName] = useState(() => {
    try {
      const saved = localStorage.getItem("guestName");
      return saved ? JSON.parse(saved).name : "Guest";
    } catch {
      return "Guest";
    }
  });

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setNotice("");
    setLoading(true);

    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        localStorage.removeItem("isGuest");
        onClose();
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        setNotice(
          "Account created! Check your email to confirm (or sign in if email confirmation is disabled)."
        );
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}`,
          }
        );
        if (error) throw error;
        setNotice("Password reset email sent! Please check your inbox.");
      } else if (mode === "guest") {
        const name = guestName.trim() || "Guest";
        localStorage.setItem("guestName", JSON.stringify({ name }));
        localStorage.setItem("isGuest", "true");
        if (onGuestSignIn) {
          onGuestSignIn(name);
        }
        onClose();
      }
    } catch (err) {
      setErrorMsg(err.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl border border-[#DCE5D5] bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-zinc-950"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#5D7360] hover:bg-[#E9F2E1] dark:text-zinc-400 dark:hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="text-2xl font-extrabold text-[#14291A] dark:text-white">
          {mode === "signin"
            ? "Sign in to Pinboard"
            : mode === "signup"
            ? "Create your account"
            : mode === "forgot"
            ? "Reset your password"
            : "Sign in as Guest"}
        </h2>
        <p className="mt-1 text-sm text-[#5D7360] dark:text-zinc-400">
          {mode === "forgot"
            ? "Enter your email address and we'll send you a password reset link."
            : mode === "guest"
            ? "Continue as guest - your data will be stored locally on this device."
            : "Sync your saved trips, budgets, and itineraries across devices."}
        </p>

        {errorMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {notice && (
          <div className="mt-4 rounded-xl border border-[#CFE0C5] bg-[#F1F7EC] px-3 py-2 text-xs font-medium text-[#264A32] dark:border-[#4A7C59]/40 dark:bg-[#264A32]/25 dark:text-[#A8DF8E]">
            {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode !== "guest" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#3C5844] dark:text-zinc-300">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#D4DEC9] bg-white px-4 py-2.5 text-sm text-[#14291A] placeholder-gray-400 outline-none transition focus:border-[#4A7C59] focus:bg-white focus:ring-2 focus:ring-[#4A7C59]/20 dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-500 dark:focus:border-[#A8DF8E] dark:focus:bg-zinc-900 dark:focus:ring-[#A8DF8E]/20"
              />
            </div>
          )}

          {mode !== "forgot" && mode !== "guest" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#3C5844] dark:text-zinc-300">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-[#D4DEC9] bg-white px-4 py-2.5 text-sm text-[#14291A] placeholder-gray-400 outline-none transition focus:border-[#4A7C59] focus:bg-white focus:ring-2 focus:ring-[#4A7C59]/20 dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-500 dark:focus:border-[#A8DF8E] dark:focus:bg-zinc-900 dark:focus:ring-[#A8DF8E]/20"
              />
            </div>
          )}

          {mode === "guest" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#3C5844] dark:text-zinc-300">
                Guest Name
              </label>
              <input
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-[#D4DEC9] bg-white px-4 py-2.5 text-sm text-[#14291A] placeholder-gray-400 outline-none transition focus:border-[#4A7C59] focus:bg-white focus:ring-2 focus:ring-[#4A7C59]/20 dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-500 dark:focus:border-[#A8DF8E] dark:focus:bg-zinc-900 dark:focus:ring-[#A8DF8E]/20"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#264A32] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1C3825] disabled:opacity-60 dark:bg-[#4A7C59]"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === "signin" ? (
              <>
                <LogIn className="h-4 w-4" /> Sign In
              </>
            ) : mode === "signup" ? (
              <>
                <UserPlus className="h-4 w-4" /> Sign Up
              </>
            ) : mode === "forgot" ? (
              <>
                <KeyRound className="h-4 w-4" /> Send Reset Link
              </>
            ) : (
              <>
                <User className="h-4 w-4" /> Continue as Guest
              </>
            )}
          </button>
        </form>

        <div className="mt-4 flex flex-col items-center gap-2 text-center text-xs text-[#5D7360] dark:text-zinc-400">
          {mode === "signin" ? (
            <>
              <div>
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setErrorMsg("");
                    setNotice("");
                  }}
                  className="font-bold text-[#264A32] hover:underline dark:text-[#A8DF8E]"
                >
                  Sign Up
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode("forgot");
                  setErrorMsg("");
                  setNotice("");
                }}
                className="font-semibold text-[#5D7360] hover:text-[#264A32] hover:underline dark:text-zinc-400 dark:hover:text-[#A8DF8E]"
              >
                Forgot Password?
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("guest");
                  setErrorMsg("");
                  setNotice("");
                }}
                className="mt-1 font-semibold text-[#5D7360] hover:text-[#264A32] hover:underline dark:text-zinc-400 dark:hover:text-[#A8DF8E]"
              >
                Continue as Guest
              </button>
            </>
          ) : mode === "signup" ? (
            <>
              <div>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setErrorMsg("");
                    setNotice("");
                  }}
                  className="font-bold text-[#264A32] hover:underline dark:text-[#A8DF8E]"
                >
                  Sign In
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode("forgot");
                  setErrorMsg("");
                  setNotice("");
                }}
                className="font-semibold text-[#5D7360] hover:text-[#264A32] hover:underline dark:text-zinc-400 dark:hover:text-[#A8DF8E]"
              >
                Forgot Password?
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("guest");
                  setErrorMsg("");
                  setNotice("");
                }}
                className="mt-1 font-semibold text-[#5D7360] hover:text-[#264A32] hover:underline dark:text-zinc-400 dark:hover:text-[#A8DF8E]"
              >
                Continue as Guest
              </button>
            </>
          ) : mode === "forgot" ? (
            <div className="flex flex-col gap-1">
              <div>
                Remembered your password?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setErrorMsg("");
                    setNotice("");
                  }}
                  className="font-bold text-[#264A32] hover:underline dark:text-[#A8DF8E]"
                >
                  Sign In
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode("guest");
                  setErrorMsg("");
                  setNotice("");
                }}
                className="font-semibold text-[#5D7360] hover:text-[#264A32] hover:underline dark:text-zinc-400 dark:hover:text-[#A8DF8E]"
              >
                Continue as Guest
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <div>
                Want to sync across devices?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setErrorMsg("");
                    setNotice("");
                  }}
                  className="font-bold text-[#264A32] hover:underline dark:text-[#A8DF8E]"
                >
                  Sign In with Email
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
