# What the app expects from the backend (for the backend team)

The app is **offline-first** and is finished on the front-end side for: account/plan display, service-fee payment
instructions, an inbox of messages, and update notices. It currently shows **sample data** (Settings -> Account ->
"Preview with sample data"). Nothing here talks to a server yet. This document lists the data the screens need and the
two functions the sync/push code should call. **Endpoint names and auth are yours to decide.**

## 1. Account object (one per shop)

Stored on the phone in `settings.account`, so it works offline and survives restarts. The app validates it
(`src/utils/account.js` -> `validateAccount`); invalid data is rejected and nothing changes.

```json
{
  "shopCode": "LL-0001",
  "plan": { "name": "Standard", "priceCents": 500, "periodMonths": 1 },
  "expiresAt": 1797000000000,
  "graceDays": 7,
  "payment": {
    "bankName": "ABA Bank",
    "accountName": "LurnLurn Co., Ltd",
    "accountNumber": "000 123 456",
    "khqr": "<optional KHQR payload string; the app draws the QR>",
    "reference": "LL-0001"
  },
  "support": { "phone": "012 345 678", "telegram": "@lurnlurn_support" },
  "history": [{ "id": "p3", "paidAt": 1794400000000, "amountCents": 500, "months": 1 }]
}
```

* All times are **milliseconds since 1970 (UTC)**. Money is **integer cents (USD)**.
* `expiresAt` is required. Everything else is optional (defaults are applied).
* Keep `history` to the last ~60 payments.

**Status shown to the owner** (computed on the phone from `expiresAt` and `graceDays`):

| State | When | What the user sees |
|---|---|---|
| active | more than 7 days left | green "Active" card |
| soon | 7 days or less left | gold reminder banner on every tab |
| grace | expired, still inside `graceDays` | orange banner |
| overdue | after the grace period | red banner |

**The app never blocks selling and never deletes data**, whatever the state. It only reminds. If the company wants a
hard lock later (e.g. read-only after 30 days), that is a product decision to make together; it is easy to add.

## 2. Inbox messages (announcements, update notices, billing reminders)

```json
{
  "serverId": "msg_2026_12_12_001",
  "type": "announcement",
  "title": { "en": "Holiday support hours", "km": "ម៉ោងគាំទ្រ..." },
  "body":  { "en": "Support is open 8:00-12:00.", "km": "..." },
  "url": "https://example.com/more-info",
  "createdAt": 1797000000000
}
```

* `type`: `announcement` | `update` | `billing` | `tip` (decides the icon and the action button).
* `serverId` must be **unique and stable**: the app stores each `serverId` once, so re-sending is safe.
* `url` is optional and **must be https** (anything else is dropped).
* Text is capped at 600 characters per field. Provide `km` and `en`; the app shows the user's language.
* A `billing` message gets a "View account" button; an `update` message gets "View update" when a newer APK exists.

## 3. Where your code plugs in (two functions)

```js
import { saveAccount } from './src/db/accountRepo'    // call after each successful sync
import { receiveMessage } from './src/db/messageRepo' // call for each message from sync or push
```

Both validate their input and throw on bad data. Both are safe to call repeatedly.
The UI updates by itself (the screens watch the local database).

## 4. App updates

Already working without a backend: the app reads `version.json` from GitHub Releases
(`npm run ship -- X.Y.Z "notes EN" "notes KM"` publishes a release). When the backend exists you can also push an
`update` message so the shop sees the notice in its inbox immediately.

## 5. Push notifications (when the phone is closed)

Needs Firebase Cloud Messaging plus one Capacitor plugin (a new package: ask the app owner first).
Suggested payload: send the message object from section 2 as the FCM `data` payload; the app's push handler calls
`receiveMessage(data)`. Messages that arrive while the phone is offline should be fetched on the next sync.

## 6. Security notes

* The phone's clock decides "expired", so a user who changes the date could extend a plan. If this matters, have the
  backend sign the account object and let the app verify it, or re-check on every sync (tell the app owner).
* Only `https` links are ever opened. Contact fields are stripped of unusual characters.
* Never send secrets (API keys, other shops' data) in these objects: they are stored in the phone's database.

## 7. Not built yet (needs the backend)

Cloud sync of sales and products, multi-device, live payment status from the bank (ABA PayWay etc.),
remote lock/unlock, admin dashboard. See `docs/v3-plan.md`.
