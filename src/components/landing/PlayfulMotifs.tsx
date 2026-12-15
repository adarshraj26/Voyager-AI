"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { animate, motion, useInView, useMotionValue, useScroll, useSpring } from "framer-motion";
import { Compass, FolderOpen, Navigation, RotateCw, Sparkles } from "lucide-react";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import { CURATED_DESTINATIONS } from "@/lib/utilities/destinations";

/**
 * Top scroll progress ribbon inspired by editorial storytelling sites.
 */
export function ScrollProgressRibbon() {
  const { scrollYProgress } = useScroll();

  return (
    <motion.div
      style={{ scaleX: scrollYProgress, transformOrigin: "0% 50%" }}
      className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[var(--m3-primary)] via-[var(--m3-secondary)] to-[var(--m3-tertiary)] z-50 pointer-events-none will-change-transform"
      aria-hidden="true"
    />
  );
}

/**
 * Reusable scroll-triggered entrance choreography wrapper.
 */
export function ScrollReveal({
  children,
  direction = "up",
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  direction?: "up" | "left" | "right" | "scale";
  delay?: number;
  className?: string;
}) {
  const initial =
    direction === "left"
      ? { opacity: 0, x: -28 }
      : direction === "right"
        ? { opacity: 0, x: 28 }
        : direction === "scale"
          ? { opacity: 0, scale: 0.94 }
          : { opacity: 0, y: 24 };

  return (
    <motion.div
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.48,
        ease: [0.22, 1, 0.36, 1],
        delay,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Scroll-scrubbed SVG travel path divider that draws itself smoothly on GPU as you scroll.
 */
export function ScrollRouteDivider({ label }: { label: string }) {
  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-4 select-none overflow-hidden"
      aria-hidden="true"
    >
      <div className="relative flex-1 h-7 flex items-center">
        <svg viewBox="0 0 600 28" preserveAspectRatio="none" className="w-full h-7">
          <path
            d="M 8 14 Q 150 3, 300 14 T 592 14"
            fill="none"
            stroke="var(--m3-outline-variant)"
            strokeWidth="1.5"
            strokeDasharray="5 5"
            opacity={0.45}
          />
          <motion.path
            d="M 8 14 Q 150 3, 300 14 T 592 14"
            fill="none"
            stroke="var(--m3-primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <span className="w-6 h-6 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow-sm ml-2 shrink-0">
          <Navigation className="w-3 h-3 rotate-45" />
        </span>
      </div>
      <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] shrink-0">
        {label}
      </span>
    </div>
  );
}

/**
 * Zero-rerender cursor-tracking spotlight glow wrapper for flagship cards.
 */
