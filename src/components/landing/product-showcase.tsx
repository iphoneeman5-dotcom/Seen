"use client";

import { motion } from "framer-motion";
import { Check, Sparkles, LayoutGrid, Search as SearchIcon, Heart, Bookmark } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { fadeUp, staggerContainer } from "@/lib/motion";

const CLOSET_IMAGES = [
  { src: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500", brand: "Aritzia", price: "$328" },
  { src: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500", brand: "Nike", price: "$110" },
  { src: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=500", brand: "Ganni", price: "$245" },
  { src: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500", brand: "Carhartt WIP", price: "$198" },
  { src: "https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?w=500", brand: "COS", price: "$140" },
  { src: "https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=500", brand: "Levi's", price: "$98" },
];

export function ProductShowcase() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-10">
      <Tabs defaultValue="detect" className="flex flex-col items-center">
        <TabsList>
          <TabsTrigger value="detect">Save from anywhere</TabsTrigger>
          <TabsTrigger value="closet">Your closet, instantly</TabsTrigger>
        </TabsList>

        <TabsContent value="detect" className="w-full">
          <DetectDemo />
        </TabsContent>
        <TabsContent value="closet" className="w-full">
          <ClosetDemo />
        </TabsContent>
      </Tabs>
    </section>
  );
}

function DetectDemo() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="glass-strong relative mx-auto mt-2 grid max-w-4xl gap-0 overflow-hidden rounded-3xl sm:grid-cols-5"
    >
      {/* Mock product page */}
      <div className="relative col-span-3 aspect-[4/3] overflow-hidden bg-muted sm:aspect-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://images.unsplash.com/photo-1551028719-00167b16eac5?w=900"
          alt="A wool coat on a retailer's product page"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-5 text-white">
          <p className="text-xs tracking-widest text-white/70 uppercase">Aritzia</p>
          <p className="mt-0.5 text-lg font-medium">Oversized Wool Coat</p>
          <p className="text-sm text-white/80">$328.00</p>
        </div>

        {/* floating capture button — the Seen Vision affordance */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.4, type: "spring", stiffness: 260, damping: 22 }}
          className="glass absolute top-4 right-4 flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium"
        >
          <span className="relative flex size-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-brand" />
          </span>
          Seen detected this item
        </motion.div>
      </div>

      {/* Extracted-fields panel */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="col-span-2 flex flex-col justify-center gap-3 p-6"
      >
        <motion.p variants={fadeUp} className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
          Extracted automatically
        </motion.p>

        <motion.div variants={fadeUp} className="flex items-center justify-between rounded-xl bg-secondary/60 px-3.5 py-2.5">
          <span className="text-sm text-muted-foreground">Brand</span>
          <span className="flex items-center gap-1.5 text-sm font-medium">
            Aritzia <Badge variant="success" className="text-[10px]"><Check className="size-2.5" /> Site</Badge>
          </span>
        </motion.div>
        <motion.div variants={fadeUp} className="flex items-center justify-between rounded-xl bg-secondary/60 px-3.5 py-2.5">
          <span className="text-sm text-muted-foreground">Price</span>
          <span className="flex items-center gap-1.5 text-sm font-medium">
            $328.00 <Badge variant="success" className="text-[10px]"><Check className="size-2.5" /> Site</Badge>
          </span>
        </motion.div>
        <motion.div variants={fadeUp} className="flex items-center justify-between rounded-xl bg-secondary/60 px-3.5 py-2.5">
          <span className="text-sm text-muted-foreground">Material</span>
          <span className="flex items-center gap-1.5 text-sm font-medium">
            Wool blend <Badge variant="glass" className="text-[10px]"><Sparkles className="size-2.5" /> AI</Badge>
          </span>
        </motion.div>
        <motion.div variants={fadeUp} className="flex items-center justify-between rounded-xl bg-secondary/60 px-3.5 py-2.5">
          <span className="text-sm text-muted-foreground">Fits you</span>
          <span className="flex items-center gap-1.5 text-sm font-medium">
            Size M <Badge variant="glass" className="text-[10px]"><Sparkles className="size-2.5" /> 94%</Badge>
          </span>
        </motion.div>

        <motion.p variants={fadeUp} className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Facts pulled straight from the retailer are always labeled{" "}
          <span className="font-medium text-foreground">Site</span> — anything Seen estimates is labeled{" "}
          <span className="font-medium text-foreground">AI</span>, never blended together.
        </motion.p>
      </motion.div>
    </motion.div>
  );
}

function ClosetDemo() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="glass-strong mx-auto mt-2 flex max-w-4xl overflow-hidden rounded-3xl"
    >
      {/* sidebar */}
      <div className="hidden w-44 shrink-0 flex-col gap-1 border-r border-border/60 p-4 sm:flex">
        {[
          { icon: LayoutGrid, label: "Closet", active: true },
          { icon: Bookmark, label: "Collections" },
          { icon: Heart, label: "Favorites" },
          { icon: SearchIcon, label: "Search" },
        ].map((item) => (
          <div
            key={item.label}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm ${
              item.active ? "bg-secondary font-medium" : "text-muted-foreground"
            }`}
          >
            <item.icon className="size-4" strokeWidth={1.5} />
            {item.label}
          </div>
        ))}
      </div>

      {/* grid */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid flex-1 grid-cols-3 gap-3 p-5"
      >
        {CLOSET_IMAGES.map((item) => (
          <motion.div
            key={item.brand}
            variants={fadeUp}
            whileHover={{ y: -3 }}
            className="group relative aspect-[3/4] overflow-hidden rounded-xl bg-muted"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.src} alt="" className="h-full w-full object-cover" loading="lazy" />
            <div className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-black/75 to-transparent p-2.5 text-white opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
              <p className="text-[11px] font-medium">{item.brand}</p>
              <p className="text-[10px] text-white/80">{item.price}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}
