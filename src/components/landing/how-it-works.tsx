"use client";

import { motion } from "framer-motion";

const STEPS = [
  {
    step: "01",
    title: "Save from anywhere",
    description:
      "TikTok, Instagram, Pinterest, a screenshot, or a photo you took in a store — capture it in one tap.",
  },
  {
    step: "02",
    title: "Seen reads it for you",
    description:
      "Our AI detects the brand, category, color, material, and estimated price, and files it automatically.",
  },
  {
    step: "03",
    title: "Find it again, instantly",
    description:
      "Search by how it looks, what it's called, or just scroll your closet — it syncs across every device.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-y border-border bg-secondary/40 px-6 py-24">
      <div className="mx-auto grid max-w-5xl gap-12 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <motion.div
            key={s.step}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5, delay: i * 0.08 }}
          >
            <span className="font-display text-3xl italic text-muted-foreground">{s.step}</span>
            <h3 className="mt-4 mb-2 text-lg font-medium">{s.title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{s.description}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
