"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp } from "lucide-react";

export default function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener("scroll", toggleVisibility);

    return () => {
      window.removeEventListener("scroll", toggleVisibility);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.5, y: 20 }}
          transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
          className="fixed bottom-8 right-8 z-50"
        >
          <motion.button
            onClick={scrollToTop}
            className="group relative h-14 w-14 rounded-full overflow-hidden"
            aria-label="Scroll to top"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
          >
            {/* Glow effect */}
            <motion.div
              className="absolute inset-0 rounded-full blur-xl"
              style={{
                background:
                  "linear-gradient(135deg, hsl(var(--cyan)) 0%, hsl(var(--purple)) 100%)",
              }}
              animate={{
                opacity: [0.4, 0.7, 0.4],
                scale: [1, 1.2, 1],
              }}
              transition={{
                duration: 2,
                ease: "easeInOut",
                repeat: Infinity,
              }}
            />

            {/* Main gradient button */}
            <motion.div
              className="relative h-full w-full rounded-full flex items-center justify-center"
              style={{
                background:
                  "linear-gradient(135deg, hsl(var(--cyan)) 0%, hsl(var(--purple)) 100%)",
                boxShadow:
                  "0 4px 20px -5px hsl(var(--cyan) / 0.4), 0 8px 30px -10px hsl(var(--purple) / 0.3)",
              }}
              animate={{
                boxShadow: [
                  "0 4px 20px -5px hsl(var(--cyan) / 0.4), 0 8px 30px -10px hsl(var(--purple) / 0.3)",
                  "0 6px 30px -5px hsl(var(--cyan) / 0.6), 0 12px 40px -10px hsl(var(--purple) / 0.5)",
                  "0 4px 20px -5px hsl(var(--cyan) / 0.4), 0 8px 30px -10px hsl(var(--purple) / 0.3)",
                ],
              }}
              transition={{
                duration: 2,
                ease: "easeInOut",
                repeat: Infinity,
              }}
            >
              {/* Icon with animation */}
              <motion.div
                animate={{
                  y: [0, -2, 0],
                }}
                transition={{
                  duration: 1.5,
                  ease: "easeInOut",
                  repeat: Infinity,
                }}
              >
                <ArrowUp className="h-5 w-5 text-white relative z-10" />
              </motion.div>

              {/* Shine effect on hover */}
              <motion.div
                className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                  background:
                    "linear-gradient(135deg, transparent 0%, rgba(255, 255, 255, 0.2) 50%, transparent 100%)",
                }}
                initial={{ x: "-100%" }}
                whileHover={{ x: "100%" }}
                transition={{ duration: 0.6 }}
              />
            </motion.div>
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
