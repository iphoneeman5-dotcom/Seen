"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Everything you need to start one real closet.",
    cta: "Start free",
    href: "/signup",
    featured: false,
    features: [
      "Unlimited saved items",
      "AI brand, color & category detection",
      "3 collections",
      "Keyword search",
      "Chrome extension",
    ],
  },
  {
    name: "Seen Pro",
    price: "$9",
    period: "/ month",
    description: "For anyone who saves constantly and wants it all automated.",
    cta: "Start 14-day trial",
    href: "/signup?plan=pro",
    featured: true,
    features: [
      "Everything in Free",
      "Unlimited collections",
      "Smart Auto Save with custom rules",
      "Semantic + natural-language search",
      "AI outfit builder",
      "Price & stock tracking with alerts",
      "Priority AI processing",
    ],
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="mx-auto max-w-5xl px-6 py-24">
      <div className="mx-auto mb-14 max-w-lg text-center">
        <h2 className="text-balance font-display text-4xl italic">Simple pricing</h2>
        <p className="mt-3 text-sm text-muted-foreground">
          Start free. Upgrade when you want Seen to do more of the work for you.
        </p>
      </div>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        className="mx-auto grid max-w-3xl gap-5 sm:grid-cols-2"
      >
        {PLANS.map((plan) => (
          <motion.div
            key={plan.name}
            variants={fadeUp}
            className={cn(
              "relative flex flex-col rounded-3xl p-7",
              plan.featured ? "glass-strong ring-1 ring-brand/40" : "glass"
            )}
          >
            {plan.featured && (
              <Badge variant="brand" className="absolute -top-3 left-7">
                Most popular
              </Badge>
            )}
            <h3 className="font-medium">{plan.name}</h3>
            <div className="mt-2 mb-1 flex items-baseline gap-1">
              <span className="font-display text-4xl italic">{plan.price}</span>
              <span className="text-sm text-muted-foreground">{plan.period}</span>
            </div>
            <p className="mb-6 text-sm text-muted-foreground">{plan.description}</p>
            <ul className="mb-7 flex-1 space-y-2.5">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-brand" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Button asChild size="lg" variant={plan.featured ? "brand" : "outline"} className="w-full">
              <Link href={plan.href}>{plan.cta}</Link>
            </Button>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
