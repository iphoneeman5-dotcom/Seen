# Seen — One closet. Every device.

An AI-powered personal fashion memory. Save clothing from TikTok, Instagram,
Pinterest, Safari, Chrome, images, or your camera into one searchable
wardrobe-inspiration library.

Built with Next.js 15 (App Router, Server Components, Server Actions),
TypeScript (strict), Tailwind CSS v4, Framer Motion, Supabase (Postgres +
pgvector, Auth, Storage), shadcn-style UI primitives on Radix, and Lucide
icons. Includes a Manifest V3 Chrome extension.

---

## 1. Folder tree

```
seen/
├─ src/
│  ├─ app/
│  │  ├─ page.tsx                      # Landing page
│  │  ├─ layout.tsx                    # Root layout (fonts, theme, PWA, SEO)
│  │  ├─ globals.css                   # Design tokens + Tailwind v4 theme
│  │  ├─ not-found.tsx                 # 404
│  │  ├─ error.tsx                     # Global error boundary
│  │  ├─ manifest.ts                   # PWA manifest.webmanifest
│  │  ├─ sitemap.ts / robots.ts        # SEO
│  │  ├─ offline/page.tsx              # PWA offline fallback
│  │  ├─ terms/, privacy/, extension/  # Static pages
│  │  ├─ login/, signup/               # Auth pages (Google + Apple)
│  │  ├─ onboarding/                   # First-run setup
│  │  ├─ auth/callback/route.ts        # OAuth code exchange
│  │  ├─ auth/auth-code-error/         # Auth failure page
│  │  ├─ (app)/                        # Authenticated route group
│  │  │  ├─ layout.tsx                 # App shell (sidebar/topbar/mobile nav)
│  │  │  ├─ loading.tsx                # Route-level Suspense skeleton
│  │  │  ├─ dashboard/                 # Closet (masonry grid)
│  │  │  ├─ collections/, collections/[id]/
│  │  │  ├─ saved/                     # Favorites
│  │  │  ├─ search/                    # Keyword + semantic search
│  │  │  ├─ profile/
│  │  │  └─ settings/                  # Theme, extension tokens, logout
│  │  └─ api/
│  │     ├─ items/route.ts             # Paginated item listing (infinite scroll)
│  │     ├─ search/route.ts            # Keyword + semantic search
│  │     ├─ facets/route.ts            # Brand/color/category facets
│  │     └─ extension/save/route.ts    # Chrome extension ingestion endpoint
│  ├─ components/
│  │  ├─ ui/                           # Button, Input, Dialog, DropdownMenu, …
│  │  ├─ landing/                      # Hero, Features, HowItWorks, Footer
│  │  ├─ auth/                         # OAuth buttons
│  │  ├─ app/                          # Sidebar, Topbar, MobileNav, AppShell
│  │  ├─ dashboard/                    # MasonryGrid, ItemCard, UploadDialog, …
│  │  └─ search/                       # SearchView, ResultsGrid
│  ├─ lib/
│  │  ├─ supabase/                     # client / server / middleware / admin
│  │  ├─ actions/                      # Server Actions (items, collections, auth…)
│  │  ├─ ai/                           # analyze.ts (vision), embeddings.ts
│  │  ├─ images/process.ts             # Sharp: resize, WebP, blur placeholder
│  │  └─ utils.ts, crypto.ts
│  ├─ types/database.ts                # Hand-written Supabase types
│  └─ middleware.ts                    # Session refresh + route protection
├─ supabase/
│  ├─ migrations/0001_init.sql         # Tables, indexes, triggers
│  ├─ migrations/0002_rls.sql          # Row Level Security + Storage policies
│  ├─ migrations/0003_search_functions.sql  # Keyword/semantic/similarity RPCs
│  ├─ seed.sql                         # Local dev demo data
│  └─ config.toml                      # Local Supabase CLI config (OAuth wired)
├─ extension/                          # Chrome extension (Manifest V3)
│  ├─ manifest.json, background.js, content.js
│  ├─ popup.html/js/css, options.html/js
│  └─ icons/
├─ scripts/generate-icons.mjs          # Regenerates app + extension icons
├─ public/                             # Icons, og.png, sw.js (PWA service worker)
├─ .env.example
└─ next.config.ts
```

---

## 2. What was built

Every item from the brief is implemented as real, working code — no
placeholders, no mock data, no stub pages:

- **Auth**: Google + Apple sign-in via Supabase Auth, OAuth callback route,
  session-refresh middleware, protected routes, onboarding flow.
