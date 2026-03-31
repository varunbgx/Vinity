"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

export default function ItemDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [item, setItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    const user = localStorage.getItem("vinity_user");
    if (user) setCurrentUser(JSON.parse(user));

    async function fetchItem() {
      try {
        const res = await fetch(`/api/items/${id}`);
        if (res.ok) {
          const data = await res.json();
          setItem(data);
        } else {
          router.push("/404");
        }
      } catch (err) {
        console.error("Failed to load asset dossier:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchItem();
  }, [id, router]);

  const isOwner = currentUser && item && currentUser.id === item.user_id;
  const isModified = item && (new Date(item.updated_at).getTime() - new Date(item.created_at).getTime() > 60000);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-black">
      <div className="flex flex-col items-center gap-6">
        <div className="w-12 h-12 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
        <p className="mono-label text-[10px] uppercase tracking-[0.5em] text-blue-500 animate-pulse">Decrypting Asset Dossier...</p>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#050505] text-white pt-20 md:pt-24 pb-20 md:pb-32 px-4 md:px-8">
      {/* Cinematic Top Control Bar */}
      <AnimatePresence>
        {isOwner && (
          <motion.div 
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            className="fixed top-20 md:top-24 left-0 right-0 z-40 px-4 md:px-8 pointer-events-none"
          >
            <div className="max-w-7xl mx-auto flex justify-end gap-2 md:gap-3 pointer-events-auto">
               <Link href={`/item/${id}/edit`} className="px-4 md:px-6 py-2 bg-blue-500 text-white text-[9px] md:text-[10px] font-bold uppercase tracking-widest hover:bg-blue-600 transition-all shadow-[0_0_20px_rgba(59,130,246,0.3)]">Edit</Link>
               <button onClick={async () => {
                 if(confirm("PERMANENTLY PURGE ASSET FROM REGISTRY?")) {
                   const res = await fetch(`/api/items/${id}`, { method: 'DELETE' });
                   if(res.ok) router.push('/lost');
                 }
               }} className="px-4 md:px-6 py-2 bg-red-500/10 border border-red-500/50 text-red-500 text-[9px] md:text-[10px] font-bold uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all">Purge</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-16">
        {/* Left Aspect: Forensic Visuals */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-8"
        >
          <div className="aspect-[4/5] bg-black border border-white/10 relative overflow-hidden group">
             <AnimatePresence mode="wait">
               <motion.img 
                 key={activeImage}
                 initial={{ opacity: 0, scale: 1.1 }}
                 animate={{ opacity: 1, scale: 1 }}
                 exit={{ opacity: 0, scale: 0.95 }}
                 transition={{ duration: 0.8, ease: "circOut" }}
                 src={item.image_urls?.[activeImage] || "/placeholder.jpg"} 
                 className="w-full h-full object-cover transition-all"
               />
             </AnimatePresence>
             
             {isModified && (
               <div className="absolute top-8 left-8 z-10">
                 <motion.div 
                   animate={{ scale: [1, 1.05, 1] }} 
                   transition={{ repeat: Infinity, duration: 2 }}
                   className="bg-amber-500 text-black px-4 py-2 text-[10px] font-bold uppercase tracking-[.4em] shadow-[0_0_30px_rgba(245,158,11,0.4)]"
                 >
                   [MODIFIED]
                 </motion.div>
               </div>
             )}
          </div>
          
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
            {item.image_urls?.map((url: string, idx: number) => (
              <motion.button 
                key={idx}
                whileHover={{ scale: 1.05 }}
                onClick={() => setActiveImage(idx)}
                className={`w-24 h-24 border shrink-0 transition-all ${activeImage === idx ? 'border-blue-500 scale-105' : 'border-white/10 opacity-40'}`}
              >
                <img src={url} className="w-full h-full object-cover" alt="" />
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Right Aspect: Dossier Metadata */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-12"
        >
          <div>
            <div className="flex items-center gap-4 mb-6">
              <span className={`px-4 py-1 text-[9px] font-bold border uppercase tracking-widest ${item.type === 'lost' ? 'border-blue-500 text-blue-400 bg-blue-500/5' : 'border-green-500 text-green-400 bg-green-500/5'}`}>
                {item.type} Asset
              </span>
              <span className="mono-label text-[10px] text-white/30 uppercase tracking-widest">{item.category}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold tracking-tighter uppercase leading-none mb-4">{item.title}</h1>
            <p className="text-[10px] text-white/50 font-mono tracking-widest uppercase">ID: {item.id.slice(0,18)} // ENCRYPTED ACCESS</p>
          </div>

          <div className="grid grid-cols-2 gap-8 py-8 border-y border-white/10">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
              <p className="mono-label text-[8px] text-white/30 uppercase tracking-widest mb-2">Intercept Location</p>
              <p className="text-lg font-bold uppercase tracking-tight">{item.location_text}</p>
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
              <p className="mono-label text-[8px] text-white/30 uppercase tracking-widest mb-2">Timestamp</p>
              <p className="text-lg font-bold uppercase tracking-tight">{new Date(item.date_occurred).toLocaleDateString()}</p>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
            <p className="mono-label text-[9px] text-white/30 uppercase tracking-widest mb-4">Forensic Analysis / Description</p>
            <p className="text-lg text-white/70 leading-relaxed font-light">{item.description}</p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="p-8 bg-white/[0.02] border border-white/10 glass-panel space-y-6"
          >
             <h3 className="mono-label text-blue-500 uppercase tracking-[.4em] font-bold">Inquiry Protocol</h3>
             <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-white/5 pb-4">
                   <span className="mono-label text-[9px] text-white/20 uppercase">Email Intel</span>
                   <span className="font-mono text-sm underline decoration-blue-500/50">{item.contact_email}</span>
                </div>
                <div className="flex justify-between items-center">
                   <span className="mono-label text-[9px] text-white/20 uppercase">Comm Line</span>
                   <span className="font-mono text-sm">{item.contact_phone}</span>
                </div>
             </div>
             
             <button className="w-full py-4 mt-4 bg-white text-black text-[10px] font-bold uppercase tracking-widest hover:bg-blue-500 hover:text-white transition-all">Request Verification Protocol</button>
          </motion.div>
        </motion.div>
      </div>
    </main>
  );
}
