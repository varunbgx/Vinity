"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { motion, AnimatePresence } from "framer-motion";
import { readStoredUser, writeStoredUser } from "@/lib/clientAuth";
import type { VinityItem, VinityUser } from "@/lib/types";

export default function EditItemPage() {
  const { id } = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorStatus, setErrorStatus] = useState(false);
  const [item, setItem] = useState<VinityItem | null>(null);
  const [currentUser, setCurrentUser] = useState<VinityUser | null>(null);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<{ file: File; url: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    async function fetchItem() {
      try {
        let user = readStoredUser();
        if (!user?.id) {
          const sRes = await fetch("/api/auth/session", { cache: "no-store" });
          if (sRes.ok) {
            const sData = (await sRes.json()) as { user?: VinityUser | null };
            if (sData.user) {
              writeStoredUser(sData.user);
              user = sData.user;
            }
          }
        }
        if (active) setCurrentUser(user);

        const res = await fetch(`/api/items/${id}`);
        if (!res.ok) throw new Error("Asset not found");
        const data = (await res.json()) as VinityItem;

        if (!user || (!user.isAdmin && data.user_id !== user.id)) {
          router.push(`/item/${id}`);
          return;
        }

        if (active) {
          setItem(data);
          setExistingImages(data.image_urls || []);
        }
      } catch (err) {
        console.error(err);
        router.push("/lost");
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchItem();
    return () => {
      active = false;
    };
  }, [id, router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    const fileObjs = selected.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setNewFiles((prev) => [...prev, ...fileObjs]);
  };

  const removeExistingImage = (url: string) => {
    setExistingImages((prev) => prev.filter((img) => img !== url));
  };

  const removeNewFile = (url: string) => {
    setNewFiles((prev) => prev.filter((f) => f.url !== url));
  };

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setErrorStatus(false);

    try {
      const user = currentUser || readStoredUser();
      const formData = new FormData(e.currentTarget);

      const imageUrls = [...existingImages];
      for (const f of newFiles) {
        const fileExt = f.file.name.split(".").pop();
        const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
        const filePath = `reports/${fileName}`;

        const { error } = await supabase.storage.from("item_images").upload(filePath, f.file);
        if (error) throw error;
        const {
          data: { publicUrl },
        } = supabase.storage.from("item_images").getPublicUrl(filePath);
        imageUrls.push(publicUrl);
      }

      const updatedData = {
        title: formData.get("title"),
        description: formData.get("description"),
        category: formData.get("category"),
        location_text: formData.get("location"),
        type: formData.get("type"),
        status: formData.get("status") === "resolved" ? "resolved" : "open",
        contact_email: formData.get("contact_email"),
        contact_phone: formData.get("contact_phone"),
        image_urls: imageUrls,
        userId: user?.id,
      };

      const res = await fetch(`/api/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedData),
      });

      if (!res.ok) throw new Error("Recalibration failed");

      setSubmitted(true);
      setTimeout(() => router.push(`/item/${id}`), 2000);
    } catch (err) {
      console.error(err);
      setErrorStatus(true);
      setTimeout(() => setErrorStatus(false), 500);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !item) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <main className="px-4 md:px-8 pb-20 md:pb-32 pt-12 md:pt-16 max-w-4xl mx-auto w-full min-h-screen">
      <AnimatePresence mode="wait">
        {submitted ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-40 text-center"
          >
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-24 h-24 bg-blue-500 rounded-full flex items-center justify-center mb-8 shadow-[0_0_50px_rgba(59,130,246,0.3)]">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
            </motion.div>
            <h1 className="text-4xl font-bold uppercase tracking-tighter mb-4">Registry Re-Synchronized</h1>
            <p className="mono-label text-white/40 tracking-widest uppercase">The asset data has been successfully patched and verified.</p>
          </motion.div>
        ) : (
          <motion.div
            key="edit-form"
            initial={{ opacity: 0, y: 20 }}
            animate={errorStatus ? { x: [-10, 10, -10, 10, 0] } : { opacity: 1, y: 0 }}
            transition={errorStatus ? { duration: 0.4 } : { duration: 0.5 }}
          >
            <div className="mb-8 md:mb-16">
              <p className="mono-label mb-2 text-blue-500 tracking-[.3em] md:tracking-[.4em] uppercase text-[9px] md:text-[10px]">Registry Re-Calibration v5.0</p>
              <h1 className="text-2xl md:text-6xl font-semibold tracking-tighter leading-none mb-4 uppercase">Edit Asset Intel</h1>
            </div>

            <form onSubmit={handleUpdate} className="space-y-12">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Asset Designation</label>
                    <input name="title" defaultValue={item.title} required className="w-full bg-transparent border border-white/10 p-4 font-bold uppercase tracking-tight focus:border-blue-500 outline-none transition-all" />
                  </div>
                  <div>
                    <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Registry Classification</label>
                    <select name="type" defaultValue={item.type} className="w-full bg-black border border-white/10 p-4 font-bold uppercase tracking-tight outline-none focus:border-blue-500">
                      <option value="lost">Lost Archive</option>
                      <option value="found">Found Archive</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-6">
                  <div>
                    <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Metadata Category</label>
                    <input name="category" defaultValue={item.category} className="w-full bg-transparent border border-white/10 p-4 font-bold uppercase tracking-tight focus:border-blue-500 outline-none transition-all" />
                  </div>
                  <div>
                    <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Last Intercept</label>
                    <input name="location" defaultValue={item.location_text} required className="w-full bg-transparent border border-white/10 p-4 font-bold uppercase tracking-tight focus:border-blue-500 outline-none transition-all" />
                  </div>
                  <div>
                    <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Case Status</label>
                    <select name="status" defaultValue={item.status === "resolved" ? "resolved" : "open"} className="w-full bg-black border border-white/10 p-4 font-bold uppercase tracking-tight outline-none focus:border-blue-500">
                      <option value="open">Open / Active</option>
                      <option value="resolved">Recovered / Resolved</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Intelligence Details</label>
                <textarea name="description" rows={4} defaultValue={item.description || ""} className="w-full bg-transparent border border-white/10 p-4 font-semibold tracking-tight focus:border-blue-500 outline-none transition-all resize-none"></textarea>
              </div>

              <div className="space-y-6">
                <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Visual Evidence Archive</label>
                <div className="flex gap-4 overflow-x-auto pb-4">
                  {/* Existing Images */}
                  {existingImages.map((url, idx) => (
                    <motion.div key={idx} whileHover={{ scale: 0.95 }} className="w-32 h-32 border border-blue-500 relative group shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all opacity-40 group-hover:opacity-100" />
                      <button type="button" onClick={() => removeExistingImage(url)} className="absolute inset-0 bg-red-500/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center font-bold uppercase text-[9px]">Purge</button>
                    </motion.div>
                  ))}
                  {/* New Files */}
                  {newFiles.map((f, idx) => (
                    <motion.div key={idx} initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-32 h-32 border border-white/20 relative group shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.url} alt="" className="w-full h-full object-cover" />
                      <button type="button" onClick={() => removeNewFile(f.url)} className="absolute inset-0 bg-red-500/80 opacity-0 group-hover:opacity-100 flex items-center justify-center font-bold uppercase text-[9px]">Remove</button>
                    </motion.div>
                  ))}
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="w-32 h-32 border border-dashed border-white/10 flex flex-col items-center justify-center gap-1 hover:bg-white/5 transition-all">
                    <span className="text-xl">+</span>
                    <span className="text-[7px] uppercase tracking-widest text-white/20">Append Intel</span>
                  </button>
                </div>
                <input type="file" multiple ref={fileInputRef} className="hidden" onChange={handleFileChange} />
              </div>

              <div className="grid grid-cols-2 gap-8 p-8 border border-white/5 glass-panel">
                <div>
                  <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Email Uplink</label>
                  <input name="contact_email" defaultValue={item.contact_email} required className="w-full bg-transparent border border-white/10 p-4 font-mono font-bold tracking-tight outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Comm Line Protocol</label>
                  <input name="contact_phone" defaultValue={item.contact_phone} required className="w-full bg-transparent border border-white/10 p-4 font-mono font-bold tracking-tight outline-none focus:border-blue-500" />
                </div>
              </div>

              <motion.button
                type="submit"
                disabled={saving}
                whileHover={{ scale: 1.01, boxShadow: "0 0 30px rgba(59,130,246,0.3)" }}
                whileTap={{ scale: 0.99 }}
                className="w-full py-5 bg-blue-500 text-white font-bold uppercase text-xs tracking-[.4em] hover:bg-blue-600 transition-all disabled:opacity-50"
              >
                {saving ? "Re-Calibrating Archive..." : "Synchronize Database Patches"}
              </motion.button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
