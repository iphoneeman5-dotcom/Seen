"use client";

import { motion } from "framer-motion";
import { Sparkles, Search, LayoutGrid, ShieldCheck } from "lucide-react";

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI that actually looks",
    description:
      "Every save is analyzed automatically — brand, category, color, material, and an estimated price, no manual tagging.",
  },
  {
    icon: LayoutGrid,
    title: "A wardrobe you can browse",
    description:
      "A beautiful masonry grid of everything you've ever saved. Collections, favorites, and drag-and-drop, built in.",
  },
  {
    icon: Search,
    title: "Search that understands style",
    description:
      "Find “that beige coat from last fall” with semantic search, or filter precisely by brand, color, and category.",
  },
  {
    icon: ShieldCheck,
    title: "Yours, and only yours",
    description:
      "Row-level security on every table. Your closet is private by default — nothing is shared unless you choose to.",
  },
];

export function Features() {
  return (
    <section id="features" className="mx-auto max-w-5xl px-6 py-24">
      <div className="mx-auto mb-16 max-w-lg text-center">
        <h2 className="text-balance font-display text-4xl italic">
          Fashion inspiration, finally organized
        </h2>
      </div>
      <div className="grid gap-10 sm:grid-cols-2">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5, delay: i * 0.05 }}
            className="flex gap-4"
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary">
              <f.icon className="size-4.5" strokeWidth={1.5} />
            </div>
            <div>
              <h3 className="mb-1.5 font-medium">{f.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{f.description}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
