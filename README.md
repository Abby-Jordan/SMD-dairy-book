# Dairy Ledger (Full-Stack)

Modern dairy business manager with a React front-end and Express API backed by a free, file-based SQLite database. All UI actions now hit real endpoints so every button and form is functional.

## Stack
- Front-end: React 19, Vite, Tailwind, Wouter, TanStack Query, Zustand (for session)
- Back-end: Express, TypeScript, SQLite (better-sqlite3), bcrypt
- Validation/Types: Zod + shared schemas

## Quick Start
1. Install deps (Node 18+):
   ```bash
   npm install
   ```
2. Run dev server (serves API + client on one port):
   ```bash
   npm run dev
   ```
3. Open the preview (or http://localhost:5000). The first run seeds:
   - User: `owner@dairybook.com` / `password`
   - Sample shop and customers.

## Using the App
- **Login** with the seeded credentials (or register a new account with email/password/name).
- **Select a shop** (or create one) on the Shops screen; this locks the context for dashboard, customers, and daily entries.
- **Customers**: search/filter, add new customers with opening balance, view details.
- **Daily Entry**: record income/outcome transactions per day and track milk provider entries; totals update live from the database.
- **Dashboard**: shows counts and aggregates based on your saved transactions/customers.

## Data & Database
- Database lives at `data/dairybook.db` (auto-created).
- Schema: users, shops, customers, transactions, milk_entries.
- Seed data runs automatically when the DB is empty.
- All API routes are namespaced under `/api`.

### Key API Endpoints
- `POST /api/auth/login` `{ email, password }`
- `POST /api/auth/register` `{ email, password, name }`
- `GET /api/shops?ownerId=...`, `POST /api/shops` `{ name, address, ownerId }`
- `GET /api/customers?shopId=...`, `POST /api/customers` `{ shopId, name, phone?, address?, balance? }`, `GET /api/customers/:id`
- `GET /api/transactions?shopId=...&date?=YYYY-MM-DD`, `POST /api/transactions` `{ shopId, date, type, category, amount, description? }`
- `GET /api/milk-entries?shopId=...&date?=YYYY-MM-DD`, `POST /api/milk-entries` `{ shopId, provider, date, timeOfDay, litres, fat?, rate? }`

## Managing Data
- Data persists locally in SQLite; to reset, delete `data/dairybook.db` and restart `npm run dev` (it will reseed).
- You can extend tables or add new ones in `server/db.ts` and mirror the types in `shared/schema.ts`.

## Deploying/Publishing
- Production build: `npm run build` then `npm start` (serves compiled server + static client).
- The app listens on `PORT` (default 5000). Ensure the `data/` directory is writable wherever you deploy.
- No paid services are required; SQLite runs locally/on-host for free.

## Project Structure
- `client/` – React UI
- `server/` – Express API + SQLite storage
- `shared/` – Shared Zod schemas/types
- `data/` – SQLite database file (auto-created)

## Troubleshooting
- If login fails, ensure the server console shows the API starting and the seed user created.
- For type errors, run `npm run check`.
- For a clean DB, delete `data/dairybook.db` and restart the dev server.

