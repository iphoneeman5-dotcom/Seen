"use client";

import { motion } from "framer-motion";
import { Sparkles, Search, LayoutGrid, ShieldCheck, BellRing, Shirt } from "lucide-react";
import { fadeUp, staggerContainer, hoverLift } from "@/lib/motion";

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
    icon: BellRing,
    title: "Never miss a restock",
    description:
      "Follow anything you've saved and Seen watches the price and stock for you — a notification the moment it changes.",
  },
  {
    icon: Shirt,
    title: "Outfits, generated for you",
    description:
      "Ask for a look — “old money”, “date night”, “rainy commute” — and Seen builds it from pieces already in your closet.",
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
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {FEATURES.map((f) => (
          <motion.div
            key={f.title}
            variants={fadeUp}
            {...hoverLift}
            className="glass rounded-3xl p-6"
          >
            <div className="mb-4 flex size-10 items-center justify-center rounded-full bg-secondary">
              <f.icon className="size-4.5" strokeWidth={1.5} />
            </div>
            <h3 className="mb-1.5 font-medium">{f.title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{f.description}</p>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
