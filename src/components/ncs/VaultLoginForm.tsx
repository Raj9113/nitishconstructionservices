"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldAlert } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

export default function VaultLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const supabase = getSupabase();
      if (!supabase) {
        setError("Invalid credentials");
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError("Invalid credentials");
        return;
      }

      // Server-side ADMIN_EMAILS allowlist enforcement
      const verifyRes = await fetch("/api/auth/verify-admin", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!verifyRes.ok) {
        await supabase.auth.signOut();
        setError("Invalid credentials");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Invalid credentials");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center bg-[#0B0B0D] px-4 py-8 sm:py-12 text-zinc-100 overflow-x-clip">
      {/* Subtle dark ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute top-1/4 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#EAB308]/[0.05] blur-3xl" />
      </div>

      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-[#141418] p-7 shadow-2xl sm:p-9">
        <div className="flex flex-col items-center text-center">
          <div className="relative">
            <Image
              src="/logo.png"
              alt="Nitish Construction Services"
              width={56}
              height={56}
              className="h-14 w-14 rounded-2xl ring-1 ring-[#EAB308]/40"
              priority
            />
            <span className="absolute -right-1.5 -bottom-1.5 grid h-6 w-6 place-items-center rounded-full border border-[#0B0B0D] bg-[#EAB308] text-black">
              <Lock className="h-3 w-3 stroke-[2.5]" />
            </span>
          </div>

          <p className="mt-4 text-[11px] font-bold tracking-[0.22em] text-[#EAB308] uppercase">
            Restricted Private Vault
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-zinc-100">
            Nitish Construction Services
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Authorized administrator credentials required.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
            >
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-zinc-300">
              Email Address
            </span>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="email"
                name="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full min-h-12 rounded-xl border border-white/12 bg-[#0B0B0D] py-3 pr-4 pl-10 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition focus:border-[#EAB308] focus:ring-2 focus:ring-[#EAB308]/20"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-zinc-300">
              Password
            </span>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full min-h-12 rounded-xl border border-white/12 bg-[#0B0B0D] py-3 pr-11 pl-10 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition focus:border-[#EAB308] focus:ring-2 focus:ring-[#EAB308]/20"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#EAB308] px-5 py-3 text-sm font-bold text-black shadow-lg shadow-[#EAB308]/20 transition hover:bg-[#FACC15] disabled:opacity-60 touch-manipulation"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Authenticating...
              </>
            ) : (
              "Sign In to Vault"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
