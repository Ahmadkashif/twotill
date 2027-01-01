# Status

Version 0.1, 2027-01-01. Each acceptance criterion in `docs/PRODUCT.md`, with its proof.

| # | What must be true | Proof |
|---|---|---|
| 1 | Both sides add up to the cent | `tests/unit/engine.test.ts`, "the counter case, by hand" and "takes the later fee off the plan's payment only" |
| 2 | The patient's side is never hidden when it costs the store | `tests/unit/engine.test.ts`, "still shows the patient's saving when the store would keep less in cash" |
| 3 | Medicaid is never compared | `tests/unit/engine.test.ts`, "never compares Medicaid, whatever else is given or missing"; `tests/api/book.test.ts`, "the sample fills every page" |
| 4 | Every plan type is tested with its cautions | `tests/api/book.test.ts`, "every kind of plan, with what goes with it" |
| 5 | The later fee is an estimate with its range and number of lines | `tests/api/book.test.ts`, "a later fee is learned from the plan's own remittances"; `tests/unit/engine.test.ts` for too few lines |
| 6 | A cash price below the price on the claim is marked | `tests/unit/engine.test.ts`, "warns when cash is below the usual and customary price on the claim" |
| 7 | An old or missing cost gives no answer | `tests/api/book.test.ts`, "every missing number has its own reason, and each reason has words" |
| 8 | Cash below cost is marked as a loss | `tests/unit/engine.test.ts`, "marks a loss on either side" |
| 9 | What cash gives up is said | `tests/unit/engine.test.ts`, "each kind of plan carries its own cautions"; the pharmacist's journey |
| 10 | Pasted rows with a screen for bad lines, and no names | `tests/unit/paste.test.ts`; the pharmacist's journey corrects a line |
| 11 | A decision needs a person and keeps its amounts | `tests/api/book.test.ts`, "a decision keeps its amounts when the cost changes"; `tests/api/decided.test.ts` for deleting |
| 12 | The patient's sheet has the same amounts, and not the store's cost | `tests/api/book.test.ts`, "the whole way", which reads the PDF; `docs/screenshots/two-prices.pdf` |
| 13 | One workspace never sees another's data | `tests/api/isolation.test.ts`, every route |
| | Days go by the store's own clock, also in the evening | `tests/api/zone.test.ts` |

## Limits

- No pharmacy has used it. Nothing has been measured on real claims or remittances.
- No real NADAC file was tried. The reader follows the published column names and is tested on made-up rows.
- The learned fee was checked on made-up plans only.
- No live link to a pharmacy system. Claims, costs and remittances come in as files or pasted rows.
- Fees that a plan takes as one sum for a quarter count only if the store spreads them over the claims.
- It doesn't know how far a patient is from the deductible.
- Names are refused by the column's title. A name typed into a note, or under another title, is not caught.
- A plan is known as Medicaid by its name or by a person's mark. Someone can mark it wrongly.
- A new store starts in the time zone of the browser that made it, if that zone has the same clock as one on our list. Otherwise it is Eastern until someone saves another with the price rule.
- The Docker image was built and opened on one computer (January 1, 2027). It has not run on a hosted server.

## Before launch, for the owner

- [ ] **HIPAA.** A business associate agreement for stores, one with the host, and a security review. No real prescriptions before that.
- [ ] A pharmacy lawyer's review of `/privacy` and `/terms`, which are drafts, and of the wording on Part D, plan contracts and state law.
- [ ] Trademark search for "Twotill". It is a working name.
- [ ] `AUTH_SECRET`, `APP_URL`, `CONTACT_EMAIL`, `SMTP_URL`, `MAIL_FROM`, the Stripe keys, and two monthly prices in Stripe.
- [ ] Without `CONTACT_EMAIL` and `SMTP_URL`, contact messages wait in the outbox. Read them with `npm run outbox`.
- [ ] One real NADAC file through the reader.
- [ ] One store that runs the test at the end of `docs/METHOD.md`.
- [ ] A server with an encrypted disk and daily backups.

## Changed in the shared kit

`scripts` is unchanged. In `src/server`, only `zone.ts` is ours: the store already had a time zone, saved with its price rule, so there is no second setting. `migrations/0102_first_zone.sql` keeps the zone of the browser that made the workspace. The kit's tests point at fills and plans, as its guide asks. `tsconfig.json` asks for ES2024, for `Map.groupBy`. In `tests/e2e/helpers.ts`, `signIn` accepts any address under `/app`. `next.config.ts` sends each page title with the page (`htmlLimitedBots`).
