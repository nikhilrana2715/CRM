# CRM Application - project memory

Read this first in every new session. Update it at the end of every session (or when the user asks), so that work can resume quickly.

## User preferences

- Language: Hinglish in chat. Code, comments and docs in English.
- Reply style: `/caveman` (terse) was switched on in session 1. Ask or re-apply if the user invokes it again.
- Design work follows `/design-system-start`: product brief -> rules -> components -> organized library -> changelog.
- Source of truth for scope: `CRM_Application_A_to_Z_Roadmap.md`. Read the relevant section before building a module.
- Keep this file updated with what was asked, decided and done, as the user requested.

## Project summary

CRM for **MRS Bearings Private Limited**. CRM Manager: **Shilpa Gohil**. Covers Leads, Accounts, Contacts, Opportunities, Activities, Sales, Support, Reports, Admin.
Design direction: low-glare and calm, using the MRS brand: warm greys, logo charcoal, logo red for primary actions. No pure-white page background.

## Where things are

- GitHub: https://github.com/nikhilrana2715/CRM (branch `main`, Apache 2.0 licence from the repo's initial commit). Root `README.md` is the repo front page.
- `CRM_Application_A_to_Z_Roadmap.md`: full requirements (Hindi/English).
- `docs/DESIGN_SYSTEM.md`: product brief, tokens, contrast results, component names, do/don't, changelog.
- `frontend/`: the app. Run with `cd frontend && npm run dev`, then open http://localhost:5173. Demo password: `demo1234`.
- `frontend/src/lib/api.ts`: mock API. **Swap this file's bodies for HTTP calls when the backend exists.**
- `frontend/src/lib/mock/seed.ts`: fictional demo data. Bump `DB_VERSION` when its shape changes.
- `frontend/src/lib/permissions.ts`: role -> permission matrix.
- `frontend/src/styles/index.css`: design tokens.
- `frontend/src/lib/brand.ts` and `frontend/public/brand/`: company name and logo files.
- `docs/user-guide/`: guide screenshots and the sample import CSV. The guide itself is the Claude Doc "MRS Bearings CRM: User Guide": https://claude.ai/artifact/PJSa9pDY1j6ZFdNSTc4PCJ
- `frontend/src/components/`: `ui/` primitives, `shared/` CRM components, `layout/` app shell.
- `frontend/src/features/`: one folder per module.

## Stack

React 19, Vite 8, TypeScript 6, Tailwind 4, Radix (shadcn/ui style, written by hand, not through the CLI), Lucide, React Hook Form + Zod 4, TanStack Query, Zustand, Recharts 3, React Router 7, Sonner.

## Decisions

- **Frontend first, on a mock API.** No backend exists yet. The roadmap's preferred order puts the backend first, but the user asked for the frontend.
- **Mock enforces the rules** (permissions, record ownership, stage transitions, rollback on failure), so those UI paths are real. The backend must enforce them again; the browser copy protects nothing.
- **Demo auth only.** Only the mock user id is stored, in sessionStorage. Real auth should use an HttpOnly cookie session (roadmap section 11).
- **Palette:** v2.0 replaces the roadmap's sage palette with the MRS brand, as the user asked for a full rebrand. Details are in `docs/DESIGN_SYSTEM.md`.
- **Name and logo:** MRS Bearings Private Limited, from the logo the user supplied. Only Shilpa Gohil is a real name in the demo data. Other staff, customers and amounts are fictional; demo emails use the reserved `mrsbearings.example` domain.
- **Assumed role limits:** the roadmap gives only a short role table, so `permissions.ts` fills in details. Example: only Super Admin manages users and settings. Confirm with the user or business.
- **Revenue** currently means the value of Won deals. The roadmap says the real definition depends on accounting policy.

## Status

Done (session 1, 2026-11-07):

- Design system v1.0 and all roadmap screens: Login, Forgot Password, Dashboard, Leads + detail, Accounts + detail, Contacts + detail, Opportunities (board + table), Activities (list + calendar), Sales, Support, Reports, Users & Roles, Audit Log, Settings, 404, Unauthorized, Error.
- Tested with Playwright in Chromium: all screens at desktop, main screens at mobile, the lead -> convert -> won flow, role blocks, import/export, kanban drag. Those test scripts were throwaway and are not in the repo.

Not done:

- Backend, database, real auth, real file storage. Roadmap sections 9 to 11, and the next big step.
- Automated tests in the repo (Vitest, Testing Library, Playwright; roadmap section 13).
- Figma files; UAT with real users.
- Figma motion work: the user invoked `/figma:figma-use-motion` in session 2 without saying what to animate, so nothing was made. Ask them.
- Editable pipeline stages (shown read-only in Settings, because they need the backend).
- Timezone and currency settings save, but screens always show INR and browser-local time.
- Main JS bundle is about 225 KB gzipped. Vite warns about it; acceptable for an internal tool for now.

## Session log

### Session 1 (2026-11-07)

User asked: create this file and keep chat information in it; read the CRM roadmap; build the frontend from it, using `/caveman` and `/design-system-start`. All of that was done. See Status for what remains.

### Session 2 (2026-11-07)

User asked: rebrand for MRS Bearings Private Limited, use the supplied logo, name the CRM Manager Shilpa Gohil, and make a how-to-use document with screenshots. All done: design system v2.0, bearing-industry demo data (`DB_VERSION` 2), and the user guide with 42 annotated screenshots, tested by driving the app in Chromium. Also fixed the collapsed sidebar icons and "1 deals".

### Session 3 (2026-11-27)

User asked: read this file and run the app (ran on port 5174, since 5173 was held by an old node process); push the project to GitHub with the MD files. Done: `git init`, root `.gitignore`, `.gitattributes` and `README.md` added, committed on top of the repo's initial commit (kept its LICENSE), and pushed to `main`.
