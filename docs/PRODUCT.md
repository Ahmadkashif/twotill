# Twotill

For each prescription: what the patient pays and what the store keeps, on insurance and in cash. Folder name: `cashorclaim`. "Twotill" is a working name.

## The buyer

The owner of an independent pharmacy, who is also the pharmacist behind the counter. They fill 200 to 300 prescriptions a day and look at the money after closing.

## Their job today

The plan answers a claim with a copay and a payment. The pharmacy system shows whether the claim is under water at that minute. It doesn't put the store's own cash price beside the copay, and it doesn't know what the plan takes back months later. So somebody checks when a patient complains, or when the loss is large. Most fills where cash would have been less go out on the copay.

## The promise

Two tills side by side for each fill. The left one is insurance: the patient's copay, and what the store keeps after its cost and the fees that this plan usually takes back. The right one is cash at the store's own price. Where cash costs the patient less, it says how much. The pharmacist decides, and the patient has a choice.

## Who we serve better

Independent stores that set their own cash prices. Cash price tools set the price for you, and discount cards bring their own price and take a fee. We start from the store's own cost, own price rule and own remittances, and show the patient's side first.

## What it does not do

- It bills nothing and changes nothing in the pharmacy system.
- It compares nothing for Medicaid. Those patients generally can't be charged cash for a covered drug.
- It doesn't tell anyone what to do. It never says "switch". It shows two amounts and what cash gives up.
- It takes no patient names. A fill is known by its prescription number.

## The journey

1. Land on the site and move the copay and the cost on two live tills. Open a sample store without an account.
2. Sign up. Set the cash price rule: a markup and a fee by cost, a lowest price, and how to round. See it on five drugs at once.
3. Bring in the store's cost list, and mark each plan as commercial, Medicare, Medicaid or other government.
4. Bring in past remittances. See what each plan took back later, for each dollar it had paid.
5. Paste a day of claims, or the refills due next week, and correct the lines that can't be read.
6. Read the list: fills where cash is less for the patient, biggest saving first. Open one and see both tills.
7. Write down what was decided, by whom, and what the patient was told. Print the two prices for the patient.
8. See the claims paid below cost, by plan, and take them away as a spreadsheet for an appeal.
9. At the end of the month: what patients saved, what the store kept, and which plans paid below cost.

## Acceptance criteria

1. Both tills add up by hand to the cent: copay, plan's payment, cost, later fee, cash price. Tested with worked cases.
2. The patient's side is stated first and never hidden when it costs the store money.
3. A Medicaid fill is never compared, and never appears in a list of fills where cash is less.
4. Every plan type a visitor can pick is tested, with the cautions that go with it.
5. A fee taken back later is an estimate from the store's own remittances, with its range and how many lines it rests on. With too few, the page says so.
6. If the store's cash price is lower than the usual and customary price sent on the claim, the page says so on that fill, because the plan is entitled to that price.
7. If the cost is older than the store's own limit, or missing, there is no answer.
8. Cash below the store's own cost is marked as a loss.
9. Each comparison says what cash gives up: it may not count toward a deductible, and the plan's own safety check across pharmacies doesn't run.
10. Pasted claims, costs and remittances come in with a screen to correct bad lines. A column that looks like a patient's name is refused.
11. A decision needs a named person, and keeps the amounts it was made with when costs change later. Once a decision was written on a fill, only an owner can delete the fill, and the history keeps the decision.
12. The patient's sheet has the same amounts as the screen, and nothing of the store's cost or margin.
13. One workspace can never see another's data.

## Not in version one

- A live link to a pharmacy system. Files and pasted rows only.
- Discount card prices. They have no public feed that we may use.
- Several drugs in one compound.
- Advice on any contract or law.
