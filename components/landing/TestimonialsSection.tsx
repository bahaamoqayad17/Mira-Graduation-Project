"use client";

import { motion } from "framer-motion";
import { Star, Quote } from "lucide-react";
import { useTranslations } from "next-intl";
import Logo from "@/components/Logo";

const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const },
  },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15 },
  },
};

export default function TestimonialsSection() {
  const t = useTranslations("HomePage");
  const stats = [
    { value: "60%", label: t("testimonials.stats.noShows") },
    { value: "3hrs", label: t("testimonials.stats.saved") },
    { value: "98%", label: t("testimonials.stats.satisfaction") },
  ];
  const testimonials = [
    {
      quote: t("testimonials.items.sarah.quote"),
      author: t("testimonials.items.sarah.author"),
      role: t("testimonials.items.sarah.role"),
      rating: 5,
    },
    {
      quote: t("testimonials.items.marcus.quote"),
      author: t("testimonials.items.marcus.author"),
      role: t("testimonials.items.marcus.role"),
      rating: 5,
    },
    {
      quote: t("testimonials.items.emma.quote"),
      author: t("testimonials.items.emma.author"),
      role: t("testimonials.items.emma.role"),
      rating: 5,
    },
  ];

  return (
    <section className="py-24 md:py-32 bg-card/50 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-cyan/3 rounded-full blur-3xl -translate-x-1/2" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple/3 rounded-full blur-3xl translate-x-1/2" />

      <div className="container mx-auto px-6 relative">
        <motion.div
          className="text-center mb-16"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeInUp}
        >
          <motion.div
            className="flex justify-center mb-6"
            animate={{ scale: [1, 1.02, 1], opacity: [1, 0.95, 1] }}
            transition={{ duration: 6, ease: "easeInOut", repeat: Infinity }}
          >
            <Logo size={56} />
          </motion.div>

          <h2 className="text-headline text-foreground mb-4">
            {t("testimonials.headingPrefix")}{" "}
            <span className="gradient-text">
              {t("testimonials.headingHighlight")}
            </span>
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            {t("testimonials.description")}
          </p>
        </motion.div>

        <motion.div
          className="grid grid-cols-3 gap-6 max-w-2xl mx-auto mb-16"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={staggerContainer}
        >
          {stats.map((stat, index) => (
            <motion.div key={index} className="text-center" variants={fadeInUp}>
              <p className="text-3xl md:text-4xl font-medium gradient-text mb-1">
                {stat.value}
              </p>
              <p className="text-xs md:text-sm text-muted-foreground">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={staggerContainer}
        >
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              variants={fadeInUp}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="group p-6 rounded-2xl bg-background border border-border/50 hover:border-border transition-all duration-300 shadow-ambient relative"
            >
              <div className="absolute top-4 right-4 opacity-10">
                <Quote className="w-8 h-8 text-primary" />
              </div>

              <div className="flex gap-0.5 mb-4">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star
                    key={i}
                    className="w-4 h-4 fill-yellow-500 text-yellow-500"
                  />
                ))}
              </div>

              <p className="text-sm text-foreground leading-relaxed mb-6">
                &quot;{testimonial.quote}&quot;
              </p>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan/20 to-purple/20 flex items-center justify-center">
                  <span className="text-sm font-medium gradient-text">
                    {testimonial.author
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {testimonial.author}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {testimonial.role}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
