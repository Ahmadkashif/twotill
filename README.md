# Twotill

For independent pharmacies. Each prescription is shown twice: what the patient pays and what the store keeps on insurance, and the same in cash at the store's own price.

It says when cash is less for the patient, also when that costs the store money. It never says "switch". A named person decides, and the patient gets a sheet with both prices.

## Run it

Needs Node 24.

```sh
npm ci
npm run build && npm start   # http://127.0.0.1:5210
```

Or `docker compose up --build`. For work on the code: `npm run dev`. The database makes itself on the first start.

- **Sample:** press "Open a sample store" on the home page, or run `npm run seed` for a sample account. A made-up store with two months of fills, seven plans and refills due.
- **Settings:** copy `.env.example` to `.env`. Without keys it still works: no payments, and emails go to an outbox that `npm run outbox` prints.
- **Health check:** `/api/health`.
- **Backup:** `npm run backup` copies the database and files while the server runs. To restore, stop the server, put the copy in `DATA_DIR` and start it.

**Don't put real prescriptions in it yet.** A prescription number with a drug and a date is health data. See "Before launch" in `STATUS.md`.

## Test it

```sh
npm run typecheck
npm test                              # engine, API and isolation tests
PW_CHANNEL=chrome npm run test:e2e    # whole journeys on laptop and phone, with axe
```

## What is measured, and what isn't

The sums are tested by hand to the cent. The later fee, which each plan takes back after the sale, is learned from the store's own remittances. On **made-up plans** that came closer than one fee for all plans:

| Lines from the plan | Its own lines | All plans together |
|---|---|---|
| 20 | off by 57 cents | off by $1.32 |
| 50 | off by 57 cents | off by $1.23 |
| 100 | off by 57 cents | off by $1.12 |

We made those plans so that each has a steady fee, so this only checks the arithmetic. **Nothing has been measured on real claims, real remittances or a real public price file.** `docs/METHOD.md` has the sums, the limits and the first real test to run.

## How it is built

- `src/engine/` has the money, the cash price, the later fees and the two sides. Plain TypeScript with no web or database code, so it also runs in the browser on the home page.
- `src/product/` joins it to the database: fills, costs, plans, remittances, decisions, the pasted table reader and the patient's PDF.
- `src/server/` is the shared kit for accounts, workspaces, files, share links and plans.

See `STATUS.md` for what is proven and what is missing, `DATA_LICENSES.md` for sources, `docs/PRODUCT.md`, `docs/MARKET.md`, `docs/METHOD.md` and `brand/BRAND.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
