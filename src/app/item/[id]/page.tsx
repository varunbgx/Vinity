"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { readStoredUser, writeStoredUser } from "@/lib/clientAuth";
import type { VinityItem, VinityUser } from "@/lib/types";

export default function ItemDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [item, setItem] = useState<VinityItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<VinityUser | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [proofDetails, setProofDetails] = useState("");
  const [inquiryMessage, setInquiryMessage] = useState("");
  const [sendingInquiry, setSendingInquiry] = useState(false);
  const [inquiryError, setInquiryError] = useState("");
  const [inquirySent, setInquirySent] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadData() {
      const localUser = readStoredUser();
      if (localUser && active) {
        setCurrentUser(localUser);
        setSenderEmail((prev) => prev || localUser.email || "");
      }

      fetch("/api/auth/session", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { user?: VinityUser | null } | null) => {
          if (!active || !data?.user) return;
          writeStoredUser(data.user);
          setCurrentUser(data.user);
          setSenderEmail((prev) => prev || data.user?.email || "");
        })
        .catch(() => {});

      try {
        const res = await fetch(`/api/items/${id}`);
        if (res.ok) {
          const data = (await res.json()) as VinityItem;
          if (active) setItem(data);
        } else {
          router.push("/lost");
        }
      } catch (err) {
        console.error("Failed to load asset dossier:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [id, router]);

  const isOwner = Boolean(
    currentUser &&
      item &&
      ((currentUser.id && item.user_id && currentUser.id === item.user_id) ||
        currentUser.isAdmin)
  );
  const isResolved = item?.status === "resolved";
  const isModified = Boolean(
    !isResolved &&
      item?.updated_at &&
      new Date(item.updated_at).getTime() - new Date(item.created_at).getTime() > 60000
  );

  const handleToggleStatus = async () => {
    if (!item || updatingStatus) return;
    const nextStatus = isResolved ? "open" : "resolved";
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          userId: currentUser?.id,
        }),
      });
      if (res.ok) {
        const updated = (await res.json()) as VinityItem;
        setItem(updated);
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="flex flex-col items-center gap-6">
          <div className="w-12 h-12 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
          <p className="mono-label text-[10px] uppercase tracking-[0.5em] text-blue-500 animate-pulse">Decrypting Asset Dossier...</p>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black px-6 text-center">
        <div>
          <h1 className="text-2xl font-bold uppercase tracking-tight mb-4">Asset Dossier Unavailable</h1>
          <Link href="/lost" className="mono-label text-[10px] text-blue-400 uppercase tracking-widest hover:underline">
            Return to Registry
          </Link>
        </div>
      </div>
    );
  }

  const imageList = item.image_urls?.filter(Boolean) || [];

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
            <div className="max-w-7xl mx-auto flex flex-wrap justify-end gap-2 md:gap-3 pointer-events-auto">
              <button
                type="button"
                disabled={updatingStatus}
                onClick={handleToggleStatus}
                className={`px-4 md:px-6 py-2 text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all cursor-pointer disabled:opacity-50 ${
                  isResolved
                    ? "bg-amber-500/15 border border-amber-500/50 text-amber-400 hover:bg-amber-500 hover:text-black"
                    : "bg-emerald-500 text-black hover:bg-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                }`}
              >
                {updatingStatus
                  ? "Updating..."
                  : isResolved
                    ? "Reopen Case"
                    : item.type === "found"
                      ? "Mark as Returned"
                      : "Mark as Recovered"}
              </button>
              <Link href={`/item/${id}/edit`} className="px-4 md:px-6 py-2 bg-blue-500 text-white text-[9px] md:text-[10px] font-bold uppercase tracking-widest hover:bg-blue-600 transition-all shadow-[0_0_20px_rgba(59,130,246,0.3)]">Edit</Link>
              <button
                onClick={async () => {
                  if (confirm("PERMANENTLY PURGE ASSET FROM REGISTRY?")) {
                    const userParam = currentUser?.id ? `?userId=${encodeURIComponent(currentUser.id)}` : "";
                    const res = await fetch(`/api/items/${id}${userParam}`, { method: "DELETE" });
                    if (res.ok) router.push(item.type === "found" ? "/found" : "/lost");
                  }
                }}
                className="px-4 md:px-6 py-2 bg-red-500/10 border border-red-500/50 text-red-500 text-[9px] md:text-[10px] font-bold uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all"
              >
                Purge
              </button>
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
          <div className="aspect-[4/5] bg-black border border-white/10 relative overflow-hidden group flex items-center justify-center">
            {imageList.length > 0 ? (
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeImage}
                  initial={{ opacity: 0, scale: 1.1 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.8, ease: "circOut" }}
                  src={imageList[activeImage]}
                  alt={item.title}
                  className="w-full h-full object-cover transition-all"
                />
              </AnimatePresence>
            ) : (
              <span className="mono-label text-[10px] text-white/20 uppercase tracking-[0.4em]">No Visual Evidence Attached</span>
            )}

            {isResolved ? (
              <div className="absolute top-8 left-8 z-10">
                <div className="bg-emerald-500 text-black px-4 py-2 text-[10px] font-bold uppercase tracking-[.4em] shadow-[0_0_30px_rgba(16,185,129,0.45)]">
                  [RECOVERED]
                </div>
              </div>
            ) : isModified ? (
              <div className="absolute top-8 left-8 z-10">
                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="bg-amber-500 text-black px-4 py-2 text-[10px] font-bold uppercase tracking-[.4em] shadow-[0_0_30px_rgba(245,158,11,0.4)]"
                >
                  [MODIFIED]
                </motion.div>
              </div>
            ) : null}
          </div>

          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
            {imageList.map((url: string, idx: number) => (
              <motion.button
                key={idx}
                whileHover={{ scale: 1.05 }}
                onClick={() => setActiveImage(idx)}
                className={`w-24 h-24 border shrink-0 transition-all ${activeImage === idx ? "border-blue-500 scale-105" : "border-white/10 opacity-40"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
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
            <div className="flex flex-wrap items-center gap-4 mb-6">
              <span className={`px-4 py-1 text-[9px] font-bold border uppercase tracking-widest ${item.type === "lost" ? "border-blue-500 text-blue-400 bg-blue-500/5" : "border-green-500 text-green-400 bg-green-500/5"}`}>
                {item.type} Asset
              </span>
              {isResolved && (
                <span className="px-4 py-1 text-[9px] font-bold border border-emerald-500 text-emerald-400 bg-emerald-500/10 uppercase tracking-widest">
                  ✓ Recovered
                </span>
              )}
              <span className="mono-label text-[10px] text-white/30 uppercase tracking-widest">{item.category}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold tracking-tighter uppercase leading-none mb-4">{item.title}</h1>
            <p className="text-[10px] text-white/50 font-mono tracking-widest uppercase">
              ID: {String(item.id).slice(0, 18)} {"//"} ENCRYPTED ACCESS
            </p>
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

            {isResolved ? (
              <div className="border border-emerald-500/40 bg-emerald-500/10 p-4 text-center space-y-1">
                <p className="font-mono text-[10px] text-emerald-400 uppercase tracking-widest font-bold">
                  Case Resolved — Marked as Recovered
                </p>
                <p className="font-mono text-[10px] text-white/50">
                  The owner has confirmed this item has been successfully recovered.
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setInquiryError("");
                  setInquirySent(false);
                  setInquiryOpen(true);
                }}
                className="block w-full py-4 mt-4 bg-white text-black text-center text-[10px] font-bold uppercase tracking-widest hover:bg-blue-500 hover:text-white transition-all cursor-pointer"
              >
                Request Verification Protocol
              </button>
            )}
          </motion.div>
        </motion.div>
      </div>

      {/* Verification / Inquiry Modal (portaled to body so SmoothWrapper transform/filter never clips or shifts fixed positioning) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {inquiryOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setInquiryOpen(false)}
                className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 12 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-lg bg-[#080808] border border-white/15 p-6 md:p-8 shadow-[0_0_80px_rgba(0,0,0,0.8)] max-h-[90vh] overflow-y-auto text-white"
                >
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <p className="mono-label text-[9px] text-blue-400 uppercase tracking-[.3em] mb-1">
                        Verification Protocol
                      </p>
                      <h2 className="text-xl font-bold uppercase tracking-tight">
                        {item.type === "found" ? "Claim / Verify Ownership" : "Report Sighting / Match"}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInquiryOpen(false)}
                      className="text-white/40 hover:text-white font-mono text-sm px-2 py-1 cursor-pointer"
                      aria-label="Close modal"
                    >
                      ✕
                    </button>
                  </div>

                  {inquirySent ? (
                    <div className="py-10 text-center space-y-4">
                      <div className="w-12 h-12 mx-auto rounded-full bg-blue-500/20 border border-blue-500 flex items-center justify-center text-blue-400 font-bold">
                        ✓
                      </div>
                      <h3 className="text-lg font-bold uppercase tracking-tight">Request Dispatched</h3>
                      <p className="font-mono text-xs text-white/50">
                        Your verification details have been emailed to the reporter. They can reply directly to {senderEmail}.
                      </p>
                      <button
                        type="button"
                        onClick={() => setInquiryOpen(false)}
                        className="mt-4 px-6 py-3 bg-white text-black text-[10px] font-bold uppercase tracking-widest hover:bg-blue-500 hover:text-white transition-all cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setSendingInquiry(true);
                        setInquiryError("");
                        try {
                          const res = await fetch(`/api/items/${id}/inquire`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              senderName,
                              senderEmail,
                              senderPhone,
                              proofDetails,
                              message: inquiryMessage,
                            }),
                          });
                          const data = (await res.json().catch(() => ({}))) as { error?: string };
                          if (!res.ok) {
                            setInquiryError(data.error || "Failed to send request.");
                          } else {
                            setInquirySent(true);
                            setProofDetails("");
                            setInquiryMessage("");
                          }
                        } catch {
                          setInquiryError("Network error while sending request.");
                        } finally {
                          setSendingInquiry(false);
                        }
                      }}
                      className="space-y-4"
                    >
                      {inquiryError && (
                        <div className="border border-red-500/40 bg-red-500/10 px-4 py-3 font-mono text-[11px] text-red-400">
                          {inquiryError}
                        </div>
                      )}

                      <div>
                        <label className="mono-label text-[9px] text-white/40 block mb-1.5 uppercase tracking-widest">
                          Your Name
                        </label>
                        <input
                          type="text"
                          required
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder="Full name"
                          className="w-full bg-white/[0.03] border border-white/10 p-3 text-sm focus:border-blue-500 outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="mono-label text-[9px] text-white/40 block mb-1.5 uppercase tracking-widest">
                            Your Email
                          </label>
                          <input
                            type="email"
                            required
                            value={senderEmail}
                            onChange={(e) => setSenderEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full bg-white/[0.03] border border-white/10 p-3 text-sm font-mono focus:border-blue-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="mono-label text-[9px] text-white/40 block mb-1.5 uppercase tracking-widest">
                            Phone (Optional)
                          </label>
                          <input
                            type="tel"
                            value={senderPhone}
                            onChange={(e) => setSenderPhone(e.target.value)}
                            placeholder="+91 XXXXX XXXXX"
                            className="w-full bg-white/[0.03] border border-white/10 p-3 text-sm font-mono focus:border-blue-500 outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mono-label text-[9px] text-white/40 block mb-1.5 uppercase tracking-widest">
                          Verification / Proof Details
                        </label>
                        <textarea
                          rows={2}
                          value={proofDetails}
                          onChange={(e) => setProofDetails(e.target.value)}
                          placeholder={
                            item.type === "found"
                              ? "Unique marks, serial number, wallpaper, or contents to prove ownership..."
                              : "Where/when you spotted it or identifying details..."
                          }
                          className="w-full bg-white/[0.03] border border-white/10 p-3 text-sm focus:border-blue-500 outline-none resize-none"
                        />
                      </div>

                      <div>
                        <label className="mono-label text-[9px] text-white/40 block mb-1.5 uppercase tracking-widest">
                          Message
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={inquiryMessage}
                          onChange={(e) => setInquiryMessage(e.target.value)}
                          placeholder="Write a message to the reporter..."
                          className="w-full bg-white/[0.03] border border-white/10 p-3 text-sm focus:border-blue-500 outline-none resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={sendingInquiry}
                        className="w-full py-4 bg-blue-500 text-white text-[10px] font-bold uppercase tracking-[.3em] hover:bg-blue-600 transition-all disabled:opacity-50 cursor-pointer"
                      >
                        {sendingInquiry ? "Dispatching..." : "Send Verification Request"}
                      </button>
                    </form>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </main>
  );
}
