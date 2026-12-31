# How the sums work

The code is in `src/engine/`. It has no web or database code, and the home page runs the same functions in the browser.

## The two sides

For one fill, in whole cents:

- **Insurance.** The patient pays the copay. The store keeps copay + plan's payment - drug cost - later fee.
- **Cash.** The patient pays the store's own price. The store keeps that price - drug cost.

The patient's difference is copay - cash price. Up to 50 cents counts as the same. A store can change that.

Worked by hand: copay $20.00, plan pays $6.40, cost $8.10, later fee 8.5%. The fee is $0.54, so the store keeps $17.76. In cash at cost plus 50% plus $6.00 the price is $18.15, rounded up to $18.25, and the store keeps $10.15. The patient saves $1.75 and the store gives up $7.61.

## The cash price

The store sets steps by cost, each with a percent and a fee, a lowest price and a rounding. A dearer drug never gets a lower price than a cheaper one: just past the edge of a step the price holds until the next step catches up.

## The drug cost

The cost on the claim if there is one. If not, the newest line in the store's own cost list on or before the fill date. If that is missing or older than the store's limit, the public average (NADAC), marked as such. If that is too old as well, there is no answer.

NADAC is the average that pharmacies in a voluntary federal survey paid. It leaves out rebates.

## The later fee

For each plan, over the last 12 months of remittances: (what it said it would pay - what it had paid in the end) / what it said it would pay. Dollars are added up first, so a large claim weighs more than a small one. The page shows the range that holds eight in ten of the past lines.

Under 20 lines from a plan we use all the store's plans together and say so. Under 20 in all we count no fee and say that. The fee is taken on the plan's payment only, never on the copay.

### Checked on made-up plans only

`node tools/fee-check.mjs` makes up six plans that take back 0% to 15%, with lines spread around each plan's fee, and asks how far off the next fill's fee is.

| Lines from the plan | Off by, its own lines | Off by, all plans together | Next fee inside the range |
|---|---|---|---|
| 20 | 57 cents | $1.32 | 75% |
| 50 | 57 cents | $1.23 | 80% |
| 100 | 57 cents | $1.12 | 82% |

With 20 lines the range is a little too narrow: it promises eight in ten and holds 75%. We made the plans up so that each one has a steady fee of its own, so a plan's own lines were bound to win. This tests the arithmetic. It says nothing about real plans.

## What gives no answer

Medicaid, always and before anything else is looked at. A plan nobody has marked yet. No copay, no plan payment, no cost, or a cost that is too old.

## What a fill warns about

- The cash price is below the usual and customary price sent on the claim.
- Cash may not count toward a deductible or yearly limit, and the plan's check against other drugs doesn't run.
- Medicare Part D, other government plans and controlled drugs, each in its own words.
- A loss on either side.
- A later fee that is unknown, or borrowed from other plans.

## What has not been measured

- **No real claims or remittances.** We don't know how often cash is less at a real store, or how steady a real plan's fee is.
- **No real NADAC file.** The reader is built from the published column names and tested on made-up rows.
- Fees that come as one sum for a quarter are counted only if the store spreads them over that quarter's claims.
- The patient's deductible, wholesaler rebates, vials, labels and staff time are left out.

## The first real test to run

Take a year of one store's claims and remittances without names. Learn the fees on the first nine months and freeze them. Then compare the expected fee with the real one on the last three months, against two simple ways: no fee at all, and one fee for all plans. If a plan's own lines don't beat one fee for all, take that part out.
