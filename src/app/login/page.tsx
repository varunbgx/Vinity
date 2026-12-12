"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { readStoredUser, writeStoredUser } from "@/lib/clientAuth";
import type { VinityUser } from "@/lib/types";

function LoginContent() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorStatus, setErrorStatus] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawRedirect = searchParams.get("redirect") || "/";
  const redirectTarget = rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : "/";

  useEffect(() => {
    let active = true;
    const localUser = readStoredUser();
    if (localUser?.id) {
      router.replace(redirectTarget);
      return;
    }

    fetch("/api/auth/session")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: VinityUser | null } | null) => {
        if (!active || !data?.user) return;
        writeStoredUser(data.user);
        router.replace(redirectTarget);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [redirectTarget, router]);

  const triggerError = (msg: string) => {
    setErrorMessage(msg);
    setErrorStatus(true);
    setTimeout(() => setErrorStatus(false), 500);
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorStatus(false);
    setErrorMessage("");

    try {
      const normalizedEmail = email.trim().toLowerCase();
      setEmail(normalizedEmail);

      const res = await fetch("/api/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value: normalizedEmail }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStep(2);
      } else {
        triggerError(data.error || "Failed to send verification code.");
      }
    } catch {
      triggerError("Network error while requesting verification code.");
    }
    setLoading(false);
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorStatus(false);
    setErrorMessage("");

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const res = await fetch("/api/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value: normalizedEmail, otp: otp.trim() }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        user?: VinityUser;
        error?: string;
      };

      if (res.ok && data.user) {
        writeStoredUser(data.user);
        router.push(redirectTarget);
        router.refresh();
      } else {
        triggerError(data.error || "Invalid or expired OTP.");
      }
    } catch {
      triggerError("Network error while verifying OTP.");
    }
    setLoading(false);
  };

  return (
    <main className="min-h-screen bg-black flex items-center justify-center px-8 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.05)_0%,transparent_70%)]"></div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={errorStatus ? { x: [-10, 10, -10, 10, 0] } : { opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "circOut" }}
        className="w-full max-w-md relative z-10 glass-panel border border-white/10 p-12 shadow-[0_0_100px_rgba(0,0,0,0.5)]"
      >
        <div className="mb-12 text-center">
          <Link href="/" className="inline-block mb-8">
            <div className="w-12 h-12 border-2 border-blue-500 rounded-sm flex items-center justify-center font-bold text-blue-500 mx-auto">V</div>
          </Link>
          <h1 className="text-3xl font-bold uppercase tracking-tighter mb-2">Access Portal</h1>
          <p className="mono-label text-[9px] text-white/30 uppercase tracking-[.4em]">Biometric / Email Authorization Required</p>
        </div>

        {errorMessage && (
          <div className="mb-6 border border-red-500/40 bg-red-500/10 px-4 py-3 text-center">
            <p className="font-mono text-[11px] text-red-400">{errorMessage}</p>
          </div>
        )}

        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.form
              key="step1"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              onSubmit={handleSendOTP}
              className="space-y-8"
            >
              <div>
                <label className="mono-label text-[9px] text-white/40 block mb-2 uppercase tracking-widest">Operator Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value.toLowerCase())}
                  placeholder="Enter your mail ID"
                  className="w-full bg-white/[0.03] border border-white/10 p-4 font-mono text-sm tracking-widest focus:border-blue-500 outline-none transition-all text-center"
                />
              </div>

              <motion.button
                whileHover={{ scale: 1.02, boxShadow: "0 0 20px rgba(59,130,246,0.3)" }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-blue-500 text-white font-bold uppercase text-[10px] tracking-[.4em] transition-all disabled:opacity-50"
              >
                {loading ? "Inquiry active..." : "Initialize link"}
              </motion.button>
            </motion.form>
          ) : (
            <motion.form
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              onSubmit={handleVerifyOTP}
              className="space-y-8"
            >
              <div>
                <label className="mono-label text-[9px] text-white/40 block mb-2 uppercase tracking-widest">Authorization Token (OTP)</label>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="000000"
                  className="w-full bg-white/[0.03] border border-white/10 p-4 font-mono text-2xl font-bold tracking-[.8em] focus:border-blue-500 outline-none transition-all text-center uppercase pr-[-0.8em]"
                />
                <p className="mt-4 text-[9px] text-center text-white/20 mono-label uppercase tracking-widest">
                  Sent to {email}
                </p>
              </div>

              <motion.button
                whileHover={{ scale: 1.02, boxShadow: "0 0 20px rgba(59,130,246,0.3)" }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-white text-black font-bold uppercase text-[10px] tracking-[.4em] transition-all disabled:opacity-50"
              >
                {loading ? "Authenticating..." : "Authorize Terminal"}
              </motion.button>

              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setErrorMessage("");
                }}
                className="w-full text-center mono-label text-[8px] text-white/30 uppercase tracking-widest hover:text-white transition-colors"
              >
                ← Return to Intercept
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        <div className="mt-16 pt-8 border-t border-white/5 text-center">
          <p className="mono-label text-[8px] text-white/10 tracking-[.5em] uppercase">Vinity Sec-Protocol ACTIVE // User: Guest</p>
        </div>
      </motion.div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black" />}>
      <LoginContent />
    </Suspense>
  );
}