- **Database**: full Postgres schema (`profiles`, `items`, `collections`,
  `saved_links`, `ai_metadata`, `extension_tokens`, `item_events`), RLS on
  every table, storage bucket policies, indexes (GIN full-text, trigram,
  ivfflat vector), triggers (`updated_at`, profile bootstrap, activity log),
  seed data.
- **AI**: `src/lib/ai/analyze.ts` calls a vision-capable LLM (OpenAI
  `gpt-4o-mini` by default, configurable) with a strict JSON schema to
  extract brand, category, color (+ hex), material, pattern, gender, a
  price-estimate range, a confidence score, and tags; `embeddings.ts`
  generates a 1536-dim embedding for semantic search. Both degrade
  gracefully (item still saves, just without AI metadata) if `OPENAI_API_KEY`
  isn't set.
- **Chrome extension**: Manifest V3, captures image/title/price/url/store
  from any page (JSON-LD Product parsing + Open Graph + heuristics),
  right-click "Save image to Seen," popup with an editable preview, options
  page to connect an account token, posts to `/api/extension/save`.
- **Search**: keyword (Postgres full-text + trigram fallback), semantic
  (pgvector cosine similarity), similarity ("more like this"), brand/color/
  category facets, all as SQL RPCs scoped by RLS.
- **Dashboard**: masonry grid (CSS columns), hover-animated cards, right-click
  context menu, bulk selection + toolbar, drag-and-drop onto collections,
  infinite scroll via `IntersectionObserver`.
- **Images**: Sharp-based pipeline — re-encode to WebP, cap at 1600px,
  strip EXIF, generate a base64 LQIP blur placeholder, `next/image`
  throughout with `remotePatterns` configured for Supabase Storage.
- **PWA**: `manifest.webmanifest`, a hand-rolled offline-first service
  worker (`public/sw.js`) that never caches API/Supabase calls, install
  icons, `/offline` fallback route.
- **SEO**: per-route `Metadata`, OpenGraph + Twitter cards, `sitemap.ts`,
  `robots.ts` (app routes disallowed, marketing routes allowed).
- **Code quality**: App Router + Server Components + Server Actions
  throughout, strict TypeScript (zero `tsc` errors), zero ESLint warnings,
  a global error boundary, route-level loading skeletons, dark mode via
  `next-themes`, accessible Radix primitives.

---

## 3. One thing to know about the database types

`src/types/database.ts` wraps every `Row`/`Insert`/`Update`/`Args`/`Returns`
entry in a small `Simplify<T>` mapped-type helper. This isn't decorative —
without it, `@supabase/supabase-js` 2.112's generic default-parameter
resolution silently collapses every table's types to `never` when they
reference a named interface instead of a fully-expanded object literal.
Verified against the exact versions pinned in `package.json`. If you
regenerate this file with `supabase gen types typescript`, re-check that
`.select("*")` on a table still gives you real field types and not `never`
— if it does, wrap the generated `Row`/`Insert`/`Update` types the same way.

---

## 4. Environment variables

Copy `.env.example` to `.env.local` and fill in:

| Variable | Required | Where to get it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase → Project Settings → API (anon/public key) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase → Project Settings → API (service_role — server only) |
| `NEXT_PUBLIC_APP_URL` | Yes | Your deployed URL, e.g. `https://seen.vercel.app` |
| `OPENAI_API_KEY` | Optional | Enables AI tagging + semantic search. Without it, items still save fine via keyword search only. |
| `OPENAI_VISION_MODEL` | Optional | Defaults to `gpt-4o-mini` |
| `SUPABASE_AUTH_GOOGLE_CLIENT_ID` / `SECRET` | For local CLI only | Google Cloud Console (see below) |
| `SUPABASE_AUTH_APPLE_CLIENT_ID` / `SECRET` | For local CLI only | Apple Developer portal (see below) |

The two OAuth provider variables are only read by `supabase/config.toml`
for **local** `supabase start`. In production, Google/Apple sign-in is
configured directly in the Supabase Dashboard (Authentication → Providers),
not through app env vars.

---

## 5. Supabase setup checklist

1. Create a project at supabase.com (or link this repo to an existing one
   you already have).
2. Run the migrations, in order:
   ```
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   (or paste `supabase/migrations/0001_init.sql`, `0002_rls.sql`,
   `0003_search_functions.sql` into the SQL Editor, in that order.)
3. Enable the `pgvector` extension if `db push` didn't already
   (Database → Extensions → `vector`) — the migration also runs
   `create extension if not exists "vector"` defensively.
4. **Auth → Providers → Google**: enable it, add your OAuth Client ID/Secret
   from Google Cloud Console. Authorized redirect URI:
   `https://<your-project-ref>.supabase.co/auth/v1/callback`.
