"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import type { VinityItem } from "@/lib/types";

import { Suspense } from "react";

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<VinityItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (initialQuery) {
       handleSearch(initialQuery);
    }
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    }
  }, [initialQuery]);

  const handleSearch = async (val: string) => {
    if (!val.trim()) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    setLoading(true);
    setShowDropdown(true);

    try {
      const res = await fetch(`/api/items?q=${encodeURIComponent(val)}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      }
    } catch (err) {
      console.error("Search failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    searchTimeoutRef.current = setTimeout(() => {
      handleSearch(val);
    }, 300);
  };

  return (
    <main className="px-4 md:px-8 pb-20 md:pb-32 pt-12 md:pt-16 max-w-7xl mx-auto w-full min-h-screen">
      <div className="mb-8 md:mb-16">
        <p className="mono-label mb-2 text-white/50 tracking-[.3em] md:tracking-[.4em] uppercase text-[9px] md:text-[10px]">Intelligence Query V1.2</p>
        <h1 className="text-2xl md:text-6xl font-semibold tracking-tighter leading-none mb-4 uppercase">
          Search the Archive
        </h1>
        <p className="text-[10px] text-white/30 font-mono tracking-widest uppercase mb-12">Universal Scan Protocol Active</p>

        <div className="relative max-w-2xl" ref={dropdownRef}>
          <div className="relative group">
            <input 
              type="text" 
              value={query}
              onChange={handleInputChange}
              onFocus={() => query.trim() && setShowDropdown(true)}
              placeholder="Query Asset Metadata..."
              className="w-full bg-[#111] border border-white/10 p-6 font-bold uppercase tracking-tight focus:border-blue-500 outline-none transition-all duration-500 rounded-sm pr-16 shadow-2xl"
            />
            <div className="absolute right-6 top-1/2 -translate-y-1/2">
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/10 border-t-white rounded-full animate-spin"></div>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white/20">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
              )}
            </div>
          </div>

          <AnimatePresence>
            {showDropdown && (
              <motion.div 
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.98 }}
                className="absolute top-full left-0 right-0 mt-2 bg-[#111] border border-white/10 shadow-[0_30px_90px_rgba(0,0,0,0.8)] z-50 overflow-hidden rounded-sm backdrop-blur-xl"
              >
                {results.length > 0 ? (
                  <div className="max-h-[400px] overflow-y-auto">
                    {results.map((item) => (
                      <Link 
                        key={item.id} 
                        href={`/item/${item.id}`}
                        className="flex items-center gap-6 p-6 hover:bg-white/5 transition-colors border-b border-white/5 group"
                      >
                        <div className="w-16 h-16 bg-black border border-white/10 shrink-0 overflow-hidden flex items-center justify-center">
                          {item.image_urls?.[0] ? (
                            <>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={item.image_urls[0]} alt={item.title} className="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-transform duration-700" />
                            </>
                          ) : (
                            <span className="mono-label text-[7px] text-white/20 uppercase">N/A</span>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-3 mb-1">
                            <span className={`text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 border ${item.type === 'lost' ? 'border-blue-500/50 text-blue-400' : 'border-green-500/50 text-green-400'}`}>
                              {item.type}
                            </span>
                            {item.status === "resolved" && (
                              <span className="text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 bg-emerald-500 text-black">
                                Recovered
                              </span>
                            )}
                            <span className="mono-label text-[8px] text-white/30 uppercase">{item.category}</span>
                          </div>
                          <h3 className="font-bold uppercase tracking-tight group-hover:text-blue-500 transition-colors">{item.title}</h3>
                          <p className="text-[10px] text-white/20 font-mono items-center gap-2 flex">
                            <span className="truncate">{item.location_text}</span>
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : !loading ? (
                  <div className="p-12 text-center">
                    <p className="mono-label text-[10px] text-white/20 uppercase tracking-widest">No Intelligence Records Found</p>
                  </div>
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-40 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <AnimatePresence>
          {results.map((item, idx) => (
            <motion.div 
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Link href={`/item/${item.id}`} className="block border border-white/10 glass-panel hover:border-blue-500/50 transition-all group overflow-hidden">
                <div className="aspect-video bg-black relative overflow-hidden flex items-center justify-center">
                  {item.image_urls?.[0] ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.image_urls[0]} alt={item.title} className="w-full h-full object-cover opacity-50 group-hover:opacity-100 group-hover:scale-105 transition-all duration-1000" />
                    </>
                  ) : (
                    <span className="mono-label text-[9px] text-white/20 uppercase tracking-[.3em]">No Image</span>
                  )}
                </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <p className="mono-label text-[8px] text-white/20 uppercase tracking-[.3em]">{item.category}</p>
                      {item.status === "resolved" && (
                        <span className="text-[7px] font-bold uppercase tracking-widest px-2 py-0.5 bg-emerald-500 text-black">
                          Recovered
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold uppercase tracking-tight mb-2 group-hover:text-blue-400 transition-colors">{item.title}</h3>
                    <div className="flex justify-between items-center border-t border-white/5 pt-4">
                      <p className="text-[9px] text-white/40 font-mono uppercase tracking-widest">{item.location_text}</p>
                      <span className="text-[8px] text-white/20 font-mono">{new Date(item.date_occurred).toLocaleDateString()}</span>
                    </div>
                  </div>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {results.length === 0 && !loading && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="border-t border-white/10 pt-20 mt-20 text-center"
        >
          <div className="mb-12">
            <h2 className="text-2xl font-bold tracking-tighter uppercase mb-2">Refine Search Parameters</h2>
            <p className="mono-label text-[10px] text-white/20 uppercase tracking-widest">Global Scan coverage is currently at 99.8% capacity</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {['Electronics', 'Documents', 'Jewelry', 'Others'].map(cat => (
              <button 
                key={cat} 
                onClick={() => { setQuery(cat); handleSearch(cat); }}
                className="p-6 border border-white/5 hover:border-blue-500 transition-all mono-label text-[9px] uppercase tracking-widest bg-white/[0.02]"
              >
                Categorize: {cat}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </main>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050505]" />}>
      <SearchContent />
    </Suspense>
  );
}
