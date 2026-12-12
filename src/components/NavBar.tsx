"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  AUTH_CHANGE_EVENT,
  USER_STORAGE_KEY,
  readStoredUser,
  removeStoredUser,
} from "@/lib/clientAuth";
import type { VinityUser } from "@/lib/types";

export default function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<VinityUser | null>(null);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const menuOpen = openPath === pathname;

  useEffect(() => {
    let active = true;

    const syncFromStorage = () => {
      if (!active) return;
      setUser(readStoredUser());
    };

    const syncFromServer = async () => {
      // Immediately reflect any existing client user on microtask, then verify server session
      queueMicrotask(syncFromStorage);
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as { user?: VinityUser | null };
        if (!active) return;
        if (data.user) {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
          setUser(data.user);
        } else {
          // If localStorage had an older session without an id, upgrade or preserve cleanly
          const local = readStoredUser();
          if (!local) setUser(null);
        }
      } catch {
        // Keep local state if offline
      }
    };

    syncFromServer();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === USER_STORAGE_KEY || e.key === null) {
        syncFromStorage();
      }
    };

    window.addEventListener(AUTH_CHANGE_EVENT, syncFromStorage);
    window.addEventListener("storage", handleStorage);

    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGE_EVENT, syncFromStorage);
      window.removeEventListener("storage", handleStorage);
    };
  }, [pathname]);

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local session regardless
    }
    removeStoredUser();
    setUser(null);
    setOpenPath(null);
    router.refresh();
  };

  const navLinks = [
    { name: "Lost", path: "/lost" },
    { name: "Found", path: "/found" },
    { name: "Search", path: "/search" },
  ];

  const accountLabel = user ? user.email || user.value : "";

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-[100] px-4 md:px-8 py-4 md:py-6 flex justify-between items-center border-b border-white/5 bg-[#050505]/80 backdrop-blur-3xl">
        <div className="flex items-center gap-6 md:gap-12">
          <Link href="/" className="text-lg md:text-xl font-bold tracking-tighter uppercase">
            VINITY
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                href={link.path}
                className={`mono-label text-[10px] uppercase tracking-[.3em] relative py-2 ${pathname === link.path ? "text-white" : "text-white/40 hover:text-white transition-colors"}`}
              >
                <motion.span whileHover={{ y: -2 }} className="inline-block">
                  {link.name}
                </motion.span>
                <AnimatePresence>
                  {pathname === link.path && (
                    <motion.div
                      layoutId="nav-underline"
                      className="absolute bottom-0 left-0 right-0 h-px bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.8)]"
                      initial={{ opacity: 0, scaleX: 0 }}
                      animate={{ opacity: 1, scaleX: 1 }}
                      exit={{ opacity: 0, scaleX: 0 }}
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                </AnimatePresence>
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-6">
          {/* User Badge */}
          <AnimatePresence mode="wait">
            {user ? (
              <motion.div
                key="user-badge"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="hidden md:flex items-center gap-3 border border-white/10 bg-white/[0.03] px-3.5 py-2"
                title={accountLabel}
              >
                <div className="relative shrink-0">
                  <span className="w-2 h-2 rounded-full bg-green-500 block"></span>
                  <span className="absolute inset-0 w-2 h-2 rounded-full bg-green-500 animate-ping opacity-75"></span>
                </div>
                <span className="font-mono text-[10px] tracking-wider text-white/80 max-w-[180px] truncate">
                  {accountLabel}
                </span>
              </motion.div>
            ) : (
              <Link href="/login" className="hidden md:inline-block mono-label text-[10px] uppercase tracking-widest text-white/40 hover:text-white transition-colors">
                Login
              </Link>
            )}
          </AnimatePresence>

          {/* Report Button */}
          <Link
            href="/report"
            className="hidden sm:inline-block px-4 md:px-6 py-2 md:py-2.5 border border-white/20 font-bold uppercase text-[9px] md:text-[10px] tracking-widest hover:bg-white hover:text-black transition-all bg-black/40 backdrop-blur-md"
          >
            Report Item
          </Link>

          {/* Exit - desktop only */}
          {user && (
            <button
              onClick={handleSignOut}
              className="hidden md:inline-block mono-label text-[9px] text-white/30 hover:text-red-400 uppercase tracking-widest cursor-pointer"
            >
              [Exit]
            </button>
          )}

          {/* Mobile Hamburger */}
          <button
            onClick={() => setOpenPath(menuOpen ? null : pathname)}
            className="md:hidden flex flex-col gap-1.5 p-2"
            aria-label="Toggle menu"
          >
            <motion.span animate={{ rotate: menuOpen ? 45 : 0, y: menuOpen ? 6 : 0 }} className="w-5 h-px bg-white block" />
            <motion.span animate={{ opacity: menuOpen ? 0 : 1 }} className="w-5 h-px bg-white block" />
            <motion.span animate={{ rotate: menuOpen ? -45 : 0, y: menuOpen ? -6 : 0 }} className="w-5 h-px bg-white block" />
          </button>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[99] bg-black/95 backdrop-blur-xl pt-24 px-8 flex flex-col gap-2 md:hidden"
          >
            {navLinks.map((link, idx) => (
              <motion.div
                key={link.path}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Link
                  href={link.path}
                  onClick={() => setOpenPath(null)}
                  className={`block py-6 text-3xl font-bold uppercase tracking-tighter border-b border-white/5 ${pathname === link.path ? "text-blue-500" : "text-white/60"}`}
                >
                  {link.name}
                </Link>
              </motion.div>
            ))}

            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
              <Link
                href="/report"
                onClick={() => setOpenPath(null)}
                className="block py-6 text-3xl font-bold uppercase tracking-tighter border-b border-white/5 text-white/60"
              >
                Report Item
              </Link>
            </motion.div>

            {!user && (
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
                <Link
                  href="/login"
                  onClick={() => setOpenPath(null)}
                  className="block py-6 text-3xl font-bold uppercase tracking-tighter text-white/60"
                >
                  Login
                </Link>
              </motion.div>
            )}

            {user && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-auto pb-12">
                <div className="flex items-center gap-3 mb-6">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  <span className="font-mono text-[10px] text-white/60 tracking-wider truncate">{accountLabel}</span>
                </div>
                <button
                  onClick={handleSignOut}
                  className="mono-label text-[10px] text-red-400/60 uppercase tracking-widest"
                >
                  Sign Out
                </button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
