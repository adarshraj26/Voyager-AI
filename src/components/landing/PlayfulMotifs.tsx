"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useSpring } from "framer-motion";
import { Compass, FolderOpen, RotateCw, Sparkles } from "lucide-react";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import { CURATED_DESTINATIONS } from "@/lib/utilities/destinations";

/**
 * Top scroll progress ribbon inspired by editorial storytelling sites.
 */
export function ScrollProgressRibbon() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="fixed top-16 left-0 right-0 h-1 bg-gradient-to-r from-[var(--m3-primary)] via-[var(--m3-secondary)] to-[var(--m3-tertiary)] z-40 pointer-events-none"
      aria-hidden="true"
    />
  );
}

/**
 * Playful bouncy headline letters that roll/spring on hover (inspired by intraprenoer.de).
 */
export function InteractiveWord({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={`inline-flex flex-wrap ${className}`}>
      {text.split(" ").map((word, wIdx) => (
        <span key={`${word}-${wIdx}`} className="inline-flex mr-[0.26em]">
          {word.split("").map((char, cIdx) => (
            <motion.span
              key={`${char}-${cIdx}`}
              className="inline-block cursor-default"
              whileHover={{
                y: -6,
                rotate: cIdx % 2 === 0 ? -8 : 8,
                scale: 1.12,
                color: "var(--m3-primary)",
              }}
              transition={{ type: "spring", stiffness: 420, damping: 14 }}
            >
              {char}
            </motion.span>
          ))}
        </span>
      ))}
    </span>
  );
}

/**
 * Animated Sun character with mouse-tracking eyes & gentle rays (inspired by intraprenoer.de).
 */
export function TrackingSunBuddy({ className = "" }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [pupil, setPupil] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      if (!svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(3.5, Math.hypot(dx, dy) / 60);
      setPupil({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
      });
    };
    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      whileHover={{ scale: 1.08, rotate: 6 }}
      transition={{ type: "spring", stiffness: 300, damping: 16 }}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 96 96"
        className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-sm"
        aria-label="Interactive Voyager Sun companion"
      >
        <motion.g
          animate={{ rotate: 360 }}
          transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
          style={{ transformOrigin: "48px 48px" }}
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <line
              key={i}
              x1="48"
              y1="6"
              x2="48"
              y2="14"
              stroke="#EEBC86"
              strokeWidth="4"
              strokeLinecap="round"
              transform={`rotate(${i * 30} 48 48)`}
            />
          ))}
        </motion.g>

        <circle cx="48" cy="48" r="27" fill="#FFDCBA" stroke="#7A5528" strokeWidth="2.5" />

        {/* Left & right eyes */}
        <circle cx="38" cy="44" r="5.5" fill="#FFFFFF" stroke="#191C1B" strokeWidth="1.5" />
        <circle cx="58" cy="44" r="5.5" fill="#FFFFFF" stroke="#191C1B" strokeWidth="1.5" />

        <motion.circle
          cx={38 + pupil.x}
          cy={44 + pupil.y}
          r="2.6"
          fill="#191C1B"
        />
        <motion.circle
          cx={58 + pupil.x}
          cy={44 + pupil.y}
          r="2.6"
          fill="#191C1B"
        />

        {/* Friendly smile */}
        <path
          d="M 38 56 Q 48 64 58 56"
          fill="none"
          stroke="#191C1B"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </motion.div>
  );
}

/**
 * Interactive Radial Discovery Wheel (inspired by Intraprenör's Experiments Wheel).
 */
