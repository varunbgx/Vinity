"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import type { VinityItem } from "@/lib/types";

export default function FoundPage() {
  const [items, setItems] = useState<VinityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "resolved">("all");

  useEffect(() => {
    async function fetchItems() {
      try {
        const res = await fetch("/api/items?type=found");
        if (res.ok) {
          const data = await res.json();
          setItems(data);
        }
      } catch (err) {
        console.error("Failed to load archive:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchItems();
  }, []);

  return (
    <main className="px-4 md:px-8 pb-20 md:pb-32 pt-12 md:pt-16 max-w-7xl mx-auto w-full min-h-screen">
      <div className="mb-8 md:mb-16 border-b border-white/10 pb-8 md:pb-16">
        <div className="flex items-center gap-4 mb-4">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          <p className="mono-label text-white/50 tracking-[.3em] md:tracking-[.4em] uppercase text-[9px] md:text-[10px]">Archival Node 4-3 (FOUND)</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <h1 className="text-2xl md:text-4xl font-semibold tracking-tighter leading-none mb-4 uppercase">
              Recovered Assets
            </h1>
            <p className="text-[9px] md:text-[10px] text-white/30 font-mono tracking-widest uppercase">Registry synchronization complete</p>
          </div>
          <div className="flex gap-2">
            {(["all", "open", "resolved"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={`px-4 py-2 text-[9px] font-mono uppercase tracking-widest border transition-all cursor-pointer ${
                  statusFilter === filter
                    ? "border-green-500 bg-green-500/15 text-green-400 font-bold"
                    : "border-white/10 text-white/40 hover:text-white"
                }`}
              >
                {filter === "all" ? "All" : filter === "open" ? "Active" : "Returned"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-96 bg-white/5 animate-pulse border border-white/5 overflow-hidden relative">
               <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent shimmer-animation"></div>
               <div className="absolute bottom-0 left-0 right-0 p-8 space-y-4">
                  <div className="h-4 w-24 bg-white/10"></div>
                  <div className="h-8 w-48 bg-white/10"></div>
                  <div className="h-4 w-32 bg-white/5"></div>
               </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {items.filter((i) => statusFilter === "all" || (i.status || "open") === statusFilter).length === 0 ? (
            <div className="text-center py-40 bg-white/[0.01] border border-white/5 glass-panel">
               <h2 className="text-2xl font-bold uppercase tracking-tight mb-4">No Recovered Assets Logged</h2>
               <p className="mono-label text-[10px] text-white/20 uppercase tracking-[.3em]">The local archive is currently synchronized and clear.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
               <AnimatePresence>
                 {items
                   .filter((i) => statusFilter === "all" || (i.status || "open") === statusFilter)
                   .map((item, idx) => (
                   <motion.div 
                     key={item.id}
                     initial={{ opacity: 0, y: 20 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ duration: 0.6, delay: idx * 0.08, ease: "easeOut" }}
                   >
                     <Link href={`/item/${item.id}`} className="group block glass-panel border border-white/10 hover:border-green-500 transition-all duration-700 hover:shadow-[0_0_80px_rgba(34,197,94,0.15)] overflow-hidden">
                       <div className="aspect-video bg-black relative overflow-hidden flex items-center justify-center">
                          {item.image_urls?.[0] ? (
                            <>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img 
                                src={item.image_urls[0]} 
                                alt={item.title} 
                                className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-1000" 
                              />
                            </>
                          ) : (
                            <span className="mono-label text-[9px] text-white/20 uppercase tracking-[.3em]">No Image</span>
                          )}
                          <div className="absolute top-6 left-6">
                            <span className="px-3 py-1 text-[8px] font-bold uppercase tracking-[.3em] border border-green-500/50 bg-green-500/10 text-green-400">FOUND</span>
                          </div>
                          {item.status === "resolved" ? (
                            <div className="absolute top-6 right-6">
                               <span className="px-3 py-1 bg-emerald-500 text-black text-[8px] font-bold uppercase tracking-[.4em]">RETURNED</span>
                            </div>
                          ) : item.updated_at && (new Date(item.updated_at).getTime() - new Date(item.created_at).getTime() > 60000) && (
                            <div className="absolute top-6 right-6">
                               <span className="px-3 py-1 bg-amber-500 text-black text-[8px] font-bold uppercase tracking-[.5em] animate-pulse">MODIFIED</span>
                            </div>
                          )}
                       </div>
                       <div className="p-6">
                          <p className="mono-label text-[8px] text-white/20 mb-3 uppercase tracking-[.3em]">{item.category}</p>
                          <h3 className="text-xl font-semibold tracking-tight mb-3 group-hover:text-green-400 transition-colors uppercase leading-none">{item.title}</h3>
                          <div className="flex flex-col gap-1 border-t border-white/5 pt-4">
                            <p className="text-[9px] text-white/40 font-mono uppercase tracking-widest truncate">{item.location_text}</p>
                            <p className="text-[8px] text-white/10 font-mono uppercase tracking-[.4em]">{new Date(item.date_occurred).toLocaleDateString()}</p>
                          </div>
                        </div>
                     </Link>
                   </motion.div>
                 ))}
               </AnimatePresence>
            </div>
          )}
        </>
      )}
    </main>
  );
}
