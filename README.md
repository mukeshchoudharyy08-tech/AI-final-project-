# BUILDNEST

> **"Where Ideas Meet Builders."**

BUILDNEST is a full-stack social networking, startup showcase, hiring marketplace, and real-time collaboration platform built for students, developers, designers, engineers, founders, freelancers, and entrepreneurs.

---

## Visual Design & Editorial Theme System

- **Editorial Palette**: Built around **Smoky Black** (`#11120D`), **Olive Drab** (`#565449`), **Bone** (`#D8CFBC`), and **Floral White** (`#FFFBF4`) across polished **Dark**, **Light**, and **System** theme modes with zero-flicker atomic theme switching and persistent user preferences.
- **Typography**: Pairs **Space Grotesk** display headings, **Instrument Serif** editorial accents, **Plus Jakarta Sans** body copy, and **JetBrains Mono** technical labels.
- **Interactive Motion**: Framer Motion page transitions, spring-animated `layoutId` active navigation/tab pills, subtle dot-mesh + ambient glow canvas, hover-lift cards, gleam-sweep primary buttons, double-tap/like heart bursts, and emoji particle bursts.

---

## Core Features

- **Authentication & Onboarding**: Sign up with builder identity (`Student`, `Developer`, `Designer`, `Engineer`, `Entrepreneur`, `Startup Founder`, `Freelancer`, etc.), email/username login, password reset, email verification, persistent sessions, protected routes, active session list, and account deletion.
- **Home Social Feed & Stories**:
  - Instagram + LinkedIn hybrid 3-column feed (`For You`, `Following`, `Projects`, `Startups`, `Community`) with images, videos, GitHub repo links, reposts, likes, nested comment replies, bookmarks, shares, hashtags, and follow actions.
  - **24h Builder Stories**: Unified `"Your Story"` circle + per-author story groups, full-fit Story Viewer with per-author progress segments, quick emoji reactions & heart likes with floating particle bursts and owner notifications, plus owner add/delete confirmation controls.
- **Project Reels & Demos**: Vertical scroll-snap demo feed (`snap-y snap-mandatory`) with decisive 1-reel-per-swipe wheel navigation, spring card transitions, ambient image motion, equalizer bars, double-tap heart burst, comments, bookmarks, follow, and owner deletion with confirmation.
- **Explore & Project Discovery**: Dedicated Explore and Projects pages with filters by city, state, country, category, skills, development stage (`Idea` → `Scaling`), work mode (`Remote` / `Onsite` / `Hybrid`), popularity, and recency, plus full Project Detail views and automatic project team chat rooms.
- **Opportunities & Hiring Marketplace**: Post paid, equity-based, revenue-share, negotiable, unpaid, or volunteer openings with transparent compensation. Candidates apply once per opening with portfolio/resume/skills/cover letter and track status (`Submitted`, `Under Review`, `Shortlisted`, `Accepted`, `Rejected`); owners shortlist, accept, reject, and message applicants directly.
- **Location-Based Discovery**: City/state/remote ecosystem hubs (Mumbai, Navi Mumbai, Kharghar, Pune, Bangalore, Delhi, Hyderabad, Chennai) without exposing exact home addresses, alongside user location visibility controls.
- **Professional Profiles**: Cover banner, cropped avatar upload (auto-saved with canvas cropper, zero ring artifacts), headline, bio, skills, interests, education, experience, achievements, certifications, availability status, GitHub/LinkedIn/portfolio/resume links, follow/connect, and view counter.
- **Real-Time Messaging & BUILDNEST WORLD**: Private direct chats, project group rooms, and public global/city/topic rooms (`BUILDNEST WORLD`, `Mumbai Builders`, `Pune Developers`, `Robotics Community`, `AI Builders`, `Startup Founders`) powered by WebSockets with replies, emoji reactions, image/project sharing, rate limiting, and moderation.
- **Notifications, Saved, Communities, Settings & Safety**: Live notification center, Saved collection (`Posts` & `Projects`), communities with owners/moderators, full Settings (account, direct avatar upload, privacy, notifications, theme switcher, active sessions), centered Delete confirmation modals across all deletable content, user blocking/reporting, and a protected Admin console.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Framer Motion, React Router v7, Lucide Icons
- **Backend (Supabase Mode)**: Supabase Auth, PostgreSQL (20+ relational tables with RLS & indexes), Supabase Storage, Supabase Realtime
- **Backend (Local Development Mode)**: Express.js, Node.js `node:sqlite` (`DatabaseSync`), `ws` WebSocket server, `scrypt` password hashing, sliding-window rate limiting, local media uploads

