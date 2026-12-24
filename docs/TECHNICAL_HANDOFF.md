# HOI-HR Technical Handoff Report

**Project:** House of Ideas Internal Human Resources Management System  
**Club:** House of Ideas — University of Algiers 3 (`https://www.houseofideas.club/`)  
**Date:** December 20, 2026  

---

## 1. Architecture & Technology Decisions

| Layer | Choice | Rationale |
| --- | --- | --- |
| Framework | Next.js 15.5 (App Router) + React 19 + TypeScript 5.8 | Single deployable full-stack app; SSR auth gates; clean `/api/*` REST handlers; easily maintainable by student developers. |
| Styling & UI | Tailwind CSS v4 + custom VIC-inspired component primitives (`src/components/ui.tsx`) | Zero bloated UI dependencies; exact HOI palette, pill controls, hairline cards, light/dark modes, responsive desktop/tablet/mobile layouts. |
| Typography | `Plus Jakarta Sans`, `DM Sans`, `DM Mono` (Google Fonts, SIL OFL 1.1) | Matches official House of Ideas repository type system cleanly with zero commercial font licensing risk. |
| Database | Built-in Node.js 24 `node:sqlite` (`DatabaseSync`, WAL mode, strict foreign keys) | Zero external DB server, zero native C++ build errors on Windows/Linux, single-file portability, real SQL constraints & atomic transactions. |
| Auth & Security | `bcryptjs` + SHA-256 hashed DB session tokens + `HttpOnly` `SameSite=Lax` cookies | Strict server-side RBAC (`admin`, `manager`, `member`), rate limiting on login & public forms, formula-injection-safe CSV exports, opaque QR tokens. |
| QR Codes & Scanning | `qrcode` (PNG generation) + `html5-qrcode` (camera scanner) | Works on mobile phones & laptops without separate native apps. |
| Document & Data Export | `docx`, `exceljs`, CSV escaping, Print/PDF stylesheet | Real downloadable `.docx`, `.xlsx`, `.csv`, and print-ready reports with House of Ideas branding. |
| Charts | `recharts` | Live interactive charts computed strictly from stored database rows. |
| AI Integration | Provider-agnostic (`gemini` / `openai` / `ollama`) + deterministic local grounded fallback | Application works 100% cleanly without any AI key; zero personal PII sent externally. |

---

## 2. Reference Analysis & Reverse Engineering Findings

### Local Reference Archives Inspected (including REA MCP inspection)
- **`D:\HOI-HR\references\House-of-Ideas-Club-main.zip`**: Extracted exact official SVG vector logo (`public/brand/hoi-logo.svg`), exact brand hex colors (`#7F11E0` violet, `#4A0A86` deep violet, `#B58CFF` lilac, `#FFD524` gold, `#ECB602` amber, `#0B0812`/`#140F1E` night, `#F6F7FB` paper), exact 6 departments + 20 subdivisions + department colors (`src/content/departments.ts`), club contact facts (`src/config.ts`), and font pairing (`Plus Jakarta Sans`, `DM Sans`, `DM Mono`).
- **`D:\HOI-HR\references\vic-recruitment-main.zip`** (primary visual & recruitment reference): Studied `DESIGN.md`, `PRODUCT.md`, `overview/page.tsx`, `todo-card.tsx`, `pipeline-strip.tsx`, `app-sidebar.tsx`, `site-header.tsx`, `page-header.tsx`, `motifs.tsx`, and `lib/vic/types.ts` + `overview.ts`. Adopted: calm white working surface inside dark brand frame, sentence-case geometric hierarchy, pill buttons/badges, hairline 18px cards, giant outlined watermark titles, gradient hairline footer rule, To-Do control room prioritizing severity, single-row Pipeline strip, test mode safety badge, HR + Partner interviewer binomes, and live integrity alerts.
  - *Licensing note*: `frontend/LICENSE-template.md` is MIT (ShadcnStore template); root repository has no open-source license file. Implemented cleanly from scratch adapting the design philosophy and workflow concepts without copying proprietary club code or assets.
