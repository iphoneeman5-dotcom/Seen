"use client";

import { motion } from "framer-motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const FAQS = [
  {
    q: "Does Seen post anything, or save things automatically without me knowing?",
    a: "No. Auto Save is off by default. You have to turn it on and configure it — by category, brand, budget, or site — before Seen will ever save something without you tapping save yourself. You'll always know exactly what triggered a save.",
  },
  {
    q: "How accurate is the AI detection?",
    a: "Anything that comes straight from the retailer's page — price, available sizes, SKU — is pulled directly and labeled as fact. Anything Seen infers, like material or style tags, is clearly labeled as an AI estimate with a confidence score, and the two are never blended together.",
  },
  {
    q: "Which platforms does Seen work with?",
    a: "TikTok, Instagram, Pinterest, and most major retailers including Zara, Uniqlo, H&M, ASOS, SSENSE, Grailed, GOAT, StockX, Farfetch, Amazon, and eBay — through the Chrome extension, or by saving a screenshot or photo directly in the app.",
  },
  {
    q: "Can I use Seen without installing the extension?",
    a: "Yes. You can save anything by uploading a screenshot, pasting a link, or taking a photo in the app — the extension just makes saving from a product page a single click.",
  },
  {
    q: "Is my size and body data private?",
    a: "Yes. Your size profile is private by default and protected the same way as every other table in Seen — row-level security scoped to your account. It's only ever used to power your own size recommendations.",
  },
  {
    q: "Can I export or delete my data?",
    a: "Yes, any time, from Settings. You can export your full closet as a file, or permanently delete your account and everything in it.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-2xl px-6 py-24">
      <div className="mb-12 text-center">
        <h2 className="text-balance font-display text-4xl italic">Questions, answered</h2>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5 }}
        className="glass rounded-3xl px-6"
      >
        <Accordion type="single" collapsible>
          {FAQS.map((item) => (
            <AccordionItem key={item.q} value={item.q}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionContent>{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </motion.div>
    </section>
  );
}