---

## Project Structure

```text
├── public/demo/                  # Crisp local SVG demo covers, logos, avatars, banners
├── server/                       # Local Development API & WebSocket server
│   ├── db/
│   │   ├── schema.sql            # Relational SQLite schema (core tables + stories + sessions)
│   │   ├── database.ts           # Database connection & serializers
│   │   └── seed.ts               # Clearly labeled demo showcase seed data
│   ├── middleware/
│   │   ├── auth.ts               # Session verification & role guards
│   │   └── rateLimit.ts          # Sliding-window spam protection
│   ├── routes/                   # Modular REST endpoints (auth, profiles, posts, stories, projects, etc.)
│   ├── utils/                    # Crypto (scrypt + tokens) & notification emitter
│   ├── realtime.ts               # WebSocket room & user broadcast hub
│   └── index.ts                  # Express + WebSocket entry point
├── src/
│   ├── components/               # UI primitives, croppers, feed cards, stories, safety & auth guards
│   ├── context/                  # AuthContext, ThemeContext, ToastContext
│   ├── layouts/                  # Responsive AppLayout (desktop/tablet fixed rails + mobile drawer/bottom nav)
│   ├── lib/                      # Supabase client initializer
│   ├── pages/                    # All route pages (Feed, Explore, Reels, Projects, Opportunities, Messages, Saved, Profile, Settings, Admin, Auth, Onboarding)
│   ├── services/                 # Unified API & WebSocket client (Supabase + Local)
│   ├── types/                    # Shared TypeScript interfaces
│   └── utils/                    # Constants & formatting helpers
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql         # Full PostgreSQL schema, RLS, indexes, storage
│   │   └── 002_stories_and_reposts.sql    # Builder stories & post reposts migration
│   └── seed.sql                           # Canonical world chat rooms
└── tests/
    └── api-e2e.mjs               # End-to-end automated API & checklist verification suite
```

---

## Installation & Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   - **Local Development Mode** (zero external credentials required): leave `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` blank in `.env`.
   - **Supabase Mode**: create a Supabase project, run `supabase/migrations/001_initial_schema.sql`, `supabase/migrations/002_stories_and_reposts.sql`, and `supabase/seed.sql` in the SQL Editor, and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` (never expose your `service_role` key in `VITE_*` variables).

3. **Run the full-stack app (API + WebSocket + Vite frontend)**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Local API & WebSocket: `http://localhost:3001`

---

## Demo Accounts (Local Development Mode Only)

All pre-seeded demo profiles and projects are clearly marked with a `Demo` badge (`is_demo = true`):

- **Startup Founder (Navi Mumbai)**: `aarav.demo@buildnest.local` / `BuildNestDemo@2026`
- **Student Developer (Pune)**: `rohan.demo@buildnest.local` / `BuildNestDemo@2026`
- **Robotics Engineer (Kharghar)**: `meera.demo@buildnest.local` / `BuildNestDemo@2026`
- **Platform Admin Demo**: `admin@buildnest.local` / `BuildNestAdmin@2026`

---

## Testing & Verification

1. **TypeScript & Production Build**:
   ```bash
   npm run build
   ```

2. **End-to-End API Verification**:
   ```bash
   npm run test:e2e
   ```

---

## Deployment

- **Frontend**: Deploy the built `dist/` bundle (`npm run build`) to Vercel, Cloudflare Pages, or Netlify with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` configured.
- **Database & Auth**: Apply both SQL migrations in `supabase/migrations/` and `supabase/seed.sql` to your Supabase PostgreSQL instance.
