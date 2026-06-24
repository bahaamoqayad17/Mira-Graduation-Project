"use client";

import { motion } from "framer-motion";

interface LogoProps {
  size?: number;
  className?: string;
}

export default function Logo({ size = 64, className = "" }: LogoProps) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <motion.div
        className="absolute rounded-full"
        style={{
          width: size * 1.25,
          height: size * 1.25,
          filter: "blur(10px)",
          background:
            "radial-gradient(circle at 34% 30%, hsl(var(--cyan) / 0.45), hsl(var(--purple) / 0.28) 48%, transparent 78%)",
        }}
        animate={{
          opacity: [0.55, 0.8, 0.55],
          scale: [0.98, 1.06, 0.98],
        }}
        transition={{
          duration: 3.5,
          ease: "easeInOut",
          repeat: Infinity,
        }}
      />

      <motion.div
        className="rounded-full"
        style={{
          width: size,
          height: size,
          filter: "blur(0.2px)",
          background:
            "radial-gradient(circle at 32% 28%, hsl(var(--cyan)) 0%, hsl(var(--purple) / 0.9) 62%, transparent 100%)",
        }}
        animate={{
          opacity: [0.9, 1, 0.9],
          scale: [1, 1.03, 1],
        }}
        transition={{
          duration: 3.5,
          ease: "easeInOut",
          repeat: Infinity,
        }}
      />
    </div>
  );
}
