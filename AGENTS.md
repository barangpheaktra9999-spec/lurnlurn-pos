# Project: Phone POS (offline-first)

## Goal

A mobile-first Point of Sale app for small shops in Cambodia.
Works fully offline. Later packaged as an Android APK with Capacitor.

## Stack (do not change without asking)

- React (functional components + hooks) + Vite, JavaScript (no TypeScript)
- Dexie (IndexedDB) for storage
- vite-plugin-pwa for offline
- Capacitor for the Android APK
- Plain CSS (one global file + small component CSS). No UI library.
- NO backend in v1.

## Architecture rules

1. Layers: UI -> hooks -> db repositories -> Dexie. Never import Dexie in a component.
2. Money is stored as integer cents. Convert only when displaying (src/utils/money.js).
3. Currency: USD main, show Riel too. Rate 4100 KHR = 1 USD (stored in settings). Round Riel to nearest 100.
4. A Sale stores a COPY of item name and price (so old sales never change).
5. All text comes from src/i18n (km and en). No hard-coded UI text. Default language: km.
6. Escape nothing manually: render text through React only. Never use dangerouslySetInnerHTML.
7. Mobile first: big touch targets (min 44px), one-hand use, bottom tab bar.

## Folder structure

src/db, src/hooks, src/screens, src/components, src/i18n, src/utils
(see README for details)

## Data model

Product { id, name, priceCents, createdAt }
SaleItem { productId, name, priceCents, qty }
Sale { id, createdAt, items[], totalCents, cashCents, changeCents }
Setting { key, value }

## Screens

1. Sell: product grid, cart (qty +/-), total in USD and Riel, Pay modal (cash received, change), confirm saves a Sale.
2. Products: add, edit, delete products.
3. Sales: today's sales list, today's total, export all data as JSON (backup).

## Working rules for the AI

- Work in PHASES (0 to 7). Finish one phase, then STOP and tell me how to test it.
- Do not start the next phase until I say "next".
- Give complete files, not snippets. Show the file path above each file.
- Keep code simple. Add short comments for beginners.
- After each phase, explain in simple English AND Khmer: what you built and why.
- If a request breaks a rule above, tell me before doing it.
- No new packages without asking.

## Definition of done (per phase)

Code runs with no console errors, and the phase check passes:
0 dev server shows a page | 1 add/read product works | 2 language toggle + money format
3 full sale with change | 4 product CRUD updates Sell screen | 5 correct daily total + JSON export
6 works offline | 7 APK installs on Android

## Roadmap (build in order, never skip ahead)

v1 Core: Phases 0-7 (see above).
v2 Competitive:
8 Stock: product stock count, auto-reduce on sale, low-stock warning
9 Discounts: per-item and whole-bill (percent or amount)
10 Barcode: scan with phone camera (BarcodeDetector API, fallback library), barcode field on product
11 KHQR: generate payment QR for the bill total (USD and KHR); mark sale as paid by KHQR manually in v2
12 Receipt: Khmer + English receipt, share as image/PDF, Bluetooth printing via Capacitor plugin
13 Cashier PIN + roles (owner, cashier), shift open/close, sales charts, dark mode
v3 Advantage: Phases 14+ need a backend (Node, Prisma, PostgreSQL), written as a separate plan.
Cloud sync, Telegram daily report, multi-store, loyalty points, AI insights.

## Quality rules for competitiveness

- Speed: adding an item to the cart must feel instant (under 100 ms). No loading spinners on the Sell screen.
- Never lose data: write each sale to the database BEFORE showing "Sale saved".
- Works offline for every v1 and v2 feature.
- Accessible: large text option, high contrast, works on small low-cost Android phones.
- Every new feature needs its own phase check before moving on.

## v2.2 additions (built after Phase 13; the data model grew)

- Customer { id, name, phone, balanceCents (debt), points } + CustomerTx (credit, payment, points movements)
- Product gains: costCents, expiresAt, supplier, options[{name, required, choices[{label, priceCents}]}]
- Sale gains: customerId/Name, creditCents, payments[], redeemCents, pointsEarned/Redeemed, vatCents/vatMode/vatPercent, refunds[], creditRefunded; SaleItem gains costCents, category
- New tables (Dexie v4): customers, customerTx, expenses, stockIns, holds, audit
- Features: customers + credit, cost/profit/expenses, hold bills, product options, quick item, CSV import, Code 128 labels, loyalty points, VAT (off/add/included), split + credit payment, partial refund, reports (hour/category/cashier), Z-report print, restock log/expiry/shopping list, auto-lock, audit log, cashier discount limit, Khmer numerals, best sellers first, onboarding.
- Not built: tips (skipped on purpose), Telegram reports and anything that needs a backend.
