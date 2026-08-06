"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { fadeUp, staggerContainer } from "@/lib/motion";

const TESTIMONIALS = [
  {
    quote:
      "I used to have forty browser tabs open just to remember what I wanted to buy. Now I just save it and it's actually organized.",
    name: "Priya M.",
    role: "Personal stylist",
  },
  {
    quote:
      "The size matching alone is worth it. It flags when a brand runs small before I even add it to cart.",
    name: "Jordan K.",
    role: "Menswear enthusiast",
  },
  {
    quote:
      "Auto save being off by default is what got me to trust it. It only saves what I actually want, not everything I glance at.",
    name: "Sasha R.",
    role: "Thrift & resale seller",
  },
];

export function Testimonials() {
  return (
    <section className="border-y border-border bg-secondary/30 px-6 py-24">
      <div className="mx-auto mb-14 max-w-lg text-center">
        <h2 className="text-balance font-display text-4xl italic">Loved by closet people</h2>
      </div>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        className="mx-auto grid max-w-5xl gap-5 sm:grid-cols-3"
      >
        {TESTIMONIALS.map((t) => (
          <motion.figure key={t.name} variants={fadeUp} className="glass flex flex-col rounded-3xl p-6">
            <div className="mb-3 flex gap-0.5 text-brand">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="size-3.5 fill-current" />
              ))}
            </div>
            <blockquote className="flex-1 text-sm leading-relaxed text-foreground/90">
              “{t.quote}”
            </blockquote>
            <figcaption className="mt-5 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{t.name}</span> · {t.role}
            </figcaption>
          </motion.figure>
        ))}
      </motion.div>
    </section>
  );
}
