# Sanchana R — Portfolio & Private Admin Inbox (Project Summary for Deployment)

Share this document when asking for step-by-step deployment instructions. **No passwords or secrets are included in this file.**

---

## 1. Project Overview

A full-stack **Netflix-inspired developer portfolio** with a **persistent Contact Message Inbox & Private Admin Dashboard**.

### Frontend Features
- **Landing Hero (`#home`):** Exact original portrait (`public/img/about.jpg`) with a 3-slice slide-in entrance animation (runs once on initial load), crimson ambient glow, and 3 role-selector pill buttons (**Recruiter**, **Developer**, **Collaborator**).
- **Role-Gated Unlock:** Portfolio sections stay hidden until the visitor selects one of the 3 profile buttons, which unlocks the page and scrolls smoothly to **About Me** tailored to that role.
- **Light & Dark Theme Switch:** Light Mode is the default (White + Red + Black); Dark Mode uses Black + Dark Grey + Netflix Red. Saved in `localStorage` with pre-paint initialization (no flash).
- **Responsive Navbar:** Compact fixed top bar with `SR` serif logo, Netflix Red pill nav links (Black on hover with `scale(1.08)`), profile switcher, and `☀️` / `🌙` theme toggle.
- **About Me (`#about`):** Two-column layout with bio, profile-tailored CTA, social links, and a floating rounded profile card on the right.
- **Featured Projects (`#projects`):** Looping 3-card coverflow deck (center sharp, left/right blurred behind) with hover switching, auto-loop, swipe/drag, pagination dots, and detail modal.
- **Skills & Expertise (`#skills`):** Infinite right-to-left 3D perspective technology carousel using authentic Devicon SVG logos (**Java, Python, JavaScript, React, Spring Boot, MySQL, HTML, CSS, Git, GitHub**). Supports hover pause/zoom, drag/swipe, horizontal scroll, click-to-center, and arrow keys.
- **Experience & Education (`#experience`):** Side-by-side white interactive expanding panels (**01 Experience**, **02 Education**).
- **Certificates & Achievements (`#certifications`):** Connected vertical milestone timeline with expandable white cards and built-in support for attaching certificate image/PDF files (`file` field in `src/data.js`).
- **Let's Connect (`#contact`):** Interactive stylized dotted world map with red push-pinned contact cards, tab filters, **`↻ Replay pins`** button, **plus** the live Contact Message Form connected to the backend database.
- **Floating `Let's talk` Button:** Fixed pill button in the bottom-right corner with a pulsing green dot that jumps to and focuses the Contact Form.

### Full-Stack Backend & Admin Inbox Features
- **Persistent Database:** Real SQLite database (`server/data/inbox.db`) using Node's built-in `node:sqlite` (`DatabaseSync`) with WAL mode — **no `localStorage` message storage**.
- **Contact Form (`POST /api/contact`):** Saves `name`, `email`, `subject`, `message`, timestamp, and hashed IP. Includes client & server validation, honeypot field (`website`), minimum fill-time check, duplicate detection (5-min window), and IP rate limiting (5 submissions / 15 min).
- **Private Admin Inbox (`/admin`):**
  - Separate secure login screen protected by `scrypt` password hashing (timing-safe comparison) and login rate limiting (6 attempts / 15 min).
  - Persistent `sessions` table storing **SHA-256 hashed** tokens; delivered via `HttpOnly`, `SameSite=Lax` cookie (`Secure` automatically when `NODE_ENV=production` or behind HTTPS proxy).
  - Gmail-inspired layout: left sidebar (**All Messages**, **Unread** with red count badge, **Read**, **Trash**), live SQLite-backed search, split list + full reading pane (responsive on mobile).
  - Actions: auto-mark read on open, toggle read/unread, move to Trash, restore from Trash, permanently delete (with inline confirmation), and `Reply via email` (`mailto:`).

---

## 2. Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React `18.3.1`, React DOM `18.3.1`, Vite `6.3.5` (with `@vitejs/plugin-react`), plain CSS3 (CSS custom properties for theming, 3D transforms, keyframe animations) |
| External UI Assets (CDN) | Google Fonts (`Playfair Display`, `Bebas Neue`, `Inter`), Font Awesome `6.4.0`, Devicon SVGs (`cdn.jsdelivr.net`) |
| Backend | **Zero external dependencies** — native Node.js ESM using `node:http`, `node:fs`, `node:path`, `node:crypto`, `node:sqlite` |
| Database | Built-in SQLite (`node:sqlite`, `DatabaseSync`) stored at `server/data/inbox.db` (WAL mode) |
| Authentication | `crypto.scryptSync` + `crypto.timingSafeEqual`, SHA-256 hashed random session tokens in SQLite, `HttpOnly` cookies |

### Runtime Requirement
- **Node.js `v24.x` recommended** (currently developed on **Node `v24.21.0`** / npm `11.19.0`).
- `node:sqlite` requires Node.js `>= 22.5` (stable/unflagged in Node `24`).

---

## 3. Folder Structure

