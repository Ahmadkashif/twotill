# Market check: Twotill

Seen on 2026-12-31. "Our estimate" marks numbers that are ours and not a source's. "(summary)" marks a source that we read only as a search summary and not in full. All of them are, so open them before you quote them.

**In short: many buyers, little time, and tight money.** We expect about 110 stores in the first two years, about $170,000 a year at the chosen price. The hard part is the reason to pay: when cash is less for the patient, the store often keeps less too.

## Who buys

The owner of an independent pharmacy, who usually works behind the counter as well.

- There were 18,988 independent pharmacies in 2026 and 18,960 in 2025. The average one filled 65,795 prescriptions in 2025, about 81% of them generic. Government programs pay for nearly half ([Drug Topics on the NCPA Digest 2026](https://www.drugtopics.com/view/independent-pharmacies-remain-resilient-essential-community-providers-ncpa-2026), summary).
- The year before, Part D and Medicaid together were 52% of prescriptions ([NCPA Digest 2025](https://ncpa.org/newsroom/news-releases/2025/10/19/ncpa-releases-2025-digest-report), summary).
- **Not known:** what share of fills would be less in cash at a store's own price. The nearest number is old and different: in 2013 claims the copay was above what the insurer paid for the drug on 23% of fills, and 28% of generic ones, by $7.69 on average ([USC Schaeffer Center](https://schaeffer.usc.edu/research/overpaying-for-prescription-drugs/), summary).

## The job today

The pharmacy system warns when a claim pays below cost at that minute. Someone looks up a cash price when a patient complains. Later fees arrive in remittances and are looked at once a month, or by an outside service.

In a survey of January 2025, 40.8% of owners said that more than 40% of their Part D fills paid less than the public average cost ([NCPA member survey](https://ncpa.org/sites/default/files/2025-01/1.27.2025-FinalExecSummary.NCPA_.MemberSurvey.pdf), summary). That is a survey of members and not a count of claims.

## The rules that shape it

- Two laws of 2018 stop plans from forbidding a pharmacist to say that cash is less: one for [Medicare](https://www.govinfo.gov/app/details/PLAW-115publ262) and one for [other plans](https://www.govinfo.gov/app/details/COMPS-14304) (summary).
- Medicaid patients generally can't be charged more than their set share for a covered drug ([42 CFR 447.15](https://www.ecfr.gov/current/title-42/section-447.15), summary). We compare nothing for them.
- The price on the claim matters. Kmart paid $32.3 million in a case about sending government plans a higher "usual and customary" price than its real cash price. It admitted nothing ([Justice Department](https://www.justice.gov/opa/pr/kmart-corporation-pay-us-323-million-resolve-false-claims-act-allegations-overbilling-federal), summary). Many plans already charge the patient the lower of the copay and that price. So a cash price below the copay may mean that the price on the claim is wrong, and Twotill says so on the fill.
- Whether cash counts toward a Part D patient's yearly limit has changed over the years, and the summaries we read don't agree ([CMS manual, chapter 14](https://www.cms.gov/Medicare/Prescription-Drug-Coverage/PrescriptionDrugCovContra/downloads/chapter14.pdf), [Q1Medicare](https://q1medicare.com/faq/What-is-the-Lower-Cash-Price-Policy-/601/136.html), summary). The product tells the patient to ask the plan first. A lawyer should settle the wording.

## Rivals

| Who | What it is | Public price | What it does better, and where it leaves room |
|---|---|---|---|
| [RxCash+ by RedSail](https://www.redsailtechnologies.com/rxcash-plus) | Cash prices inside the pharmacy system | None. It quotes one store with about $250 a month more over 55 cash fills (summary) | Works while you fill. It is about setting the cash price, and we found nothing on later fees |
| [Prescryptive AI Pricing](https://prescryptive.com/ncpa-recommends-prescryptive-ai-pricing-to-community-pharmacists-nationwide/), recommended by NCPA | Sets cash prices from market data | None. NCPA members got a lower price in 2025 (summary) | Knows the market's prices. Our price is only the store's own rule |
| [RxDelta](https://sourceforge.net/software/product/RxDelta/) | Checks payments against claims | From $199 a month for a pharmacy (summary) | Follows payments by itself. Not about the patient's price |
| Amplicare by FDS | Profit on each claim, and later fees ahead of time | One website [guesses $300 to $600 a month](https://pulserevops.com/knowledge/tk0108) (summary, weak source) | Connected to the store's claims. Much more than this |
| [Outcomes Reconciliation](https://www.outcomes.com/reconciliation) | People who chase late and short payments | Flat monthly fee, not shown (summary) | They do the work for you |
| GoodRx and other cards | Their own price, with a fee from the store | Free for patients | Patients know them. The store loses the fee and the say |
| The pharmacy system, such as [Advanced Rx](https://www.capterra.com/p/132962/Advanced-Rx/) | The claim, and a warning when it pays below cost | From about $299 a month (summary) | Already open on the counter. We found none that puts the store's own cash price and the later fee side by side, but we haven't used them |

**Where we aim to be better:** the patient's side first, later fees learned from the store's own remittances, a warning when the price on the claim is the real problem, and a sheet to hand over. It runs the same day from files.

**Where we are not:** nothing is live. A store pastes or uploads files, so it suits tomorrow's refills better than the person at the counter now. The large systems could add this screen in one release.

## Price

![Pharmacies that would pay at each price](price-curve.svg)

All of this table is our estimate, for one store. We take 2,000 of the 18,988 stores as reachable in two years.

| Price a month | Share likely to buy | Stores | Revenue a year | Cost to serve a year | Left over |
|---|---|---|---|---|---|
| $49 | 8% | 160 | $94,100 | $28,900 | $65,200 |
| $99 | 6.5% | 130 | $154,400 | $25,700 | $128,700 |
| **$129** | 5.5% | 110 | $170,300 | $22,900 | $147,300 |
| $199 | 3.2% | 64 | $152,800 | $14,900 | $137,900 |
| $299 | 1.8% | 36 | $129,200 | $9,600 | $119,500 |

- **Cost to serve one store:** about $208 a year at $129 a month, or $17 a month. Two hours of help $100, hosting and backup $60, card fees $48.
- **Chosen price:** $129 a month for a store, $199 for a busy one with up to 20 people. It sits under the one rival price we could find, because that one follows payments by itself and this one needs files.
- **Trial:** 14 days, enough for one week of refills and one month of old remittances.
- **Biggest risk:** on many fills cash helps the patient and costs the store. The store then pays us to earn a little less, for a patient who comes back. We can't prove that they come back. The parts that pay for themselves are the list of claims below cost, ready for an appeal, and the warning on claim prices. Lead with those if owners shrug at the rest.

## The first 100 customers

Where they gather: state pharmacy associations, the yearly NCPA convention, buying groups, and the groups that sign plan contracts for many stores.

1. **First 5, by hand.** Owners near you. Sit with each one for an evening, with one week of claims that has no patient names, and their own price rule. Watch which fills surprise them.
2. **To 25.** Ask those five for one owner each. Offer a talk at one state association meeting about the price on the claim, with the sample store on the screen.
3. **To 100.** One buying group or contract group that tells its members. They already hold the remittances, so ask what file they can send.

First message for the owner to send. We have contacted nobody.

> Subject: Which of your copays are higher than your own cash price?
>
> Hi [name], I made a small tool for independent stores. You give it a week of claims without patient names, your cost list and your cash price rule. It shows each fill twice: what the patient pays and what you keep on insurance, after the fees that plan took back before, and the same in cash.
>
> I should say two things first. Often you keep less in cash, and it shows that too. And when your cash price beats the copay, the price you send on the claim may be the thing to fix. It marks those.
>
> No store has used it yet. Would you give me an hour one evening to run last week's claims with you? It costs nothing, and I'd like to hear where it's wrong.
>
> [owner's name and phone]

## What needs the owner

- A pharmacy lawyer: Part D wording, cash prices and plan contracts, state law, and the terms and privacy drafts.
- A HIPAA business associate agreement for stores to sign, and one with the host. A prescription number with a drug and a date is health data, even without a name.
- A trademark search for Twotill, and a domain.
- Hosting with a disk that is encrypted and backed up, an https address, `AUTH_SECRET`.
- Email sending (`SMTP_URL`, `MAIL_FROM`) and `CONTACT_EMAIL`.
- Stripe keys and two monthly prices (`STRIPE_PRICE_STORE`, `STRIPE_PRICE_BUSY`).
- One store that will run a month of its own claims and remittances through it.
