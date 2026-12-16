"use client";

import React from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

const FLIGHT_PATH_D = "M 16 86 Q 115 18, 212 58 T 404 26";

/**
 * Smooth entrance stage for screen content across routes.
 */
export function MotionPageStage({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Interactive 3D perspective card tilt wrapper with glossy hover sheen (zero re-render).
 */
export function MotionTilt3DCard({
  children,
  className = "",
  maxTilt = 6,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(rawX, { stiffness: 240, damping: 22 });
  const rotateY = useSpring(rawY, { stiffness: 240, damping: 22 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawY.set(px * maxTilt * 2);
    rawX.set(-py * maxTilt * 2);
    e.currentTarget.style.setProperty("--tx", `${(px + 0.5) * 100}%`);
    e.currentTarget.style.setProperty("--ty", `${(py + 0.5) * 100}%`);
  };

  const resetTilt = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div style={{ perspective: 950 }} className={className}>
      <motion.div
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        whileTap={{ scale: 0.99 }}
        className="group relative h-full"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background:
              "radial-gradient(380px circle at var(--tx, 50%) var(--ty, 50%), color-mix(in srgb, var(--m3-primary-container) 22%, transparent), transparent 65%)",
          }}
        />
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Staggered grid wrapper triggering smooth card choreography once on view.
 */
export function MotionStaggerGrid({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.06 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.055,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Individual animated card item inside a MotionStaggerGrid.
 */
export function MotionStaggerItem({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 16, scale: 0.98 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Ambient vector travel-route arc SVG with a live airplane gliding smoothly along the route curve.
 */
export function MotionFlightArcBanner({
  className = "",
  strokeColor = "var(--m3-primary)",
  nodeColor = "var(--m3-primary-container)",
  showMovingPlane = true,
}: {
  className?: string;
  strokeColor?: string;
  nodeColor?: string;
  showMovingPlane?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 420 110"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <motion.path
        d={FLIGHT_PATH_D}
        stroke={strokeColor}
        strokeOpacity="0.45"
        strokeWidth="2.5"
        strokeDasharray="6 6"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d={FLIGHT_PATH_D}
        stroke={nodeColor}
        strokeWidth="2"
        strokeOpacity="0.85"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.5, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Waypoint nodes */}
      {[
        { cx: 16, cy: 86, delay: 0.15 },
        { cx: 212, cy: 58, delay: 0.55 },
        { cx: 404, cy: 26, delay: 0.95 },
      ].map((pt, i) => (
        <motion.g
          key={i}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 280, damping: 18, delay: pt.delay }}
          style={{ transformOrigin: `${pt.cx}px ${pt.cy}px` }}
        >
          <circle cx={pt.cx} cy={pt.cy} r="7.5" fill={strokeColor} opacity="0.24" />
          <circle cx={pt.cx} cy={pt.cy} r="4" fill={nodeColor} stroke={strokeColor} strokeWidth="2" />
        </motion.g>
      ))}

      {/* Live vector airplane flying smoothly along Bezier arc */}
      {showMovingPlane && (
        <g>
          <animateMotion dur="6.8s" repeatCount="indefinite" rotate="auto" path={FLIGHT_PATH_D} />
          <circle r="8" fill={strokeColor} opacity="0.22" />
          <polygon
            points="10,0 -6,-6 -3,0 -6,6"
            fill={nodeColor}
            stroke={strokeColor}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
}

/**
 * Drifting topographic contours, sky clouds & ambient route motion backdrop (pure GPU transforms).
 */
export function MotionSkyBackdrop({
  className = "",
  density = "normal",
}: {
  className?: string;
  density?: "subtle" | "normal";
}) {
  const opacityClass = density === "subtle" ? "opacity-45" : "opacity-70";
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${opacityClass} ${className}`}
    >
      {/* Drifting soft clouds */}
      <svg
        viewBox="0 0 220 90"
        className="animate-voyager-drift-slow absolute top-4 left-[6%] w-40 sm:w-56 text-[var(--m3-primary)] opacity-[0.09]"
        fill="currentColor"
      >
        <path d="M46 68h118c16 0 28-11 28-25 0-13-10-23-23-25-4-11-15-18-28-18-13 0-24 7-29 18-5-3-11-5-18-5-16 0-29 12-30 27-11 1-19 10-19 21 0 11 9 17 21 17z" />
      </svg>

      <svg
        viewBox="0 0 220 90"
        className="animate-voyager-drift-reverse absolute bottom-6 right-[8%] w-44 sm:w-64 text-[var(--m3-secondary)] opacity-[0.09]"
        fill="currentColor"
      >
        <path d="M42 66h128c14 0 24-10 24-22s-10-22-24-22c-3 0-6 0-8 1C156 10 142 2 126 2c-18 0-33 11-37 26-4-2-9-3-14-3-16 0-29 12-29 27 0 8 6 14 14 14z" />
      </svg>

      {/* Topographic terrain wave curves */}
      <svg
        viewBox="0 0 1200 240"
        preserveAspectRatio="none"
        className="animate-voyager-drift-slow absolute bottom-0 inset-x-0 w-[108%] -left-[4%] h-28 sm:h-40 text-[var(--m3-primary)] opacity-[0.12]"
        fill="none"
      >
        <path
          d="M0 175 Q 180 110, 360 165 T 740 145 T 1200 170"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeDasharray="6 6"
        />
        <path
          d="M0 205 Q 240 140, 480 190 T 920 165 T 1200 200"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      </svg>
    </div>
  );
}

/**
 * Full-width scenic kinetic transit strip with animated train & flying plane silhouette.
 */
export function MotionScenicTransitStrip({ className = "" }: { className?: string }) {
  const roadCurve = "M 0 46 Q 220 18, 460 44 T 940 36 T 1200 46";
  return (
    <div
      aria-hidden="true"
      className={`relative w-full h-14 sm:h-16 overflow-hidden border-y border-[var(--m3-outline-variant)]/70 bg-[var(--m3-surface-low)]/70 select-none ${className}`}
    >
      <svg
        viewBox="0 0 1200 64"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
      >
        <path
          d={roadCurve}
          stroke="var(--m3-outline-variant)"
          strokeWidth="2"
          strokeDasharray="8 6"
        />
        <path
          d="M 0 56 Q 300 32, 620 52 T 1200 44"
          stroke="var(--m3-primary)"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
        {/* Gliding high-speed train capsule */}
        <g>
          <animateMotion dur="14s" repeatCount="indefinite" rotate="auto" path={roadCurve} />
          <rect
            x="-16"
            y="-5"
            width="32"
            height="10"
            rx="5"
            fill="var(--m3-primary)"
          />
          <circle cx="8" cy="0" r="2.2" fill="var(--m3-primary-container)" />
        </g>
        {/* Flying upper jet plane */}
        <g>
          <animateMotion
            dur="11s"
            begin="2s"
            repeatCount="indefinite"
            rotate="auto"
            path="M -40 24 Q 320 4, 660 22 T 1240 16"
          />
          <polygon
            points="10,0 -7,-6 -4,0 -7,6"
            fill="var(--m3-secondary)"
          />
        </g>
      </svg>
    </div>
  );
}

/**
 * Orbital radar & compass rings motion graphic for empty states, passport & telemetry cards.
 */
export function MotionOrbitalBeacon({
  children,
  className = "",
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <motion.span
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
        className="absolute inset-0 rounded-full border border-dashed border-[var(--m3-primary)]/45"
      />
      <motion.span
        aria-hidden="true"
        animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.12, 0.35] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -inset-2 rounded-full bg-[var(--m3-primary)]/15"
      />
      <div className="relative z-10 flex items-center justify-center">{children}</div>
    </div>
  );
}

/**
 * Dual orbital compass rings & drifting telemetry stars framing Hero showcase cards.
 */
export function MotionHeroOrbitDecor({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute -inset-4 sm:-inset-6 select-none ${className}`}
    >
      <motion.svg
        viewBox="0 0 360 360"
        className="w-full h-full opacity-55"
        fill="none"
        animate={{ rotate: 360 }}
        transition={{ duration: 46, repeat: Infinity, ease: "linear" }}
      >
        <circle
          cx="180"
          cy="180"
          r="168"
          stroke="var(--m3-primary)"
          strokeOpacity="0.24"
          strokeWidth="1.5"
          strokeDasharray="8 10"
        />
        <circle cx="180" cy="12" r="4.5" fill="var(--m3-primary)" opacity="0.65" />
        <circle cx="348" cy="180" r="3.5" fill="var(--m3-secondary)" opacity="0.65" />
      </motion.svg>
      <motion.svg
        viewBox="0 0 360 360"
        className="absolute inset-0 w-full h-full opacity-40"
        fill="none"
        animate={{ rotate: -360 }}
        transition={{ duration: 34, repeat: Infinity, ease: "linear" }}
      >
        <circle
          cx="180"
          cy="180"
          r="142"
          stroke="var(--m3-tertiary)"
          strokeOpacity="0.26"
          strokeWidth="1.2"
          strokeDasharray="4 14"
        />
        <circle cx="38" cy="180" r="4" fill="var(--m3-tertiary)" opacity="0.7" />
      </motion.svg>
    </div>
  );
}
