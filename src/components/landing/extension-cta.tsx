"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Puzzle, ShieldCheck, Zap } from "lucide-react";

export function ExtensionCta() {
  return (
    <section id="extension" className="px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5 }}
        className="glass-strong relative mx-auto max-w-3xl overflow-hidden rounded-3xl px-6 py-16 text-center"
      >
        <div className="mesh-gradient pointer-events-none absolute inset-0 -z-10 opacity-70" />
        <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-2xl bg-secondary">
          <Puzzle className="size-6" strokeWidth={1.5} />
        </div>
        <h2 className="mb-4 text-balance font-display text-4xl italic">
          Save without leaving the page
        </h2>
        <p className="mx-auto mb-8 max-w-lg text-muted-foreground">
          The Seen Chrome extension captures any product page — image, title, price,
          and store — with a single click, straight into your closet.
        </p>
        <div className="mb-8 flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Zap className="size-3.5 text-brand" /> Instant, no copy-paste
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-brand" /> Off until you say save
          </span>
        </div>
        <Button asChild size="lg">
          <Link href="/extension">Get the extension</Link>
        </Button>
      </motion.div>
    </section>
  );
}