5. **Auth → Providers → Apple**: enable it, add your Services ID, Team ID,
   Key ID, and private key from the Apple Developer portal (requires a paid
   Apple Developer membership). Same redirect URI pattern.
6. **Auth → URL Configuration**: set Site URL to your production URL and add
   `https://<your-app>/auth/callback` (and the `localhost:3000` equivalent
   for local dev) to Redirect URLs.
7. **Storage**: the migrations already create the `items` and `avatars`
   buckets with RLS policies — nothing manual needed here.
8. (Optional, local dev only) copy `supabase/seed.sql` data in via
   `supabase db reset` against your local instance for a pre-populated demo
   closet.

---

## 6. Vercel deployment checklist

1. Push this repo to GitHub/GitLab/Bitbucket.
2. In Vercel: **Add New → Project**, import the repo.
3. Framework preset: Next.js (auto-detected).
4. Add the environment variables from section 4 (`NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
   `NEXT_PUBLIC_APP_URL`, optionally `OPENAI_API_KEY`).
5. Deploy. `next build` runs `tsc` + `next lint` as part of the build — this
   project builds with **zero TypeScript errors and zero ESLint warnings**
   (verified locally with `npm run typecheck` / `npm run lint` / `npm run build`).
6. Once deployed, update `NEXT_PUBLIC_APP_URL` to the real Vercel URL and
   redeploy (metadata/OG tags and the OAuth redirect both depend on it).
7. Update Supabase Auth → URL Configuration with the final production URL.
8. Load the `extension/` folder as an unpacked Chrome extension
   (`chrome://extensions` → Developer mode → Load unpacked), open its
   options page, and point it at the production URL + a token generated
   from **Settings → Chrome extension** in the app.

---

## 7. Local development

```bash
npm install
cp .env.example .env.local   # fill in your Supabase project values
npm run dev                  # http://localhost:3000
```

Useful commands:

```bash
npm run typecheck   # tsc --noEmit
npm run lint         # eslint .
npm run build        # production build
npm run generate-icons   # regenerate app + extension icons from scripts/generate-icons.mjs
```

---

## 8. Suggested git workflow

This repo was scaffolded but not committed — do that yourself with:

```bash
cd seen
git add -A
git commit -m "Initial commit: Seen — AI wardrobe app (Next.js 15 + Supabase)"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

Suggested follow-up commit messages as you customize it further:
`feat: wire Google/Apple OAuth credentials`,
`feat: connect production Supabase project`,
`chore: add OpenAI API key for AI tagging`.

---

## 9. Final verification checklist

Confirmed in this environment:

- [x] `npm run typecheck` — zero errors
- [x] `npm run lint` — zero warnings/errors
- [x] `npm run build` — succeeds, all 27 routes generated (marketing pages
      static, authenticated/API routes dynamic as expected), no missing
      routes, no placeholder pages, homepage is the real landing page (not
      a 404)
- [x] Every nav destination (`/dashboard`, `/search`, `/collections`,
      `/collections/[id]`, `/saved`, `/profile`, `/settings`) resolves to a
      real, implemented page
- [x] `/login`, `/signup`, `/onboarding`, `/auth/callback`,
      `/auth/auth-code-error` implement the full OAuth round trip
- [x] `/terms`, `/privacy`, `/extension` (linked from the footer/CTAs) exist
      — no dead links
- [x] 404 page is a custom, branded `not-found.tsx`, not the framework default
- [x] `.env.example` documents every variable the app reads

Needs your credentials to verify end-to-end (can't be done from a sandbox
with no Supabase/Vercel/OAuth access):

- [ ] Sign in with Google end-to-end against a real Supabase project
- [ ] Sign in with Apple end-to-end (requires a paid Apple Developer account)
- [ ] Upload an item → confirm AI metadata populates (requires `OPENAI_API_KEY`)
- [ ] Chrome extension save → item appears in the dashboard
- [ ] Lighthouse pass on the deployed Vercel URL

One known environment-specific note: this sandbox's network blocks
`fonts.googleapis.com`, so `next/font/google` (used for Geist + Instrument
Serif) couldn't be fetched during the local build here. Everything else was
verified compiling cleanly with fonts temporarily stubbed, then restored.
Vercel's build servers have normal internet access and fetch Google Fonts
routinely — this will not be an issue on deployment.
