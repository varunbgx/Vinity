"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import CalendarPicker from "@/components/CalendarPicker";
import { readStoredUser, writeStoredUser } from "@/lib/clientAuth";
import type { VinityUser } from "@/lib/types";

export default function ReportPage() {
  const [files, setFiles] = useState<{ file: File; url: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<VinityUser | null>(null);
  const [dateError, setDateError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function ensureAuth() {
      const local = readStoredUser();
      if (local?.id) {
        if (active) setCurrentUser(local);
        return;
      }

      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const data = (await res.json()) as { user?: VinityUser | null };
        if (!active) return;
        if (data.user) {
          writeStoredUser(data.user);
          setCurrentUser(data.user);
          return;
        }
      } catch {
        // Ignore network error and fall through to local/login check
      }

      if (local) {
        if (active) setCurrentUser(local);
        return;
      }

      router.push("/login?redirect=/report");
    }

    ensureAuth();
    return () => {
      active = false;
    };
  }, [router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    const fileObjs = selected.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setFiles((prev) => [...prev, ...fileObjs]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const dropped = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
    const fileObjs = dropped.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setFiles((prev) => [...prev, ...fileObjs]);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData.items);
    const images = items.filter((item) => item.type.startsWith("image/"));
    const fileObjs = images.map((item) => {
      const file = item.getAsFile()!;
      return { file, url: URL.createObjectURL(file) };
    });
    if (fileObjs.length > 0) setFiles((prev) => [...prev, ...fileObjs]);
  };

  const removeFile = (url: string) => {
    setFiles((prev) => prev.filter((f) => f.url !== url));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setDateError(false);

    const formData = new FormData(e.currentTarget);
    const rawDate = (formData.get("date") as string) || "";
    const parsedDate = rawDate ? new Date(rawDate) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      setDateError(true);
      return;
    }

    setLoading(true);
    const storedUser = currentUser || readStoredUser();

    try {
      const imageUrls: string[] = [];
      for (const f of files) {
        const fileExt = f.file.name.split(".").pop();
        const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
        const filePath = `reports/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("item_images")
          .upload(filePath, f.file);

        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from("item_images").getPublicUrl(filePath);

        imageUrls.push(publicUrl);
      }

      const actionType = formData.get("action_type") === "found" ? "found" : "lost";
      const itemData = {
        title: formData.get("item_name"),
        description: formData.get("description"),
        category: formData.get("category"),
        location_text: formData.get("location"),
        date_occurred: parsedDate.toISOString(),
        type: actionType,
        contact_email: formData.get("contact_email"),
        contact_phone: formData.get("contact_phone"),
        user_id: storedUser?.id || null,
        image_urls: imageUrls,
      };

      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(itemData),
      });

      if (!res.ok) throw new Error("Failed to submit");

      router.push(actionType === "found" ? "/found" : "/lost");
    } catch (err) {
      console.error(err);
      alert("Error submitting report. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="px-4 md:px-8 pb-20 pt-20 md:pt-32 max-w-3xl mx-auto w-full min-h-screen" onPaste={handlePaste}>
      <div className="mb-8 md:mb-12">
        <p className="mono-label mb-2 text-white/50 uppercase tracking-[.3em]">Report Console</p>
        <h1 className="text-2xl md:text-4xl font-semibold tracking-tighter leading-none mb-2 uppercase">
          File New Entry
        </h1>
        <p className="text-xs text-white/30 font-mono uppercase tracking-widest">All fields are required unless marked optional</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div>
          <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Item Name</label>
          <input name="item_name" required placeholder="What did you lose/find?" className="w-full bg-transparent border border-white/10 p-4 text-sm focus:border-blue-500 outline-none transition-all" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Report Type</label>
            <select name="action_type" className="w-full bg-black border border-white/10 p-4 text-sm outline-none focus:border-blue-500">
              <option value="lost">I Lost This</option>
              <option value="found">I Found This</option>
            </select>
          </div>
          <div>
            <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Category</label>
            <select name="category" className="w-full bg-black border border-white/10 p-4 text-sm outline-none focus:border-blue-500">
              <option value="Electronics">Electronics</option>
              <option value="Keys">Keys</option>
              <option value="Documents">Documents</option>
              <option value="Jewelry">Jewelry</option>
              <option value="Pets">Pets</option>
              <option value="Others">Others</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Location</label>
            <input name="location" required placeholder="Where was it lost/found?" className="w-full bg-transparent border border-white/10 p-4 text-sm focus:border-blue-500 outline-none transition-all" />
          </div>
          <div>
            <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Date</label>
            <CalendarPicker name="date" required onChange={() => setDateError(false)} />
            {dateError && (
              <p className="mt-2 font-mono text-[10px] text-red-400 uppercase tracking-wider">Please select a date.</p>
            )}
          </div>
        </div>

        <div>
          <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Description</label>
          <textarea name="description" rows={4} className="w-full bg-transparent border border-white/10 p-4 text-sm focus:border-blue-500 outline-none transition-all resize-none" placeholder="Describe the item in detail — color, brand, unique marks..."></textarea>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Contact Email</label>
            <input name="contact_email" type="email" required defaultValue={currentUser?.email || ""} placeholder="your@email.com" className="w-full bg-transparent border border-white/10 p-4 text-sm font-mono focus:border-blue-500 outline-none transition-all" />
          </div>
          <div>
            <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Contact Phone</label>
            <input name="contact_phone" required placeholder="+91 XXXXX XXXXX" className="w-full bg-transparent border border-white/10 p-4 text-sm font-mono focus:border-blue-500 outline-none transition-all" />
          </div>
        </div>

        {/* Photo Upload Section */}
        <div>
          <label className="mono-label text-[10px] text-white/40 block mb-2 uppercase tracking-widest">Photos</label>
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="border border-dashed border-white/20 p-8 text-center cursor-pointer hover:border-blue-500 transition-colors mb-4"
            onClick={() => fileInputRef.current?.click()}
          >
            <p className="text-white/30 text-sm">Click, Drag & Drop, or Paste (Ctrl+V) images here</p>
          </div>
          <input type="file" multiple accept="image/*" ref={fileInputRef} className="hidden" onChange={handleFileChange} />

          {files.length > 0 && (
            <div className="flex gap-4 overflow-x-auto pb-4 mt-4">
              {files.map((f, idx) => (
                <div key={idx} className="w-28 h-28 border border-white/20 relative group shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.url} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => removeFile(f.url)} className="absolute inset-0 bg-red-500/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center font-bold uppercase text-[9px] tracking-widest">Remove</button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-white text-black font-bold uppercase text-xs tracking-[.3em] hover:bg-blue-500 hover:text-white transition-all disabled:opacity-50"
        >
          {loading ? "Submitting..." : "Submit Report"}
        </button>
      </form>
    </main>
  );
}
