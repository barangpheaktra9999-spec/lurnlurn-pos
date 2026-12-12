# v3 plan (Phases 14+) - needs a backend, NOT started

Stack proposal (needs your approval first): Node + Fastify, Prisma, PostgreSQL, JWT auth.

| Phase | Feature | Notes |
|---|---|---|
| 14 | Backend skeleton + auth | Users/stores tables, login API, move PIN roles to server accounts |
| 15 | Cloud sync | Offline-first: app keeps writing to Dexie; a sync queue pushes sales/products when online. Sales are append-only (no conflicts); products use last-write-wins with updatedAt |
| 16 | Multi-store | storeId on every row, owner dashboard across stores |
| 17 | Telegram daily report | Server cron builds the daily total (USD + KHR) and sends via Telegram Bot API |
| 18 | Loyalty points | Customer table (phone number), points per dollar, redeem as a bill discount |
| 19 | AI insights | Weekly summary of best sellers, slow stock, busy hours (Claude API, server side only) |

Rules carried over: money in integer cents, sales store copies of name/price, app must still work 100% offline.
