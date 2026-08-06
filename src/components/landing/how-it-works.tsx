"use client";

import { motion } from "framer-motion";
import { Camera, Sparkles, Search } from "lucide-react";
import { fadeUp, staggerContainer } from "@/lib/motion";

const STEPS = [
  {
    step: "01",
    icon: Camera,
    title: "Save from anywhere",
    description:
      "TikTok, Instagram, Pinterest, a screenshot, or a photo you took in a store — capture it in one tap.",
  },
  {
    step: "02",
    icon: Sparkles,
    title: "Seen reads it for you",
    description:
      "Our AI detects the brand, category, color, material, and estimated price, and files it automatically.",
  },
  {
    step: "03",
    icon: Search,
    title: "Find it again, instantly",
    description:
      "Search by how it looks, what it's called, or just scroll your closet — it syncs across every device.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="px-6 py-24">
      <div className="mx-auto mb-14 max-w-lg text-center">
        <h2 className="text-balance font-display text-4xl italic">How it works</h2>
      </div>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        className="mx-auto grid max-w-5xl gap-5 sm:grid-cols-3"
      >
        {STEPS.map((s) => (
          <motion.div
            key={s.step}
            variants={fadeUp}
            className="glass relative rounded-3xl p-7"
          >
            <span className="font-display text-4xl italic text-muted-foreground/60">{s.step}</span>
            <div className="mt-5 mb-4 flex size-10 items-center justify-center rounded-full bg-secondary">
              <s.icon className="size-4.5" strokeWidth={1.5} />
            </div>
            <h3 className="mb-2 text-lg font-medium">{s.title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{s.description}</p>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
