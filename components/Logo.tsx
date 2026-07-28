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
          width: size * 1.7,
          height: size * 1.7,
          filter: "blur(18px)",
          background:
            "radial-gradient(circle at 30% 26%, hsl(var(--cyan) / 0.58) 0%, hsl(var(--purple) / 0.44) 44%, hsl(var(--primary) / 0.18) 66%, transparent 82%)",
        }}
        animate={{
          opacity: [0.62, 0.92, 0.62],
          scale: [0.96, 1.08, 0.96],
        }}
        transition={{
          duration: 3.5,
          ease: "easeInOut",
          repeat: Infinity,
        }}
      />

      <motion.div
        className="absolute rounded-full"
        style={{
          width: size * 1.22,
          height: size * 1.22,
          background:
            "radial-gradient(circle at 38% 34%, rgba(255,255,255,0.34), rgba(255,255,255,0.08) 38%, transparent 68%)",
          filter: "blur(2px)",
        }}
        animate={{
          opacity: [0.5, 0.72, 0.5],
          scale: [0.98, 1.03, 0.98],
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
          boxShadow:
            "0 0 0 1px rgba(255,255,255,0.08), 0 10px 28px rgba(30, 184, 219, 0.18), 0 16px 40px rgba(135, 92, 246, 0.16)",
          background:
            "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.55) 0%, hsl(var(--cyan)) 18%, hsl(var(--purple) / 0.96) 62%, rgba(36,18,64,0.92) 100%)",
        }}
        animate={{
          opacity: [0.94, 1, 0.94],
          scale: [1, 1.035, 1],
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
