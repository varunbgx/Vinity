"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { readStoredUser, writeStoredUser } from "@/lib/clientAuth";
import type { VinityItem, VinityUser } from "@/lib/types";

export default function DashboardPage() {
  const [items, setItems] = useState<VinityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    let redirectTimer: ReturnType<typeof setTimeout> | null = null;

    async function initDashboard() {
      let userData = readStoredUser();
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { user?: VinityUser | null };
          if (data.user) {
            writeStoredUser(data.user);
            userData = data.user;
          }
        }
      } catch {
        // Fallback to local stored user
      }

      if (!active) return;

      if (!userData) {
        router.push("/login?redirect=/dashboard");
        return;
      }

      const adminEmail = "grinexthegamer@gmail.com";
      const authorized = Boolean(userData.isAdmin || userData.value === adminEmail || userData.email === adminEmail);

      if (!authorized) {
        setIsAdmin(false);
        setLoading(false);
        redirectTimer = setTimeout(() => router.push("/"), 3000);
        return;
      }

      setIsAdmin(true);

      try {
        const res = await fetch("/api/items");
        if (res.ok && active) {
          const data = (await res.json()) as VinityItem[];
          setItems(data);
        }
      } catch (error) {
        console.error("Dashboard fetch failed:", error);
      } finally {
        if (active) setLoading(false);
      }
    }

    initDashboard();
    return () => {
      active = false;
      if (redirectTimer) clearTimeout(redirectTimer);
    };
  }, [router]);

  const filteredItems = items.filter(
    (item) =>
      item.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.contact_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: items.length,
    lost: items.filter((i) => i.type === "lost").length,
    found: items.filter((i) => i.type === "found").length,
    resolved: items.filter((i) => i.status === "resolved").length,
  };

  // ── Security Breach View ──
  if (!isAdmin && !loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-black px-6">
        <div className="max-w-md w-full border border-red-500/30 p-12 glass-panel text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-red-500 animate-pulse"></div>
          <div className="mb-8 text-red-500 flex justify-center">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" />
              <path d="M12 8V12" />
              <path d="M12 16H12.01" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold tracking-tighter text-white mb-2 uppercase">Protocol Denied</h2>
          <p className="font-mono text-xs text-white/40 mb-8 uppercase tracking-widest leading-relaxed">
            Unauthorized access detected. Security credentials do not match administrative profile.
            Logging access attempt... Redirecting to safety.
          </p>
          <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
            <div className="bg-red-500 h-full w-full origin-left animate-[shrink_3s_linear_forwards]"></div>
          </div>
          <style jsx>{`
            @keyframes shrink {
              from { transform: scaleX(1); }
              to { transform: scaleX(0); }
            }
          `}</style>
        </div>
      </main>
    );
  }

  // ── Loading Protocol View ──
  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-2 border-white/5 border-t-white rounded-full animate-spin"></div>
      </main>
    );
  }

  // ── Authorized View ──
  return (
    <main className="px-8 pb-32 pt-16 max-w-7xl mx-auto w-full">
      <div className="mb-12">
        <div className="flex justify-between items-start mb-6">
          <div>
            <p className="mono-label mb-2 text-blue-400/60 font-bold tracking-[0.2em]">Authorized: Administrative Access</p>
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tighter leading-none mb-6">Central Operations Dashboard</h1>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 border border-blue-500/20 bg-blue-500/5 rounded-sm">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
            <span className="mono-label text-[10px] text-blue-400 uppercase tracking-widest font-bold">Admin Active</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 mb-12">
          <div className="border border-white/10 p-6 glass-panel relative group overflow-hidden">
            <div className="absolute top-0 right-0 p-2 text-white/5 text-[8px] font-mono uppercase">System_Total</div>
            <p className="mono-label text-[10px] text-white/40 mb-2 uppercase tracking-widest">Total Records</p>
            <p className="text-4xl font-bold font-mono tracking-tighter">{stats.total}</p>
          </div>
          <div className="border border-white/10 p-6 glass-panel border-l-orange-500/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2 text-white/5 text-[8px] font-mono uppercase">Asset_Lost</div>
            <p className="mono-label text-[10px] text-orange-400/60 mb-2 uppercase tracking-widest">Lost Items</p>
            <p className="text-4xl font-bold font-mono tracking-tighter text-orange-400">{stats.lost}</p>
          </div>
          <div className="border border-white/10 p-6 glass-panel border-l-blue-500/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2 text-white/5 text-[8px] font-mono uppercase">Asset_Found</div>
            <p className="mono-label text-[10px] text-blue-400/60 mb-2 uppercase tracking-widest">Found Items</p>
            <p className="text-4xl font-bold font-mono tracking-tighter text-blue-400">{stats.found}</p>
          </div>
          <div className="border border-white/10 p-6 glass-panel border-l-emerald-500/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2 text-white/5 text-[8px] font-mono uppercase">Case_Resolved</div>
            <p className="mono-label text-[10px] text-emerald-400/60 mb-2 uppercase tracking-widest">Recovered</p>
            <p className="text-4xl font-bold font-mono tracking-tighter text-emerald-400">{stats.resolved}</p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative group max-w-md border-b border-white/20 focus-within:border-white transition-colors pb-2">
          <span className="absolute left-0 top-1 text-white/20">🔍</span>
          <input
            type="text"
            placeholder="Search by title, email, or category..."
            className="w-full bg-transparent pl-8 outline-none text-white font-mono text-sm placeholder:text-white/20"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="border border-white/10 rounded-sm overflow-hidden glass-panel relative">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-blue-500/20 to-transparent"></div>
        <table className="w-full text-left font-mono text-xs">
          <thead>
            <tr className="bg-white/5 border-b border-white/10">
              <th className="p-4 uppercase text-white/40 font-normal tracking-widest">ID</th>
              <th className="p-4 uppercase text-white/40 font-normal tracking-widest">Designation</th>
              <th className="p-4 uppercase text-white/40 font-normal tracking-widest">Type</th>
              <th className="p-4 uppercase text-white/40 font-normal tracking-widest">Status</th>
              <th className="p-4 uppercase text-white/40 font-normal tracking-widest">Class</th>
              <th className="p-4 uppercase text-white/40 font-normal tracking-widest">Contact Entry</th>
              <th className="p-4 uppercase text-white/40 font-normal tracking-widest">Filed On</th>
              <th className="p-4 uppercase text-white/40 font-normal tracking-widest">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filteredItems.length > 0 ? (
              filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-white/[0.02] transition-colors group">
                  <td className="p-4 text-white/40 font-bold">{String(item.id).slice(0, 8).toUpperCase()}</td>
                  <td className="p-4 font-semibold text-white group-hover:text-blue-400 transition-colors uppercase">{item.title}</td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 border text-[9px] uppercase font-bold tracking-widest ${item.type === "lost" ? "border-orange-500/30 text-orange-400" : "border-blue-500/30 text-blue-400"}`}>
                      {item.type}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 border text-[9px] uppercase font-bold tracking-widest ${item.status === "resolved" ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400" : "border-white/15 text-white/50"}`}>
                      {item.status === "resolved" ? "Recovered" : "Open"}
                    </span>
                  </td>
                  <td className="p-4 whitespace-nowrap uppercase text-white/60">{item.category}</td>
                  <td className="p-4">
                    <p className="text-white/80">{item.contact_email}</p>
                    <p className="text-[10px] text-white/30 font-bold">+91 {item.contact_phone}</p>
                  </td>
                  <td className="p-4 text-white/40">
                    <p>{new Date(item.created_at).toLocaleDateString([], { year: "2-digit", month: "2-digit", day: "2-digit" })}</p>
                    <p className="text-[10px] font-bold">{new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                  </td>
                  <td className="p-4">
                    <Link href={`/item/${item.id}`} className="px-3 py-1.5 border border-white/20 hover:bg-white hover:text-black transition-all font-bold uppercase text-[9px] tracking-widest">
                      Protocol Detail
                    </Link>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} className="p-20 text-center text-white/20 uppercase tracking-[.5em]">No matching entries in regional archive.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-8 flex justify-between items-center text-[10px] font-mono text-white/40 uppercase tracking-widest">
        <p>Vinity Master Registry | Operations Terminal v3.2</p>
        <p>Encrypted Data Stream: Active</p>
      </div>
    </main>
  );
}