export function IndiaDiscoveryWheel() {
  const items = CURATED_DESTINATIONS.slice(0, 8);
  const [activeIndex, setActiveIndex] = useState(0);
  const [rotationOffset, setRotationOffset] = useState(0);

  const selected = items[activeIndex];
  const stepDeg = 360 / items.length;

  const selectSpoke = (idx: number) => {
    setActiveIndex(idx);
    setRotationOffset(-idx * stepDeg);
  };

  const spinRandom = () => {
    const nextIdx = (activeIndex + 3) % items.length;
    setActiveIndex(nextIdx);
    setRotationOffset((prev) => prev - 3 * stepDeg - 360);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      {/* Interactive Radial Wheel */}
      <div className="lg:col-span-6 flex flex-col items-center justify-center py-4">
        <div className="relative w-[290px] h-[290px] sm:w-[360px] sm:h-[360px] flex items-center justify-center">
          {/* Outer dashed orbital track */}
          <div className="absolute inset-4 rounded-full border-2 border-dashed border-[var(--m3-outline-variant)]" />

          {/* Rotating spokes */}
          <motion.div
            animate={{ rotate: rotationOffset }}
            transition={{ type: "spring", stiffness: 120, damping: 18 }}
            className="absolute inset-0"
          >
            {items.map((dest, idx) => {
              const angleRad = ((idx * stepDeg - 90) * Math.PI) / 180;
              const radiusPct = 40;
              const left = 50 + radiusPct * Math.cos(angleRad);
              const top = 50 + radiusPct * Math.sin(angleRad);
              const isActive = idx === activeIndex;

              return (
                <button
                  key={dest.slug}
                  type="button"
                  onClick={() => selectSpoke(idx)}
                  style={{
                    left: `${left}%`,
                    top: `${top}%`,
                    transform: `translate(-50%, -50%) rotate(${-rotationOffset}deg)`,
                  }}
                  className={`absolute px-3 py-1.5 rounded-full text-xs font-bold transition-colors shadow-sm border whitespace-nowrap ${
                    isActive
                      ? "bg-[var(--m3-primary)] text-[var(--m3-on-primary)] border-[var(--m3-primary)] scale-110 z-20"
                      : "bg-[var(--m3-surface-lowest)] text-[var(--m3-on-surface)] border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]"
                  }`}
                >
                  {dest.name.split(" & ")[0]}
                </button>
              );
            })}
          </motion.div>

          {/* Center hub button */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.94 }}
            onClick={spinRandom}
            className="relative z-30 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] border-2 border-[var(--m3-primary)] flex flex-col items-center justify-center gap-1 shadow-md cursor-pointer"
          >
            <RotateCw className="w-5 h-5 text-[var(--m3-primary)]" />
            <span className="text-[11px] font-bold uppercase tracking-wider">Spin Wheel</span>
          </motion.button>
        </div>
      </div>

      {/* Selected Wheel Destination Card */}
      <motion.div
        key={selected.slug}
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25 }}
        className="lg:col-span-6 rounded-[28px] overflow-hidden border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-lowest)] shadow-md"
      >
        <div className="relative h-52 sm:h-60 bg-[var(--m3-surface-container)]">
          <img
            src={selected.imageUrl}
            alt={selected.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8BF5E4]">
                {selected.region} · Best {selected.bestSeason}
              </p>
              <h3 className="text-2xl font-bold">{selected.name}</h3>
            </div>
            <Chip
              size="small"
              label={`${selected.idealDays} Days`}
              sx={{ bgcolor: "rgba(0,0,0,0.65)", color: "#fff", fontWeight: 700 }}
            />
          </div>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">
            {selected.description}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {selected.interests.slice(0, 4).map((tag) => (
              <Chip key={tag} size="small" label={tag} variant="outlined" />
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--m3-outline-variant)]">
            <div className="text-xs">
              <span className="text-[var(--m3-on-surface-variant)]">Estimated from </span>
              <strong className="text-base text-[var(--m3-primary)]">
                ₹{selected.budgetPerDayInr.low.toLocaleString("en-IN")}/day
              </strong>
            </div>
            <Button
              component={Link}
              href={`/trips/new?destination=${encodeURIComponent(`${selected.name}, ${selected.country}`)}`}
              variant="contained"
              startIcon={<Compass className="w-4 h-4" />}
            >
              Plan {selected.name.split(" & ")[0]} Trip
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Interactive Spilling Photo Folder Collage (inspired by intraprenoer.de's Photo Wall / Folder Collage).
 */
export function TravelPostcardFolder() {
  const [isOpen, setIsOpen] = useState(true);
  const cards = CURATED_DESTINATIONS.slice(0, 5);
  const tilts = [-8, -3, 2, 6, -5];

  return (
    <div className="rounded-[28px] border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-lowest)] p-6 sm:p-8 space-y-6 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
            <Sparkles className="w-3.5 h-3.5" /> Interactive Scrapbook
          </div>
          <h3 className="text-2xl sm:text-3xl font-bold">
            Open the India Postcard Folder
          </h3>
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Click to spill open or tuck away—hover or drag any postcard to inspect.
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen((v) => !v)}
          className="px-4 py-2.5 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold text-sm inline-flex items-center gap-2 cursor-pointer shadow-xs"
        >
          <FolderOpen className="w-4 h-4" />
          {isOpen ? "Tuck Postcards" : "Spill Postcards Open"}
        </motion.button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-2 pb-4">
        {cards.map((dest, idx) => (
          <motion.div
            key={dest.slug}
            drag
            dragSnapToOrigin
            dragConstraints={{ left: -24, right: 24, top: -24, bottom: 24 }}
            initial={false}
            animate={
              isOpen
                ? {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    rotate: tilts[idx % tilts.length],
                  }
                : {
                    opacity: 0.35,
                    y: 18,
                    scale: 0.85,
                    rotate: 0,
                  }
            }
            whileHover={{
              scale: 1.06,
              rotate: 0,
              y: -8,
              zIndex: 20,
            }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 20,
              delay: idx * 0.04,
            }}
            className="rounded-2xl bg-[var(--m3-surface-low)] border border-[var(--m3-outline-variant)] p-2.5 shadow-md cursor-grab active:cursor-grabbing flex flex-col justify-between"
          >
            <div>
              <div className="h-28 sm:h-32 rounded-xl overflow-hidden bg-[var(--m3-surface-container)]">
                <img
                  src={dest.imageUrl}
                  alt={dest.name}
                  loading="lazy"
                  className="w-full h-full object-cover pointer-events-none"
                />
              </div>
              <div className="pt-2.5 px-1 space-y-0.5">
                <p className="text-xs font-bold truncate">{dest.name}</p>
                <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                  {dest.region} · ₹{dest.budgetPerDayInr.low.toLocaleString("en-IN")}/d
                </p>
              </div>
            </div>
            <Link
              href={`/trips/new?destination=${encodeURIComponent(`${dest.name}, ${dest.country}`)}`}
              className="mt-2 text-[11px] font-bold text-[var(--m3-primary)] hover:underline px-1"
            >
              Plan →
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
