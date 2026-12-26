# AshPro Frontend (Next.js 16 + React 19 + TypeScript)

Talks only to the AshPro API. It has no database client and no secrets.

## Setup

```bash
cp .env.example .env.local    # NEXT_PUBLIC_API_URL=http://localhost:5257
npm install
npm run dev                   # http://localhost:3000
```

| Variable | Required | Notes |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | yes | API origin without `/api/v1`. Inlined at build time. |
| `NEXT_PUBLIC_API_TIMEOUT_MS` | no | Request timeout, default 20000. |

Company name, contacts, currency, locale and every dropdown come from `GET /api/v1/reference-data` (database tables), not from env or code.

## Scripts

- `npm run dev`, `npm run build`, `npm run start`
- `npm run lint`, `npx tsc --noEmit`

## Conventions

- `src/app/**/page.tsx` are thin routes that re-export a page from `src/features/*`.
- Tables use the column-driven `DataTable`; CSV export uses the same column definitions.
- Forms use `FormModal` + `useForm`; money inputs use `MoneyFields`; cancel flows use `useVoidDialog`.
- Server-side paging, search and filters go through `usePagedList`; one-off loads use `useQuery` (abortable).
- Styling lives in `globals.css` classes; no per-page inline styles.
- Auth state is a session cookie set by the API; nothing is stored in `localStorage`.
- Gate UI by permission codes from `lib/contract.ts`; the API enforces the same permissions.
