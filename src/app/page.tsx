"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, useSpring, useMotionValue } from "framer-motion";
import type { VinityItem } from "@/lib/types";

export default function Home() {
  const [items, setItems] = useState<VinityItem[]>([]);
  const [loading, setLoading] = useState(true);

  const { scrollYProgress } = useScroll();
  const scale = useTransform(scrollYProgress, [0, 0.2], [1, 0.95]);
  const opacity = useTransform(scrollYProgress, [0, 0.15], [1, 0.6]);
  const smoothScale = useSpring(scale, { stiffness: 100, damping: 30 });

  // Mouse tracking for parallax watermark
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothMouseX = useSpring(mouseX, { stiffness: 50, damping: 20 });
  const smoothMouseY = useSpring(mouseY, { stiffness: 50, damping: 20 });

  useEffect(() => {
    async function fetchItems() {
      try {
        const res = await fetch("/api/items?limit=6");
        if (res.ok) {
          const data = await res.json();
          setItems(data);
        }
      } catch (error) {
        console.error("Failed to fetch recent entries:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchItems();
  }, []);

  return (
    <main className="bg-[#050505] w-full overflow-x-hidden">
      {/* Hero Section — Cinema Grade Landing */}
      <motion.section 
        id="hero" 
        className="relative min-h-[600px] h-screen w-full flex flex-col items-center justify-center overflow-hidden px-4 md:px-8 py-20"
        onMouseMove={(e) => {
          const x = (e.clientX / window.innerWidth - 0.5);
          const y = (e.clientY / window.innerHeight - 0.5);
          mouseX.set(x * 40);
          mouseY.set(y * 30);
        }}
      >
        {/* VINITY — Advanced Cinematic Watermark — Responds to screen height */}
        <motion.span 
           initial={{ opacity: 0, filter: "blur(30px)" }}
           animate={{ opacity: 1, filter: "blur(0px)" }}
           transition={{ duration: 2, ease: "circOut" }}
           className="absolute top-1/2 left-1/2 text-[120px] sm:text-[200px] md:text-[350px] lg:text-[min(650px,70vh)] text-white/[0.15] select-none z-0 whitespace-nowrap cursor-default hero-glitch" 
           data-text="Vinity"
           style={{ 
             fontFamily: "var(--font-mld)", 
             lineHeight: '1',
             x: "-50%",
             y: "-50%",
             translateX: smoothMouseX, 
             translateY: smoothMouseY,
           }}
         >
           <span>Vinity</span>
        </motion.span>

        {/* Foreground Content */}
        <div className="relative z-10 flex flex-col items-center text-center max-w-4xl pt-20">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-4xl sm:text-5xl md:text-8xl font-semibold tracking-tighter leading-[0.85] mb-12 md:mb-16 uppercase"
          >
            Find What&#39;s Lost.<br />
            Report What&#39;s Found.
          </motion.h1>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="flex flex-col sm:flex-row gap-4 md:gap-6 mb-12 md:mb-24 w-full sm:w-auto"
          >
            <Link href="/lost" className="px-8 md:px-12 py-4 md:py-6 bg-white text-black font-bold text-[10px] md:text-xs tracking-[.4em] uppercase rounded-sm hover:shadow-[0_10px_60px_rgba(255,255,255,0.2)] transition-all inline-block shadow-2xl w-full sm:w-auto text-center">
              I Lost Something
            </Link>
            <Link href="/found" className="px-8 md:px-12 py-4 md:py-6 border border-white/20 text-white font-bold text-[10px] md:text-xs tracking-[.4em] uppercase rounded-sm hover:bg-white/5 transition-all inline-block w-full sm:w-auto text-center">
              I Found Something
            </Link>
          </motion.div>

          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="mono-label uppercase tracking-[0.4em] md:tracking-[0.6em] text-white/20 text-[8px] md:text-[10px] flex items-center gap-4"
          >
             <span className="w-8 md:w-16 h-px bg-white/10"></span>
             Unified Tracking Engine
             <span className="w-8 md:w-16 h-px bg-white/10"></span>
          </motion.p>
        </div>

        {/* Scroll Down Indicator — Only visible when there is vertical room */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="absolute bottom-8 md:bottom-12 left-1/2 -translate-x-1/2 flex-col items-center gap-2 z-10 hidden tall:flex"
        >
          <p className="mono-label text-[7px] md:text-[8px] text-white/20 uppercase tracking-[.5em]">Scroll</p>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-white/20">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </motion.div>
        </motion.div>
      </motion.section>

      {/* Recent Activity Section */}
      <motion.section 
        style={{ scale: smoothScale, opacity }}
        className="px-4 md:px-8 pb-24 md:pb-48 max-w-7xl mx-auto"
      >
        <div className="flex flex-col sm:flex-row justify-between sm:items-end mb-10 md:mb-20 border-b border-white/5 pb-8 md:pb-10 gap-4">
           <div>
             <p className="mono-label text-blue-500 mb-3 uppercase tracking-widest text-[9px] font-bold">Live Registry Feed</p>
             <h2 className="text-2xl md:text-3xl font-semibold tracking-tighter uppercase">Recent Evidence</h2>
           </div>
           <Link href="/lost" className="text-[10px] font-mono text-white/20 hover:text-white transition-colors uppercase tracking-[0.4em]">
             Access Full Registry →
           </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="aspect-video bg-white/5 animate-pulse border border-white/5 overflow-hidden relative">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent shimmer-animation"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {items.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Link href={`/item/${item.id}`} className="group block glass-panel border border-white/10 hover:border-blue-500/50 transition-all duration-500 hover:shadow-[0_0_40px_rgba(59,130,246,0.1)] overflow-hidden">
                  <div className="aspect-video bg-black relative overflow-hidden flex items-center justify-center">
                    {item.image_urls?.[0] ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img 
                        src={item.image_urls[0]} 
                        alt={item.title} 
                        className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700" 
                      />
                    ) : (
                      <span className="mono-label text-[9px] text-white/20 uppercase tracking-[.3em]">No Image</span>
                    )}
                    <div className="absolute top-4 left-4 flex items-center gap-2">
                      <span className={`px-2 py-1 text-[7px] font-bold uppercase tracking-widest border ${item.type === 'lost' ? 'border-blue-500/50 bg-blue-500/10 text-blue-400' : 'border-green-500/50 bg-green-500/10 text-green-400'}`}>
                        {item.type}
                      </span>
                      {item.status === "resolved" && (
                        <span className="px-2 py-1 text-[7px] font-bold uppercase tracking-widest border border-emerald-500/60 bg-emerald-500 text-black">
                          Recovered
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-8">
                    <p className="mono-label text-[8px] text-white/20 mb-3 uppercase tracking-[.4em]">{item.category}</p>
                    <h3 className="text-xl font-semibold tracking-tight mb-4 group-hover:text-blue-400 transition-colors uppercase leading-none">{item.title}</h3>
                    <div className="flex flex-col gap-1 border-t border-white/5 pt-5">
                      <p className="text-[10px] text-white/40 font-mono uppercase tracking-widest truncate">{item.location_text}</p>
                      <p className="text-[9px] text-white/10 font-mono uppercase tracking-[.5em]">{new Date(item.date_occurred).toLocaleDateString()}</p>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </motion.section>
      
      <footer className="py-24 flex flex-col items-center gap-10 border-t border-white/5">
        <motion.button 
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          whileHover={{ y: -5 }}
          className="w-14 h-14 border border-white/10 flex items-center justify-center group"
        >
          <span className="text-white/20 group-hover:text-white transition-colors text-lg">↑</span>
        </motion.button>
        <p className="mono-label text-[9px] text-white/10 uppercase tracking-[1em]">Vinity Architectural Registry © 2026</p>
      </footer>
    </main>
  );
}
