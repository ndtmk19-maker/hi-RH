# House of Ideas — HR Management System (HOI-HR)

Internal Human Resources Management System built exclusively for the Human Resources department of **House of Ideas** at the **University of Algiers 3** (`https://www.houseofideas.club/`).

> **Enterprise-grade capabilities. Student-friendly simplicity.**

---

## Key Capabilities

- **VIC Recruitment-inspired Control Room UI** adapted natively to the official House of Ideas visual identity (**Violet `#7F11E0`**, **Gold `#FFD524`**, **Night `#140F1E` / `#0B0812`**, crisp cool-paper surface `#F6F7FB`, light & dark modes).
- **Authorized HR-Only Access**: Server-side session authentication (`HttpOnly` cookies, SHA-256 hashed tokens, `bcryptjs` password hashes) with three clear roles: **HR Administrator**, **HR Manager**, and **HR Member**. Ordinary club members never need platform accounts.
- **Official 6-Department Structure** (editable from the UI without changing code):
  1. **Human Resources (`HR`)** — Planning, Recruitment, Rapport, Evaluation
  2. **Information Technologies (`IT`)** — Development, Database, Research and Creation
  3. **External Relations (`ER`)** — Sponsorship and Partnership, Career Development and Opportunities, Company Visits and Explorations
  4. **Internal Activities (`IA`)** — Edufan, Organize Art, Trail and Joy
  5. **Secretariat (`SEC`)** — PV, Research and Development, Demands
  6. **Marketing (`MKT`)** — Production, Designers, Research and Development, Social Media Managers
- **Actionable Overview & Alerts Inbox**: Live integrity checks surface duplicate applications, unscheduled interviews, overdue tasks, missing attendance sessions, reports awaiting approval, pending evaluations, incomplete records, and accepted candidates ready to onboard.
- **Members Directory & QR Badges**: Search, filter, add/edit, transfer, archive/restore, CSV/Excel import & export (with formula-injection neutralization and duplicate skipping), and privacy-safe opaque QR badges.
- **Planning Module**: Tasks list + Kanban board + scheduled club activities with optional 1-click linked QR attendance sessions.
- **Recruitment Module**: Public application form (`/apply/<slug>`) completely isolated from the internal workspace, duplicate detection, pipeline board, VIC-style **HR + Partner Interview Binomes**, structured 1–5 scorecards, and **1-click Accepted → Official Member onboarding**.
- **Rapport Module**: Structured Notion/BlockNote-style block editor with **live HOI data blocks** (members, attendance, recruitment, evaluations), review → approve workflow, and branded **DOCX / Excel / CSV / Print (PDF)** exports.
- **Evaluation Module**: Configurable weighted criteria connected directly to live attendance — **justified absences never penalize members**. All final decisions remain under human review.
- **Attendance & Mobile QR Scanning** (ETIC Plateforme inspired): Camera QR scanning (`html5-qrcode`), manual/code fallback, atomic SQLite duplicate scan prevention, late & justified absence tracking.
- **Analytics & Archives**: Live Recharts visualizations powered strictly by stored data, plus full academic year transition & archive preservation.
- **Optional Grounded AI Assistant**: Works completely offline/locally using a deterministic live-data engine, and optionally connects to Gemini, OpenAI, or Ollama without sending personal member PII.

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 22.5+ or 24+** (uses built-in `node:sqlite` — zero external database server or Docker required!)
- `npm`

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Copy `.env.example` to `.env.local` (optional for local dev — defaults work immediately):
```bash
cp .env.example .env.local
```

### 3. Seed the official departments + demo dataset
```bash
npm run db:seed
```

### 4. Start the application
```bash
npm run dev
```
Open **http://localhost:3000** in your browser.

### Demo Accounts (clearly marked sample environment)
| Role | Email | Password |
| --- | --- | --- |
| HR Administrator | `admin@houseofideas.club` | `HOI-Admin-2026!` |
| HR Manager | `manager@houseofideas.club` | `HOI-Manager-2026!` |
| HR Member | `hr@houseofideas.club` | `HOI-Member-2026!` |

> **Security note:** Disable demo hints before production by setting `NEXT_PUBLIC_DEMO_MODE=false`, changing all passwords, and configuring a strong `SESSION_SECRET` and `COOKIE_SECURE=true` behind HTTPS.

---

## Useful Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start development server on port 3000 |
| `npm run build` | Build production bundle |
| `npm run start` | Run production server |
| `npm run typecheck` | Run strict TypeScript check |
| `npm run test` | Run automated integration tests |
| `npm run db:seed` | Seed database if empty (idempotent) |
| `npm run db:reset` | Wipe and re-seed database with fresh demo data |

---

## Public Recruitment Link
Applicants can submit applications without logging in at:
`http://localhost:3000/apply/fall-2026`

---

## Deployment Notes
- Host on any Node.js 24 VPS, Railway, Render, Fly.io, or Docker container with a persistent volume mounted at `/app/data` so `hoi-hr.db` and `backups/` survive restarts.
- Set `COOKIE_SECURE=true` when serving over HTTPS.
- Export regular JSON backups from **Settings → Export backup**.
