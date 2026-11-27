# MRS Bearings CRM frontend

React, Vite and TypeScript. It runs on a mock API, with no backend needed yet.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:5173. On the login page, click a role to fill in a demo account, then sign in. The demo password is `demo1234`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server |
| `npm run build` | Type-checks and builds to `dist/` |
| `npm run lint` | Runs ESLint |
| `npm run format` | Runs Prettier on `src/` |

## Moving to the real backend

All data goes through `src/lib/api.ts`, whose functions match the planned `/api/v1` endpoints. To connect the backend, replace the function bodies with HTTP calls and keep the same return shapes.

The mock is for demos only:

- Sign-in is fake, and the password is in the client code.
- Data is stored in the browser's `localStorage`.
- Permission checks run in the browser, so they protect nothing. The backend must enforce them on every API.
