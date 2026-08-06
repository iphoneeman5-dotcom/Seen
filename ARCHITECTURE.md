# Seen — Architecture & Roadmap

This is the working plan for rebuilding Seen into a real, launch-grade AI fashion product. It's the single source of truth for sequencing — every feature below gets built completely, verified, and integrated before the next one starts. This file gets updated as work lands, not written once and ignored.

## Product pillars (what "done" means)

1. **One intelligent closet.** Every item you intentionally save lives in one place, fully described, instantly findable in natural language.
2. **Trustworthy AI.** Every AI-derived field is visibly distinct from retailer-provided fact. Nothing is ever presented as certain when it's a guess.
3. **Consent-first automation.** Auto Save is off until a user explicitly turns it on, understands what it does, and can narrow or kill it at any time.
4. **Native-feeling everywhere.** Web app, Chrome extension, and mobile web all feel like one product family, not three separate builds bolted together.

## Design system

**Typography.** Keep the existing pairing — it's already the right call: **Instrument Serif** for display/editorial moments (hero headlines, empty states, the "Seen" wordmark) and **Geist** for every interface surface (nav, buttons, body copy, data). Serif-for-emotion / grotesk-for-function is the same split Net-a-Porter, SSENSE, and Arc's own marketing site use — it reads as fashion-editorial, not SaaS-dashboard, without touching a single font file (both are already loaded via `next/font/google`, zero new network cost).

**Color.** Keep the near-monochrome OKLCH base with one warm accent (`--brand`) used only for CTAs, favorites, and price-drop signals — resisting a "colorful SaaS" palette is what makes this read luxury instead of consumer-app. Add semantic tokens now (`--success`, `--warning`) so price/stock tracking has a real vocabulary instead of reusing brand-red for both "price dropped" (good) and "sold out" (bad).

**Elevation & materials.** Add two new primitives the current system has zero of: a **glass** material (translucent, backdrop-blurred surfaces for floating UI — the Seen Vision button that hovers beside a detected product, the mobile bottom nav, command palettes) and a **mesh gradient** utility for hero/empty-state backgrounds (soft, editorial, never a hard SaaS-blue-to-purple gradient).

**Motion.** Replace the two existing keyframes (`fade-in`, `fade-up`) with a real motion system: spring-based scale/slide for cards and modals, a shimmer skeleton (not flat `animate-pulse`), and staggered-children entrances for grids. Framer Motion is already a dependency — it's underused, not missing.

**Primitives.** The current 17 shadcn-derived components are functionally fine and structurally reusable (good `cva` variant patterns, good Radix foundations) — the redesign upgrades their *surface* (shadows, motion, glass variants) rather than replacing them wholesale. Each primitive gets its polish pass in the feature that leans on it hardest, so nothing gets redesigned twice: Button/Card/Skeleton/Badge now (foundation), Dialog/Input/Select during Auth, Toast during Save Confirmation, and so on.

## Data model — what's already real vs. what's new

The existing schema (`supabase/migrations/0001–0004`) is genuinely solid: RLS on every table, a real tsvector + trigram + pgvector search stack, an activity log, a token-based extension auth model. Nothing there gets torn out. This phase adds what the new feature set needs, additively:

- **`0005_product_detection.sql`** — extends `items` with the full retailer-fact vocabulary the brief specifies (`original_price`, `discount_percent`, `sku`, `retailer_id`, `description`, `available_sizes`, `sold_out_sizes`, `retailer_name` distinct from the existing free-text `store_name`, `detection_source` enum recording *which* extraction tier actually produced the save — structured data / retailer API / HTML / metadata / AI vision — so the UI can honestly show "retailer-confirmed" vs. "AI-estimated" per field instead of one blanket confidence score).
- **`0006_size_profile.sql`** — replaces the flat `default_sizes` jsonb with a real `size_profiles` table: per-category measurements (chest/waist/inseam/neck/sleeve), regional system (US/EU/UK/letter) per category, fit preference (slim/regular/relaxed/oversized), and a `brand_sizes` table for the "Nike US10 / Levi's 32×30" brand-specific overrides called out explicitly in the brief. `items.size` and the smart-size-matching feature both read from this.
- **`0007_tracking_and_notes.sql`** — a `follows` table (price + stock tracking subscriptions per item, with last-known price/stock snapshot so we only notify on real deltas) and a `notes` text column plus proper `collections`-to-`items` many-to-many (today it's a single `collection_id` FK on `items`, which can't support "in two boards at once" — needed before Collections is rebuilt).
- **`0008_auto_save_rules.sql`** — a structured `auto_save_settings` row per user (enabled flag, category allowlist, brand allowlist, budget ceiling, "only if my size exists," site denylist, paused-until timestamp) replacing what would otherwise become an ever-growing untyped jsonb blob — this is what Smart Auto Save's rule engine reads.
- **`0009_outfits.sql`** — `outfits` + `outfit_items` join table for the AI Outfit Builder, so generated outfits are real saved rows (editable, shareable, deletable) rather than ephemeral AI output.

Each migration is additive and reversible-in-spirit (new tables/columns, no drops), consistent with how `0004_sizes.sql` was already written.

## Tech stack decisions

- **TanStack Query replaces SWR.** SWR is currently used for a handful of client fetches; the brief's feature set (optimistic save/undo, background price/stock polling, mutation-heavy collections drag-and-drop) is exactly TanStack Query's sweet spot — real mutation state machines, optimistic updates with rollback, query invalidation graphs. This is a real swap, not a relabeling: done as its own step before the features that depend on it (Save Confirmation, Auto Save) land.
- **Everything else stays.** Next.js, Supabase, Zod, React Hook Form, Framer Motion, Radix, shadcn patterns, Sharp — all already the right tools for this brief. No framework churn for its own sake.

## Feature roadmap

Built in this order — each one fully shipped (code + verified build + integrated into nav/routes) before the next starts:

1. **Design system foundation** — tokens, type scale, motion system, glass/gradient utilities, Button/Card/Skeleton/Badge upgraded. *(this pass)*
2. **Data model expansion** — the five migrations above, plus regenerated TypeScript types.
3. **TanStack Query migration** — replaces SWR at the data layer.
4. **Landing page rebuild** — the real front door: interactive dashboard preview, animated product cards, Seen Vision demo, pricing, FAQ.
5. **Auth rebuild** — Google/Apple/email/magic-link, verification, forgot-password, delete-account, all on the new design system.
6. **Size profile onboarding** — the full measurement/fit/brand-size flow, skippable and editable later.
7. **Seen Vision (extension) redesign** — floating detection UI, layered extraction pipeline with honest source attribution, no-copy-paste login.
8. **Smart Auto Save + rules** — opt-in flow, the 10–15s dwell-time detector, per-category/brand/budget rules, pause/kill switch.
9. **Save confirmation + duplicate detection** — the premium toast, SKU/URL/image-similarity/title dedup.
10. **Saved item page + collections rebuild** — full item detail, many-to-many collections, notes, tags.
11. **AI search** — natural-language query over the existing tsvector/trigram/pgvector stack.
12. **AI outfit builder** — generation over saved items, saved as real `outfits` rows.
13. **Price + stock tracking** — follows, notifications.
14. **Dashboard shell** — sidebar, infinite scroll, drag-and-drop, keyboard shortcuts.
15. **Mobile polish pass** — bottom nav, gestures, transitions, across everything built above.

Each numbered item becomes its own tracked task and its own "here's what shipped" report — not one giant silent rebuild.
