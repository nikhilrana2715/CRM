# MRS Bearings CRM

CRM application for **MRS Bearings Private Limited**: Leads, Accounts, Contacts, Opportunities, Activities, Sales, Support, Reports and Admin.

> Status: frontend complete on a mock API. Backend, database and real auth are not built yet.

## Quick start

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. On the login page, pick a role to fill in a demo account. Demo password: `demo1234`.

## Repository layout

| Path | What it is |
|---|---|
| [`CRM_Application_A_to_Z_Roadmap.md`](CRM_Application_A_to_Z_Roadmap.md) | Full requirements and roadmap (source of truth for scope) |
| [`CLAUDE.md`](CLAUDE.md) | Project memory: decisions, status, session log |
| [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) | Design system: brief, tokens, contrast, components, changelog |
| [`docs/user-guide/`](docs/user-guide/) | User guide screenshots and sample leads import CSV |
| [`frontend/`](frontend/) | The React app ([frontend README](frontend/README.md)) |

## Stack

React 19, Vite 8, TypeScript 6, Tailwind 4, Radix UI, Lucide, React Hook Form + Zod 4, TanStack Query, Zustand, Recharts 3, React Router 7, Sonner.

## Important notes

- **Mock API:** all data goes through `frontend/src/lib/api.ts` and is stored in the browser's `localStorage`. Replace those function bodies with HTTP calls when the backend exists.
- **Demo auth only:** sign-in is fake and the demo password is in client code. Do not deploy this as-is with real data.
- **Demo data is fictional,** except the CRM Manager name. Demo emails use the reserved `mrsbearings.example` domain.

## Not done yet

- Backend, database, real auth, file storage
- Automated tests (Vitest, Testing Library, Playwright)
- Editable pipeline stages; timezone and currency settings applied to screens

## License

Apache 2.0. See [LICENSE](LICENSE).
