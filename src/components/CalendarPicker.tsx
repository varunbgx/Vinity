"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function pad(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

interface CalendarPickerProps {
  name: string;
  required?: boolean;
  value?: string;            // yyyy-mm-dd
  onChange?: (val: string) => void;
}

export default function CalendarPicker({ name, required, value, onChange }: CalendarPickerProps) {
  void required;
  const today = new Date();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState<string>(value || "");
  const [direction, setDirection] = useState(0); // -1 = prev, 1 = next
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);

  const prevMonth = () => {
    setDirection(-1);
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const nextMonth = () => {
    setDirection(1);
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const selectDate = (day: number) => {
    const val = `${viewYear}-${pad(viewMonth + 1)}-${pad(day)}`;
    setSelected(val);
    onChange?.(val);
    setOpen(false);
  };

  const displayText = selected
    ? (() => {
        const [y, m, d] = selected.split("-").map(Number);
        return `${MONTH_NAMES[m - 1]} ${d}, ${y}`;
      })()
    : "";

  const isToday = (day: number) =>
    viewYear === today.getFullYear() &&
    viewMonth === today.getMonth() &&
    day === today.getDate();

  const isSelected = (day: number) =>
    selected === `${viewYear}-${pad(viewMonth + 1)}-${pad(day)}`;

  // Build the grid cells
  const blanks = Array.from({ length: firstDay }, (_, i) => (
    <div key={`blank-${i}`} />
  ));

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const sel = isSelected(day);
    const tod = isToday(day);
    return (
      <button
        type="button"
        key={day}
        onClick={() => selectDate(day)}
        className={`
          relative w-9 h-9 flex items-center justify-center text-xs font-mono rounded-md
          transition-all duration-200 cursor-pointer
          ${sel
            ? "bg-blue-500 text-white font-bold shadow-[0_0_14px_rgba(59,130,246,0.45)]"
            : tod
              ? "text-blue-400 border border-blue-500/40"
              : "text-white/60 hover:bg-white/10 hover:text-white"
          }
        `}
      >
        {day}
      </button>
    );
  });

  const slideVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 80 : -80, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? -80 : 80, opacity: 0 }),
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Hidden native input for form data */}
      <input type="hidden" name={name} value={selected} />

      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`
          w-full bg-transparent border text-left p-4 text-sm outline-none transition-all flex items-center justify-between
          ${open ? "border-blue-500" : "border-white/10"}
        `}
      >
        <span className={displayText ? "text-white" : "text-white/30"}>
          {displayText || "Select a date"}
        </span>

        {/* Calendar icon */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className={`w-4 h-4 transition-colors ${open ? "text-blue-500" : "text-white/30"}`}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
        </svg>
      </button>

      {/* Dropdown calendar */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="absolute z-50 mt-2 left-0 right-0 bg-[#0d0d0d] border border-white/10 rounded-lg shadow-2xl shadow-black/60 p-4 overflow-hidden"
          >
            {/* Month / Year header */}
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                onClick={prevMonth}
                className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-white/10 transition-colors text-white/50 hover:text-white cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                </svg>
              </button>

              <AnimatePresence mode="wait" custom={direction}>
                <motion.span
                  key={`${viewYear}-${viewMonth}`}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.2 }}
                  className="text-xs font-bold uppercase tracking-[.25em] text-white/80"
                >
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </motion.span>
              </AnimatePresence>

              <button
                type="button"
                onClick={nextMonth}
                className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-white/10 transition-colors text-white/50 hover:text-white cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                </svg>
              </button>
            </div>

            {/* Day-of-week labels */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {DAY_LABELS.map((d) => (
                <div key={d} className="w-9 h-6 flex items-center justify-center text-[10px] font-mono text-white/25 uppercase tracking-widest">
                  {d}
                </div>
              ))}
            </div>

            {/* Days grid */}
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={`${viewYear}-${viewMonth}`}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.2 }}
                className="grid grid-cols-7 gap-1"
              >
                {blanks}
                {days}
              </motion.div>
            </AnimatePresence>

            {/* Today shortcut */}
            <div className="mt-3 pt-3 border-t border-white/5 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setViewYear(today.getFullYear());
                  setViewMonth(today.getMonth());
                  selectDate(today.getDate());
                }}
                className="text-[10px] font-mono uppercase tracking-[.25em] text-white/30 hover:text-blue-400 transition-colors cursor-pointer"
              >
                Today
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
