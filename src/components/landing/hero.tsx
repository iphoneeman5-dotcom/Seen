"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

const IMAGES = [
  "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600",
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600",
  "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=600",
  "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600",
  "https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?w=600",
  "https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=600",
];

export function Hero() {
  return (
    <section className="relative overflow-hidden px-6 pt-40 pb-24">
      <div className="mx-auto max-w-3xl text-center">
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6 text-xs font-medium tracking-widest text-muted-foreground uppercase"
        >
          Your personal fashion memory
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="text-balance font-display text-5xl leading-[1.05] italic sm:text-7xl"
        >
          One closet.
          <br />
          Every device.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mx-auto mt-6 max-w-xl text-balance text-lg text-muted-foreground"
        >
          Save clothing from TikTok, Instagram, Pinterest, Safari, Chrome, or your
          camera. Seen organizes it all into one searchable wardrobe, automatically.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-10 flex items-center justify-center gap-3"
        >
          <Button asChild size="lg">
            <Link href="/signup">
              Start your closet
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="#how-it-works">See how it works</Link>
          </Button>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto mt-20 grid max-w-5xl grid-cols-3 gap-3 sm:grid-cols-6"
      >
        {IMAGES.map((src, i) => (
          <div
            key={src}
            className="aspect-[3/4] overflow-hidden rounded-2xl bg-muted"
            style={{ transform: `translateY(${i % 2 === 0 ? "0" : "24px"})` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
          </div>
        ))}
      </motion.div>
    </section>
  );
}
