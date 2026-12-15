"use client";

import React from "react";
import { motion } from "framer-motion";

export type ScribbleVariant = "underline" | "wavy" | "oval" | "highlight" | "spark";

interface ScribbleTextProps {
  children: React.ReactNode;
  variant?: ScribbleVariant;
  font?: "cursive" | "serif" | "sans";
  color?: string;
  strokeColor?: string;
  className?: string;
  tilt?: string;
}

/**
 * Reusable editorial mixed-font span with animated hand-drawn SVG scribble accents.
 */
export function ScribbleText({
  children,
  variant = "underline",
  font = "cursive",
  color = "text-[var(--m3-primary)]",
  strokeColor = "var(--m3-primary)",
  className = "",
  tilt = "",
}: ScribbleTextProps) {
  const fontClass =
    font === "cursive"
      ? "font-cursive text-[1.18em] font-bold tracking-normal"
      : font === "serif"
        ? "font-editorial-serif italic font-semibold tracking-normal"
        : "font-bold";

  return (
    <span className={`relative inline-block ${fontClass} ${color} ${tilt} ${className}`}>
      {variant === "highlight" && (
        <svg
          viewBox="0 0 200 44"
          preserveAspectRatio="none"
          className="absolute -inset-x-2 inset-y-0 w-[calc(100%+16px)] h-full pointer-events-none"
          aria-hidden="true"
        >
          <motion.path
            d="M 6 28 Q 98 18, 194 26"
            fill="none"
            stroke={strokeColor}
            strokeWidth="22"
            strokeLinecap="round"
            opacity={0.22}
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      )}

      <span className="relative z-10">{children}</span>

      {variant === "underline" && (
        <svg
          viewBox="0 0 220 22"
          preserveAspectRatio="none"
          className="absolute -bottom-1.5 left-0 w-full h-3.5 pointer-events-none"
          aria-hidden="true"
        >
          <motion.path
            d="M 4 11 Q 72 3, 145 10 T 216 7"
            fill="none"
            stroke={strokeColor}
            strokeWidth="3"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.path
            d="M 18 18 Q 100 13, 198 15"
            fill="none"
            stroke="var(--m3-tertiary)"
            strokeWidth="2"
            strokeLinecap="round"
            opacity={0.75}
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.15, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      )}

      {variant === "wavy" && (
        <svg
          viewBox="0 0 220 20"
          preserveAspectRatio="none"
          className="absolute -bottom-1.5 left-0 w-full h-3 pointer-events-none"
          aria-hidden="true"
        >
          <motion.path
            d="M 4 11 Q 22 3, 40 11 T 76 11 T 112 11 T 148 11 T 184 11 T 216 10"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.8"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      )}

      {variant === "oval" && (
        <svg
          viewBox="0 0 180 68"
          preserveAspectRatio="none"
          className="absolute -inset-x-3 -inset-y-1.5 w-[calc(100%+24px)] h-[calc(100%+12px)] pointer-events-none"
          aria-hidden="true"
        >
          <motion.path
            d="M 28 13 C 88 2, 166 10, 172 34 C 176 58, 96 66, 30 60 C 4 56, 4 20, 42 13"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      )}

      {variant === "spark" && (
        <svg
          viewBox="0 0 36 36"
          className="hidden sm:block absolute -top-3.5 -right-5 w-6 h-6 pointer-events-none"
          aria-hidden="true"
        >
          <motion.path
            d="M 10 22 L 14 8 M 18 24 L 28 14 M 22 28 L 32 26"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </svg>
      )}
    </span>
  );
}
