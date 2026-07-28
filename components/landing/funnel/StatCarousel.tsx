"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { useLocale } from "next-intl";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { FOCUSED_IN_VIEW } from "./shared";
import type { CarouselStat } from "./types";

export default function StatCarousel({
  stats,
  label,
  centered = false,
}: {
  stats: CarouselStat[];
  label?: string;
  centered?: boolean;
}) {
  const locale = useLocale();
  const isRtl = locale === "ar";
  const carouselRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(carouselRef, FOCUSED_IN_VIEW);
  const [api, setApi] = useState<CarouselApi>();
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!api) return;

    const updateActiveIndex = () => {
      setActiveIndex(api.selectedScrollSnap());
    };

    updateActiveIndex();
    api.on("select", updateActiveIndex);
    api.on("reInit", updateActiveIndex);

    return () => {
      api.off("select", updateActiveIndex);
    };
  }, [api]);

  useEffect(() => {
    if (!api || !isInView || stats.length <= 1) return;

    const interval = window.setInterval(() => {
      api.scrollNext();
    }, 6200);

    return () => window.clearInterval(interval);
  }, [api, isInView, stats.length]);

  return (
    <div ref={carouselRef} className="space-y-4 py-12">
      {label ? (
        <p
          className={`text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground ${
            centered ? "text-center" : ""
          }`}
        >
          {label}
        </p>
      ) : null}
      <Carousel
        dir="ltr"
        setApi={setApi}
        opts={{
          loop: stats.length > 1,
          align: "start",
          dragFree: false,
        }}
        className="w-full"
      >
        <CarouselContent className="-ml-3">
          {stats.map((stat, index) => (
            <CarouselItem
              key={`${stat.value}-${stat.label}-${index}`}
              className="pl-3 md:basis-1/2"
            >
              <motion.div
                dir={isRtl ? "rtl" : "ltr"}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.35 }}
                className="h-full rounded-lg border border-border/70 bg-card/75 p-5 shadow-lg shadow-primary/5 backdrop-blur"
              >
                <p
                  className={`text-[2rem] font-semibold tracking-tight text-foreground sm:text-[2.2rem] ${
                    isRtl ? "text-right" : ""
                  }`}
                >
                  {stat.value}
                </p>
                <p
                  className={`mt-2 text-base leading-relaxed text-muted-foreground sm:text-[1.05rem] ${
                    isRtl ? "text-right" : ""
                  }`}
                >
                  {stat.label}
                </p>
              </motion.div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {stats.length > 1 ? (
        <div className="flex justify-center gap-2">
          {stats.map((stat, index) => (
            <button
              key={`${stat.value}-dot-${index}`}
              type="button"
              aria-label={`Go to stat ${index + 1}`}
              onClick={() => api?.scrollTo(index)}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                activeIndex === index
                  ? "w-7 bg-primary"
                  : "w-2.5 bg-border/80 hover:bg-border"
              }`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