export function SpotlightHoverCard({
  children,
  className = "",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      style={style}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--mx",
          `${((e.clientX - rect.left) / rect.width) * 100}%`
        );
        e.currentTarget.style.setProperty(
          "--my",
          `${((e.clientY - rect.top) / rect.height) * 100}%`
        );
      }}
      className={`group relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background:
            "radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), color-mix(in srgb, var(--m3-primary) 18%, transparent), transparent 70%)",
        }}
      />
      <div className="relative z-10 h-full flex flex-col justify-between">{children}</div>
    </motion.div>
  );
}

/**
 * Animated number counter that counts up when scrolled into view.
 */
export function AnimatedStatCounter({
  to,
  suffix = "",
  prefix = "",
}: {
  to: number;
  suffix?: string;
  prefix?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, to, {
      duration: 1.1,
      ease: "easeOut",
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, to]);

  return (
    <span ref={ref}>
      {prefix}
      {display.toLocaleString("en-IN")}
      {suffix}
    </span>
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
            <span
              key={`${char}-${cIdx}`}
              className={`inline-block cursor-default transition-transform duration-150 hover:-translate-y-1.5 hover:scale-110 hover:text-[var(--m3-primary)] ${
                cIdx % 2 === 0 ? "hover:-rotate-6" : "hover:rotate-6"
              }`}
            >
              {char}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

/**
 * Shared viewport-gated hook that smoothly tracks cursor direction as X/Y offsets.
 */
function useCursorOffset(
  ref: React.RefObject<Element | null>,
  maxDistance = 3.5
) {
  const inView = useInView(ref, { margin: "120px" });
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 260, damping: 22 });
  const y = useSpring(rawY, { stiffness: 260, damping: 22 });

  useEffect(() => {
    if (!inView) return;
    const handleMove = (e: MouseEvent) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(maxDistance, Math.hypot(dx, dy) / 60);
      rawX.set(Math.cos(angle) * dist);
      rawY.set(Math.sin(angle) * dist);
    };
    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, [inView, maxDistance, rawX, rawY, ref]);

  return { x, y };
}

/**
 * Shared viewport-gated hook that smoothly rotates an SVG element toward the cursor.
 */
function useCursorAngle(
  ref: React.RefObject<Element | null>,
  angleOffsetDeg = 90
) {
  const inView = useInView(ref, { margin: "120px" });
  const rawRotate = useMotionValue(0);
  const rotate = useSpring(rawRotate, { stiffness: 180, damping: 18 });

  useEffect(() => {
    if (!inView) return;
    const handleMove = (e: MouseEvent) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      const deg = (Math.atan2(dy, dx) * 180) / Math.PI + angleOffsetDeg;
      rawRotate.set(deg);
    };
    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, [angleOffsetDeg, inView, rawRotate, ref]);

  return rotate;
}

/**
 * Animated Sun character with mouse-tracking eyes & gentle rays (inspired by intraprenoer.de).
 */
export function TrackingSunBuddy({ className = "" }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { x: pupilX, y: pupilY } = useCursorOffset(svgRef, 3.8);

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      whileHover={{ scale: 1.08, rotate: 6 }}
      transition={{ type: "spring", stiffness: 300, damping: 16 }}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 96 96"
        className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-md"
        aria-label="Interactive Voyager Sun companion"
      >
        <g
          className="animate-voyager-orbit"
          style={{ transformOrigin: "48px 48px", animationDuration: "28s" }}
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
        </g>

        <circle cx="48" cy="48" r="27" fill="#FFDCBA" stroke="#7A5528" strokeWidth="2.5" />

        {/* Left & right eyes */}
        <circle cx="38" cy="44" r="5.5" fill="#FFFFFF" stroke="#191C1B" strokeWidth="1.5" />
        <circle cx="58" cy="44" r="5.5" fill="#FFFFFF" stroke="#191C1B" strokeWidth="1.5" />

        <motion.g style={{ x: pupilX, y: pupilY }}>
          <circle cx="38" cy="44" r="2.6" fill="#191C1B" />
          <circle cx="58" cy="44" r="2.6" fill="#191C1B" />
        </motion.g>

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
 * Vintage explorer compass whose needle points dynamically toward the cursor.
 */
export function TrackingCompassBuddy({ className = "" }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const needleRotate = useCursorAngle(svgRef, 90);

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      whileHover={{ scale: 1.08 }}
      transition={{ type: "spring", stiffness: 280, damping: 18 }}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 88 88"
        className="w-16 h-16 sm:w-18 sm:h-18 drop-shadow-sm"
        aria-label="Cursor-tracking Voyager Compass"
      >
        <circle
          cx="44"
          cy="44"
          r="34"
          fill="var(--m3-surface-lowest)"
          stroke="var(--m3-primary)"
          strokeWidth="3"
        />
        <circle
          cx="44"
          cy="44"
          r="28"
          fill="var(--m3-primary-container)"
          opacity="0.35"
          stroke="var(--m3-outline-variant)"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
        <text x="44" y="21" textAnchor="middle" fontSize="8" fontWeight="800" fill="var(--m3-primary)">
          N
        </text>
        <text x="44" y="72" textAnchor="middle" fontSize="7" fontWeight="700" fill="var(--m3-on-surface-variant)">
          S
        </text>
        <text x="19" y="47" textAnchor="middle" fontSize="7" fontWeight="700" fill="var(--m3-on-surface-variant)">
          W
        </text>
        <text x="69" y="47" textAnchor="middle" fontSize="7" fontWeight="700" fill="var(--m3-on-surface-variant)">
          E
        </text>
        <motion.g
          style={{
            rotate: needleRotate,
            transformOrigin: "44px 44px",
            transformBox: "view-box",
          }}
        >
          <polygon points="44,18 49,44 39,44" fill="var(--m3-primary)" />
          <polygon points="44,70 49,44 39,44" fill="var(--m3-secondary)" opacity="0.55" />
          <circle cx="44" cy="44" r="4.2" fill="var(--m3-surface-lowest)" stroke="var(--m3-primary)" strokeWidth="2" />
        </motion.g>
      </svg>
    </motion.div>
  );
}

/**
 * Cute travel camera mascot whose eyes & lens iris follow the cursor.
 */
export function TrackingCameraBuddy({ className = "" }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { x: eyeX, y: eyeY } = useCursorOffset(svgRef, 3.2);

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      whileHover={{ scale: 1.08, rotate: -4 }}
      transition={{ type: "spring", stiffness: 280, damping: 16 }}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 92 84"
        className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-sm"
        aria-label="Cursor-tracking Voyager Camera"
      >
        <rect x="24" y="10" width="22" height="10" rx="4" fill="var(--m3-secondary)" />
        <rect
          x="10"
          y="18"
          width="72"
          height="52"
          rx="14"
          fill="var(--m3-primary-container)"
          stroke="var(--m3-primary)"
          strokeWidth="2.5"
        />
        <circle cx="67" cy="29" r="3.5" fill="var(--m3-tertiary)" />
        {/* Camera Lens with iris tracking cursor */}
        <circle cx="46" cy="44" r="18" fill="var(--m3-surface-lowest)" stroke="var(--m3-primary)" strokeWidth="2.5" />
        <motion.g style={{ x: eyeX, y: eyeY }}>
          <circle cx="46" cy="44" r="10.5" fill="var(--m3-primary)" />
          <circle cx="46" cy="44" r="4.8" fill="var(--m3-on-primary-container)" />
          <circle cx="42.5" cy="40.5" r="2.2" fill="#FFFFFF" />
        </motion.g>
      </svg>
    </motion.div>
  );
}

/**
 * Paper-plane travel mascot that points and banks dynamically toward your cursor.
 */
export function TrackingPlaneBuddy({ className = "" }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const planeRotate = useCursorAngle(svgRef, 45);

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      whileHover={{ scale: 1.1 }}
      transition={{ type: "spring", stiffness: 300, damping: 16 }}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 88 88"
        className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-sm"
        aria-label="Cursor-tracking Paper Plane"
      >
        <circle
          cx="44"
          cy="44"
          r="34"
          fill="var(--m3-surface-container)"
          stroke="var(--m3-outline-variant)"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        <motion.g
          style={{
            rotate: planeRotate,
            transformOrigin: "44px 44px",
            transformBox: "view-box",
          }}
        >
          <polygon
            points="64,24 22,42 38,49 46,66"
            fill="var(--m3-primary)"
            stroke="var(--m3-on-primary)"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <polyline
            points="64,24 38,49 38,60 45,51"
            fill="var(--m3-primary-container)"
            stroke="var(--m3-on-primary)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </motion.g>
      </svg>
    </motion.div>
  );
}

/**
 * Playful explorer backpack buddy whose curious eyes follow the cursor.
 */
export function TrackingBackpackBuddy({ className = "" }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { x: pupilX, y: pupilY } = useCursorOffset(svgRef, 3.2);

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      whileHover={{ scale: 1.08, y: -3 }}
      transition={{ type: "spring", stiffness: 280, damping: 16 }}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 88 92"
        className="w-16 h-16 sm:w-18 sm:h-18 drop-shadow-sm"
        aria-label="Cursor-tracking Voyager Backpack"
      >
        {/* Top Handle */}
        <path
          d="M 34 18 C 34 9, 54 9, 54 18"
          fill="none"
          stroke="var(--m3-primary)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Main Bag */}
        <rect
          x="18"
          y="18"
          width="52"
          height="62"
          rx="18"
          fill="var(--m3-secondary-container)"
          stroke="var(--m3-primary)"
          strokeWidth="2.5"
        />
        {/* Front Pocket */}
        <rect
          x="26"
          y="50"
          width="36"
          height="22"
          rx="9"
          fill="var(--m3-primary-container)"
          stroke="var(--m3-primary)"
          strokeWidth="2"
        />
        <line x1="32" y1="57" x2="56" y2="57" stroke="var(--m3-primary)" strokeWidth="2" strokeLinecap="round" />
        {/* Eyes */}
        <circle cx="35" cy="36" r="5.5" fill="#FFFFFF" stroke="#191C1B" strokeWidth="1.5" />
        <circle cx="53" cy="36" r="5.5" fill="#FFFFFF" stroke="#191C1B" strokeWidth="1.5" />
        <motion.g style={{ x: pupilX, y: pupilY }}>
          <circle cx="35" cy="36" r="2.5" fill="#191C1B" />
          <circle cx="53" cy="36" r="2.5" fill="#191C1B" />
        </motion.g>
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

const TICKER_ITEMS = [
  { route: "Jaipur · Udaipur", badge: "5 Days", price: "₹2,000/day" },
  { route: "South + North Goa", badge: "4 Days", price: "₹2,200/day" },
  { route: "Leh · Nubra · Pangong", badge: "6 Days", price: "₹2,600/day" },
  { route: "Munnar · Alleppey", badge: "5 Days", price: "₹2,100/day" },
  { route: "Varanasi Sunrise Ghats", badge: "3 Days", price: "₹1,400/day" },
  { route: "Rishikesh · Tapovan", badge: "3 Days", price: "₹1,500/day" },
  { route: "Coorg · Mysuru", badge: "4 Days", price: "₹1,900/day" },
  { route: "Manali · Atal Tunnel", badge: "5 Days", price: "₹1,800/day" },
];

/** Smooth infinite horizontal route ticker directly under the Hero section. */
export function DestinationMarqueeTicker() {
  const doubled = [...TICKER_ITEMS, ...TICKER_ITEMS];
  return (
    <div className="relative overflow-hidden border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface-low)]/90 py-3 select-none">
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[var(--m3-surface-low)] to-transparent z-10" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[var(--m3-surface-low)] to-transparent z-10" />
      <div className="flex items-center gap-4 w-max animate-voyager-marquee hover:[animation-play-state:paused]">
        {doubled.map((item, idx) => (
          <Link
            key={`${item.route}-${idx}`}
            href={`/trips/new?destination=${encodeURIComponent(`${item.route.split("·")[0].trim()}, India`)}`}
            className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[var(--m3-surface-lowest)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] transition-colors shrink-0 shadow-xs"
          >
            <span className="w-2 h-2 rounded-full bg-[var(--m3-primary)]" />
            <span className="text-xs font-bold text-[var(--m3-on-surface)]">{item.route}</span>
            <span className="text-[11px] text-[var(--m3-on-surface-variant)]">· {item.badge}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]">
              {item.price}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/**
 * Interactive Spilling Photo Folder Collage (inspired by intraprenoer.de's Photo Wall / Folder Collage).
 */
export function TravelPostcardFolder() {
  const [isOpen, setIsOpen] = useState(true);
  const cards = CURATED_DESTINATIONS.slice(3, 8);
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