- **`D:\HOI-HR\references\PlateformeEvenementielle-main.zip`** (ETIC — primary attendance/QR reference): Inspected via **REA MCP (`open_binary` + `inspect_artifact` summary)** — verified 281 nodes / 202 files / 79 directories, **0 integrity contradictions** (SHA-256 `45b15e4afd02d69648300c503504b2e412bc6cffa3fc78f00bf4ebaea2538140`, evidence ID `ev_6ffd98b4bc53a693cfe1ac847a2584c7f765fcc5bca7fc4c09324b69b84213e1`). Studied `docs/ARCHITECTURE.md`, `src/db/schema.ts`, and `package.json`. Adopted: uniform `{ ok, data, error, meta }` API envelope, `defineRoute(roles, handler)` server-side RBAC wrapper, unpredictable opaque `qr_token` design, DB-level `UNIQUE(session_id, member_id)` atomic duplicate scan prevention, closed sessions preserving history, and Excel/CSV import/export architecture.
  - *Licensing note*: No root LICENSE file; architectural patterns were re-implemented cleanly.

### Additional Repositories & International Software Researched
- **OpenATS** (Apache-2.0): modular monolith recruitment pipeline, scorecards, public application portal.
- **Plane** (AGPL-3.0): task status grouping, multi-view list/board parity, docs linked to live work.
- **Cal.com / cal.diy** (MIT community): collective/binome scheduling concepts (excluded multi-tenant SSO/billing).
- **Formbricks** (AGPL-3.0): config-driven dynamic forms concept.
- **BlockNote** (MPL-2.0 core): typed JSON block document model for Rapport.
- **Frappe HR / OrangeHRM** (GPL-3.0): member lifecycle & attendance integration (excluded payroll, taxes, contracts, insurance).
- **NocoDB** (SUL v1.0) & **Metabase** (AGPL-3.0): table filtering and department rollup concepts only.
- **shadcn/ui** (MIT): accessible component patterns.
- **Linear, Ashby, Greenhouse, Notion, Lattice, 15Five**: keyboard `Ctrl+K` command search, interview scorecards, block docs, fair periodic evaluations with contextual feedback.

---

## 3. Unified Database Schema (23 Tables)
Located in `src/db/schema` (`SCHEMA_SQL` in `src/db/client.ts`):
`academic_years`, `users`, `sessions`, `departments`, `subdivisions`, `members`, `member_timeline`, `member_documents`, `activities`, `tasks`, `recruitment_campaigns`, `candidates`, `interview_binomes`, `interviews`, `attendance_sessions`, `attendance_records` (unique `(session_id, member_id)`), `reports`, `report_templates`, `evaluation_campaigns`, `evaluations` (unique `(campaign_id, member_id)`), `alerts`, `audit_logs`, `system_settings`.

---

## 4. Security Architecture
- Strictly HR-only internal workspace; no public signup; ordinary members have no accounts.
- Server-side SSR redirect (`requirePageUser`) protects every `(app)` route; every `/api/*` endpoint enforces role checks via `defineRoute(roles, handler)`.
- Passwords hashed with `bcryptjs` (cost 10); session tokens stored only as SHA-256 hashes; 48-hour expiry; automatic cleanup on logout/disable.
- Rate limiting on `/api/auth/login` and `/api/public/apply/[slug]`.
- QR codes contain only opaque random tokens (`HOI-...`), never PII.
- Spreadsheet exports neutralize formula injection (`=`, `+`, `-`, `@`).
- Backups omit password hashes and session tokens.
- External AI receives only aggregate department/module counts, never individual names or contacts.

---

## 5. Known Limitations & Future Recommendations
- **Email delivery**: Acceptance/rejection emails and reminders are currently prepared as structured workflow states; connect Resend or SMTP in a future update when club mail credentials are ready.
- **Backup restoration UI**: JSON backup export is implemented and verified; add a transactional JSON restore uploader with admin confirmation preview before large-scale production rollout.
- **Drag-and-drop Kanban**: Stage/status transitions currently use crisp instant dropdowns and click modals for full accessibility and mobile usability; optional pointer drag-and-drop can be added later.
- **Production storage**: Uses local SQLite file (`data/hoi-hr.db`); for serverless platforms without persistent disks (e.g. Vercel), swap `src/db/client.ts` to Turso (`@libsql/client`) or PostgreSQL.

---

## 6. External Services Requiring Optional Configuration
| Service | Required? | Env Vars |
| --- | --- | --- |
| AI Provider (Gemini / OpenAI / Ollama) | Optional (local live-data engine runs free with zero key) | `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL` |
| HTTPS Cookie Flag (Production) | Recommended in prod | `COOKIE_SECURE=true`, `SESSION_SECRET=<random 64 hex>` |
| Demo Login Hints | Disable in prod | `NEXT_PUBLIC_DEMO_MODE=false` |