```text
sanchana-portfolio-react/
├── index.html                 # Entry HTML + pre-paint theme script + CDN fonts/icons
├── package.json               # Scripts & dependencies (only React + Vite)
├── vite.config.js             # Dev proxy: /api -> http://localhost:3001
├── .gitignore                 # Ignores node_modules, dist, server/.env, server/data, *.db*
├── public/
│   └── img/
│       └── about.jpg          # Original portrait used in Hero & About Me
├── src/
│   ├── main.jsx               # React entry
│   ├── App.jsx                # Main portfolio + /admin client-side routing
│   ├── data.js                # Links, profiles, projects, techStack, journeyPanels, achievements
│   ├── TechCarousel.jsx       # Infinite 3D draggable/hoverable skills carousel
│   ├── ConnectMap.jsx         # Pinned dotted-map Let's Connect showcase
│   ├── ContactForm.jsx        # Validated spam-protected form -> POST /api/contact
│   ├── AdminInbox.jsx         # Private login + Gmail-style inbox UI (/admin)
│   └── index.css              # Full Light/Dark theme styles & responsive layouts
└── server/
    ├── .env.example           # Template for required environment variables
    ├── .env                   # LOCAL ONLY (gitignored) — real admin hash & secret
    ├── data/                  # LOCAL ONLY (gitignored) — inbox.db SQLite files
    ├── config.js              # Env loader & configuration
    ├── db.js                  # SQLite schema & queries (messages, sessions)
    ├── security.js            # scrypt, hashing, rate limits, validation, honeypot
    ├── index.js               # HTTP API server + serves dist/ SPA build in production
    ├── set-admin.js           # CLI helper to generate admin hash & session secret
    └── dev.js                 # Runs backend (:3001) + Vite (:5173) together locally
```

---

## 4. NPM Scripts

| Command | Purpose |
| --- | --- |
| `npm install` | Install frontend dependencies (`react`, `react-dom`, `vite`, `@vitejs/plugin-react`) |
| `npm run dev` | Start Vite frontend dev server only (`http://localhost:5173`) |
| `npm run server` | Start Node.js API server only (`http://localhost:3001`) |
| `npm run dev:all` | Start **both** API server (`:3001`) and Vite (`:5173`) together |
| `npm run set-admin` | Interactively generate `server/.env` with `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and `SESSION_SECRET` |
| `npm run build` | Build frontend production bundle into `dist/` |
| `npm run preview` | Preview Vite build locally (frontend only) |

> **Production start:** After running `npm run build`, running `node server/index.js` serves **both** the `/api/*` backend **and** the built `dist/` frontend (including SPA fallback for `/admin`) from a **single port**!

---

## 5. Required Environment Variables (Production)

Do **not** commit `server/.env`. Set these securely in your hosting provider's environment variable dashboard:

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | Yes (or provider default) | Port the Node server listens on (default `3001`) |
| `NODE_ENV` | Recommended | Set to `production` so session cookies include the `Secure` flag over HTTPS |
| `ADMIN_EMAIL` | **Yes** | Your private admin login email (lowercase) |
| `ADMIN_PASSWORD_HASH` | **Yes** | `salt:scryptHex` hash generated via `npm run set-admin` (never store plaintext) |
| `SESSION_SECRET` | **Yes** | Random 64-character hex string used for IP hashing |
| `ALLOWED_ORIGINS` | **Yes** | Comma-separated exact production URL(s), e.g. `https://yourdomain.com` (needed for CSRF Origin check on `POST`/`PATCH`/`DELETE`) |

---

## 6. Backend API Endpoints

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/contact` | Public | Submit contact message (validated, rate-limited, honeypot + duplicate protected) |
| `POST` | `/api/admin/login` | Public | Authenticate admin, creates SQLite session, sets `HttpOnly` cookie |
| `POST` | `/api/admin/logout` | Cookie | Deletes session row and clears cookie |
| `GET` | `/api/admin/me` | Required (`401`) | Verify active session & return folder counts |
| `GET` | `/api/admin/messages?folder=all\|unread\|read\|trash&q=` | Required (`401`) | List/search messages + folder counts |
| `GET` | `/api/admin/messages/:id` | Required (`401`) | Get a single message |
| `PATCH` | `/api/admin/messages/:id` | Required (`401`) | Update `{ isRead, isTrashed }` |
| `DELETE` | `/api/admin/messages/:id` | Required (`401`) | Move to Trash (or add `?permanent=true` to permanently delete) |

---

## 7. Key Deployment Requirements & Gotchas

1. **Cannot deploy as static-only:** Hosts like GitHub Pages or static-only Netlify/Vercel will **not** run `server/index.js` or persist SQLite messages.
2. **Single-service hosting is easiest:** Because `server/index.js` already serves `dist/` AND `/api/*` with SPA fallback for `/admin`, deploying as **one Node.js web service** keeps cookies same-origin with zero CORS headaches.
3. **Node.js version:** Must support built-in `node:sqlite` (**Node.js 24+** recommended).
4. **Persistent disk/volume required for SQLite:** Mount a persistent volume for `server/data/` (so `inbox.db` is **not** wiped on every redeploy or container restart).
5. **HTTPS & `ALLOWED_ORIGINS`:** Behind a platform reverse proxy (Render, Railway, Fly.io, Nginx), `NODE_ENV=production` sets `Secure` cookies and `ALLOWED_ORIGINS` must match your exact `https://...` live domain.
6. **Build & Start commands:**
   - Build command: `npm install && npm run build`
   - Start command: `npm run server` (which runs `node server/index.js`)
7. **Good hosting options:** Render (Web Service + Persistent Disk), Railway (Node service + Volume), Fly.io (with Volume), or any Linux VPS (Node 24 + PM2 + Nginx + Let's Encrypt).

---

## 8. Ready-to-Share Question Template

Copy and paste this along with this document:

> "I built my portfolio using React 18 + Vite 6 + a zero-dependency Node.j
s 24 backend with built-in `node:sqlite` (`server/index.js` serves both `/api/*` and the built `dist/` folder). Please give me exact step-by-step instructions to deploy this as a single web service with:
> 1. Node.js 24 runtime,
> 2. A persistent disk/volume for `server/data/inbox.db` so messages survive redeploys,
> 3. Secure environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`, `NODE_ENV=production`, `ALLOWED_ORIGINS`),
> 4. HTTPS working with `HttpOnly` + `Secure` cookies on `/admin`,
> 5. Free or low-cost hosting recommendations suitable for a personal portfolio."
