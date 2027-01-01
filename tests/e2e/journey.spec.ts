import { expect, type Page, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, quietLink, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

/** One fill by hand. Leaves the page of that fill open. */
async function addFill(page: Page, { rx = "4410275", plan = "Tallgrass", copay = "20", pays = "0", cost = "2.90", usual = "10.50", controlled = "no" } = {}) {
  await page.goto("/app/add");
  const f = page.locator("form.cols");
  for (const [label, v] of [["Prescription number", rx], ["Plan", plan], ["Drug", "Atorvastatin 20 mg tablet"], ["NDC", "99999-4100-01"], ["Quantity", "90"], ["Copay", copay], ["Plan pays", pays], ["Your cost for this fill", cost], ["Usual and customary price on the claim", usual]] as const) await f.getByLabel(label, { exact: true }).fill(v);
  await f.getByLabel("Controlled drug").selectOption(controlled);
  await page.getByRole("button", { name: "Add fill" }).click();
  await page.waitForURL("**/app/fills/**");
}
async function mark(page: Page, plan: string, kind: string) {
  await page.goto("/app/plans"); await page.getByLabel(`Kind of plan, ${plan}`).selectOption(kind); await expect(page.getByText("Saved.").first()).toBeVisible();
}
const row = (page: Page, name: string) => page.locator("main li, main section").filter({ hasText: name }).first();

test("sign up, work, invite, reset, export and delete", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

  const email = await signUp(page);
  await expect(page.getByRole("heading", { name: "Set up your two tills" })).toBeVisible();
  await checkPage(page);
  await addFill(page, { copay: "20", cost: "2.90" });

  // Invite a colleague, who joins from the link in the message.
  const guest = newEmail("guest");
  await openMenu(page);
  await page.getByRole("link", { name: "Workspace" }).click();
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext();
  const theirs = await other.newPage();
  await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Corner Shop" })).toBeVisible();
  await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest");
  await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await expect(theirs.getByText("Atorvastatin 20 mg tablet")).toBeVisible();
  await theirs.goto("/app/settings");
  await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0);
  await other.close();

  // Forget the password, reset it from the message, and find the work still there.
  await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  await expect(page.getByText("Atorvastatin 20 mg tablet")).toBeVisible();

  await page.goto("/app/history");
  await expect(page.getByText("added a fill: 4410275")).toBeVisible();
  await page.goto("/app/settings");
  const zip = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download everything" }).click();
  expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click();
  await page.getByRole("button", { name: "Yes, delete workspace" }).click();
  await page.waitForURL("**/welcome");
  expect(errors).toEqual([]);
});

test("a pharmacist sets a price, brings in a day, decides, prints and appeals", async ({ page, browser }) => {
  test.setTimeout(240_000);
  await signUp(page, "Dana", "Elm Street Drug");

  // The price rule shows its work while it is typed, and says what is missing.
  await page.getByRole("link", { name: "Set your cash price rule" }).click(); await page.waitForURL("**/app/price");
  const five = page.locator(".five"); await expect(five.locator("tr", { hasText: "costs you $1.50" })).toContainText("$9.00"); await checkPage(page);
  await page.getByLabel("Lowest price, in dollars").fill(""); await expect(five).toContainText("Give the lowest price."); await page.getByLabel("Lowest price, in dollars").fill("8");
  for (const [r, price] of [["1", "$12.55"], ["5", "$12.55"], ["25", "$12.75"], ["50", "$13.00"], ["100", "$13.00"]] as const) { await page.getByLabel("Round up to").selectOption(r); await page.getByLabel("Add %").first().fill("50"); await page.getByLabel("And $").first().fill("10.30"); await expect(five.locator("tr", { hasText: "costs you $1.50" })).toContainText(price); }
  await page.getByRole("button", { name: "Add a step" }).click(); await expect(five).toContainText("top of step 3"); await page.getByRole("button", { name: "Remove step 3" }).click();
  await page.getByLabel("And $").first().fill("6"); await page.getByLabel("Round up to").selectOption("25"); await page.getByLabel("Lowest price, in dollars").fill("9"); await page.getByRole("button", { name: "Save price rule" }).click(); await page.waitForURL("**/app");

  // A cost list, with one row that needs a correction.
  await page.goto("/app/costs"); await checkPage(page);
  await page.getByLabel("Paste your cost list").fill("ndc,drug,unit cost\n99999-4100-01,Atorvastatin 20 mg tablet,0.04\n9999941020,Lisinopril 10 mg tablet,0.02"); await page.getByRole("button", { name: "Read the rows" }).click();
  await expect(page.getByText("could be three different drugs")).toBeVisible(); await checkPage(page); await expect(page.getByRole("button", { name: "Add 2 costs" })).toBeDisabled();
  await page.locator(".rows li").first().getByLabel("ndc").fill("99999-4102-01"); await page.getByRole("button", { name: "Add 2 costs" }).click(); await expect(page.getByText("Added 2 costs.")).toBeVisible(); await expect(page.getByRole("row", { name: /Lisinopril/ })).toContainText("$0.02");

  // A day of claims. A column with patients is turned away before anything is sent.
  await page.goto("/app/add"); const day = await page.getByLabel("Fill date").inputValue(), box = page.getByLabel("Paste claims, or refills that are due"), top = "rx,date,ndc,drug,qty,plan,copay,plan pays,cost,usual,controlled";
  let sent = 0; page.on("request", (r) => { if (r.method() !== "GET") sent++; });
  await box.fill(`Patient Name,${top}\nJane Roe,1,${day},99999-4100-01,A,90,T,1,1,1,1,no`); await page.getByRole("button", { name: "Read the rows" }).click(); await expect(page.getByText('The column "Patient Name" looks like it says who the patient is')).toBeVisible(); expect(sent).toBe(0);
  const line = (rx: string, plan: string, copay: string, pays: string, cost: string, usual: string, c = "no") => `${rx},${day},99999-4100-01,Atorvastatin 20 mg tablet,90,${plan},${copay},${pays},${cost},${usual},${c}`;
  await box.fill([top, line("5001", "Tallgrass", "20", "0", "", "15", "yes"), line("5002", "Juniper Part D", "15", "0", "2.90", "10.50"), line("5003", "State Medicaid", "4", "0", "2.90", "10.50"), line("5004", "Service Families", "14", "6", "2.90", "10.50"), line("5005", "Tallgrass", "5", "20", "30", "46"), line("5006", "Tallgrass", "25", "-14.80", "5.40", "14.25")].join("\n")); await page.getByRole("button", { name: "Read the rows" }).click(); await page.getByRole("button", { name: "Add 6 fills" }).click(); await expect(page.getByText("Added 6 fills.")).toBeVisible();

  // Nothing is compared until each plan has a kind. Medicaid marks itself by its name.
  await page.goto("/app"); await expect(page.getByText("3 plans have no kind yet.")).toBeVisible(); await expect(page.getByText("None of these fills has an answer yet.")).toHaveCount(0); await expect(page.getByText("Say what kind of plan this is").first()).toBeVisible(); await checkPage(page);
  await mark(page, "Tallgrass", "commercial"); await mark(page, "Juniper Part D", "medicare"); await mark(page, "Service Families", "othergov"); await expect(page.getByLabel("Kind of plan, State Medicaid")).toHaveValue("medicaid");
  await page.goto("/app"); await expect(page.getByText("Cash is less for the patient on 4 of 6 fills. 4 still open.")).toBeVisible(); await expect(page.locator(".fills li").first()).toContainText("$10.75 less in cash"); await expect(page.locator(".fills")).not.toContainText("State Medicaid"); await checkPage(page);

  // Every list and every span of days.
  for (const [tab, n] of [["Paid below cost", 1], ["No answer yet", 0], ["All fills", 6], ["Cash is less", 4]] as const) { await page.getByRole("link", { name: new RegExp(`^${tab}`) }).click(); await expect(page.getByRole("link", { name: new RegExp(`^${tab}`) })).toHaveAttribute("aria-current", "page"); await expect(page.locator(".fills li")).toHaveCount(n); }
  for (const d of ["Today", "Last 30 days", "Last 90 days", "Last 7 days"]) { await page.getByRole("link", { name: d, exact: true }).click(); await expect(page.getByRole("link", { name: d, exact: true })).toHaveAttribute("aria-current", "page"); await expect(page.locator(".fills li")).toHaveCount(4); }
  await page.getByRole("link", { name: "Due soon" }).click(); await expect(page.getByText("No fills on these days.")).toBeVisible();

  // Each kind of plan opens with its own cautions, and Medicaid with none of the prices.
  const see = async (rx: string) => { await page.goto("/app?show=all&days=1"); await page.locator(".fills li", { hasText: `${rx},` }).getByRole("link").click(); await page.waitForURL("**/app/fills/**"); };
  await see("5003"); await expect(page.getByRole("heading", { name: "Medicaid, so not compared" })).toBeVisible(); await expect(page.locator(".tills")).toHaveCount(0); await checkPage(page);
  await see("5002"); await expect(page.locator(".cautions")).toContainText("This is Medicare Part D."); await expect(page.locator(".cautions")).not.toContainText("usual and customary");
  await see("5004"); await expect(page.locator(".cautions")).toContainText("government program with rules of its own");
  await see("5005"); await expect(page.getByText("On insurance the store loses money on this fill.")).toBeVisible(); await expect(page.getByText("Insurance costs the patient $41.00 less.")).toBeVisible();
  await see("5001"); await expect(page.locator(".cautions")).toContainText("This is a controlled drug."); await expect(page.locator(".cautions")).toContainText("lower than the usual and customary price"); await expect(page.getByText("Cash costs the patient $8.50 less.")).toBeVisible(); await expect(page.getByText("The store keeps $8.50 less in cash.")).toBeVisible();
  await expect(page.locator(".till.claim .total")).toContainText("$16.40"); await expect(page.locator(".till.cash .total")).toContainText("$7.90"); await checkPage(page);

  // The patient, who has no account, sees two prices and asks for each.
  const fillUrl = page.url(); await page.getByRole("button", { name: "Make a link" }).click(); const url = await page.locator("[data-part=share] code").innerText();
  const other = await browser.newContext({ viewport: { width: 360, height: 740 } }), theirs = await other.newPage(); await theirs.goto(url); await quietLink(other.request, url);
  await expect(theirs.getByRole("heading", { name: "Your prescription ending in 5001" })).toBeVisible(); const text = await theirs.locator("main").innerText(); expect(text).toContain("$20.00"); expect(text).toContain("$11.50"); expect(text).not.toMatch(/Atorvastatin|\$3\.60|16\.40|7\.90|Tallgrass/); await checkPage(theirs);
  await theirs.getByRole("button", { name: "Ask for this price" }).first().click(); await expect(theirs.getByText("You asked for the insurance price.")).toBeVisible();
  await theirs.getByRole("button", { name: "Ask for this price" }).last().click(); await expect(theirs.getByText("You asked for the price without insurance.")).toBeVisible();
  await page.reload(); await expect(page.getByText("the patient asked for the cash price")).toBeVisible(); await expect(page.getByRole("radio", { name: "In cash" })).toBeChecked();
  const pdf = page.waitForEvent("download"); await page.getByRole("link", { name: "Print the two prices (PDF)" }).click(); expect((await pdf).suggestedFilename()).toMatch(/\.pdf$/);

  // Both ways to decide, then taken back, then written again.
  await page.getByRole("radio", { name: "On insurance" }).check(); await page.getByLabel("What the patient was told").fill("Will reach the deductible."); await page.getByRole("button", { name: "Write it down" }).click(); await expect(page.locator(".made")).toContainText("On insurance, by Dana");
  await page.getByRole("radio", { name: "In cash" }).check(); await page.getByRole("button", { name: "Save changes" }).click(); await expect(page.locator(".made")).toContainText("In cash, by Dana"); await checkPage(page);
  await theirs.reload(); await expect(theirs.getByText("The store has filled this in: without insurance.")).toBeVisible(); await other.close();
  await page.getByText("Change the numbers").click(); await expect(page.getByText("Take it back first.")).toBeVisible();
  await page.getByRole("button", { name: "Take it back" }).click(); await page.getByRole("button", { name: "Yes, take it back" }).click(); await expect(page.getByRole("heading", { name: "Your decision" })).toBeVisible();
  await page.goto(fillUrl); await page.getByText("Change the numbers").click(); await page.locator(".numbers").getByLabel("Copay", { exact: true }).fill("22"); await page.getByRole("button", { name: "Save numbers" }).click(); await expect(page.getByText("Cash costs the patient $10.50 less.")).toBeVisible();
  await page.getByRole("radio", { name: "In cash" }).first().check(); await page.getByLabel("Decided by").fill("Dana Whitlock"); await page.getByRole("button", { name: "Write it down" }).click(); await expect(page.locator(".made")).toContainText("Dana Whitlock");

  // What the plan takes back later moves the store's side, and leaves the patient's alone.
  await page.goto("/app/plans"); await page.getByLabel("Paste remittance lines").fill(["rx,date,plan,said,paid", ...Array.from({ length: 20 }, (_, k) => `${7000 + k},${day},Service Families,10.00,9.00`)].join("\n")); await page.getByRole("button", { name: "Read the rows" }).click(); await page.getByRole("button", { name: "Add 20 lines" }).click(); await expect(page.getByText("Added 20 lines.")).toBeVisible(); await expect(row(page, "Service Families")).toContainText("10.0% taken back later, from 20 lines"); await checkPage(page);
  await see("5004"); await expect(page.locator(".till.claim")).toContainText("-$0.60"); await expect(page.locator(".till.claim .price")).toContainText("$14.00");
  await see("5005"); await expect(page.locator(".cautions")).toContainText("average of all your plans");

  // The month, and the sheet for an appeal.
  await page.goto("/app/month"); await expect(page.locator(".till.cash")).toContainText("$10.50"); await expect(page.getByText("1 Medicaid fill was not compared.")).toBeVisible(); await checkPage(page);
  const csv = page.waitForEvent("download"); await page.getByRole("link", { name: "Sheet for an appeal for Tallgrass" }).click(); const sheet = readFileSync(await (await csv).path(), "utf8"); expect(sheet).toContain("5005"); expect(sheet).toContain("5.00"); expect(sheet).not.toContain("5001");
  await page.goto("/app/history"); for (const t of ["saved the price rule", "asked for a price", "took back a decision", "brought in remittances"]) await expect(page.getByText(t).first()).toBeVisible();
  await see("5002"); await page.getByText("Change the numbers").click(); await page.getByRole("button", { name: "Delete this fill" }).click(); await page.getByRole("button", { name: "Yes, delete this fill" }).click(); await page.waitForURL("**/app"); await expect(page.getByText("Cash is less for the patient on 3 of 5 fills.")).toBeVisible();

  // A fill with a decision: the question says what goes, and the history keeps it.
  await see("5001"); await page.getByText("Change the numbers").click(); await page.getByRole("button", { name: "Delete this fill" }).click(); await expect(page.getByText("The decision on it goes too. The history keeps what was decided.")).toBeVisible(); await checkPage(page);
  await page.getByRole("button", { name: "Yes, delete this fill" }).click(); await page.waitForURL("**/app"); await page.goto("/app/history"); await expect(page.getByText("deleted a decision with its fill: 5001, cash, decided by Dana Whitlock")).toBeVisible();
});

test("the public price file is read on the user's own computer", async ({ page }) => {
  await signUp(page, "Nora"); await addFill(page, { cost: "" }); await mark(page, "Tallgrass", "commercial");
  await page.goto("/app"); await expect(page.getByText("No cost for this drug")).toBeVisible();
  const day = new Date(Date.now() - 6 * 864e5).toISOString(), us = `${day.slice(5, 7)}/${day.slice(8, 10)}/${day.slice(0, 4)}`;
  await page.goto("/app/costs"); const open = page.locator('input[type="file"]').last();
  await open.setInputFiles({ name: "wrong.csv", mimeType: "text/csv", buffer: Buffer.from("a,b,c\n1,2,3\n") }); await expect(page.getByText("This is not the NADAC file")).toBeVisible();
  // Made-up rows in the file's published layout.
  await open.setInputFiles({ name: "nadac.csv", mimeType: "text/csv", buffer: Buffer.from(`NDC Description,NDC,NADAC Per Unit,Effective Date,Pricing Unit,Pharmacy Type Indicator,OTC,Explanation Code,Classification for Rate Setting,Corresponding Generic Drug NADAC Per Unit,Corresponding Generic Drug Effective Date,As of Date\nATORVASTATIN 20 MG TABLET,99999410001,0.04000,${us},EA,C/I,N,1,G,,,${us}\nSOMETHING ELSE,99999999999,1.5,${us},EA,C/I,N,1,G,,,${us}\n`) });
  await expect(page.getByText("Found 1 of your 1 drugs in 2 lines.")).toBeVisible();
  await page.goto("/app"); await page.locator(".fills li a").first().click(); await expect(page.getByText("the public average (NADAC)")).toBeVisible(); await expect(page.locator(".till.claim")).toContainText("-$3.60");
});

test("the sample store opens without an account and fills every screen", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/"); await page.getByRole("button", { name: "Open a sample store" }).first().click(); await page.waitForURL("**/app");
  await expect(page.getByText("This is sample data")).toBeVisible(); await expect(page.getByText(/Cash is less for the patient on \d+ of/)).toBeVisible(); await checkPage(page);
  for (const path of ["?days=due", "?show=short&days=90", "?show=missing&days=30", "?show=all&days=30"]) { await page.goto(`/app${path}`); expect(await page.locator(".fills li").count(), path).toBeGreaterThan(0); await checkPage(page); }
  await page.goto("/app?show=all&days=90"); const n = await page.locator(".fills li").count(); await page.getByRole("link", { name: "Show more" }).click(); await expect.poll(() => page.locator(".fills li").count()).toBeGreaterThan(n);
  for (const path of ["add", "plans", "costs", "costs?find=lisin", "costs?find=nothing", "price", "month", "month?m=2020-01", "history", "settings"]) { await page.goto(`/app/${path}`); await checkPage(page); }
  await page.goto("/app"); await page.locator(".fills li a").first().click(); await page.waitForURL("**/app/fills/**"); await checkPage(page);
});

test("the two tills on the home page answer to every dial, at every end", async ({ page }) => {
  await page.goto("/");
  const says = page.locator(".hero-foot [role=status]"), copay = page.getByLabel("Copay"), pays = page.getByLabel("Plan pays"), cost = page.getByLabel("What the drug cost you");
  await expect(says).toHaveText("Cash costs the patient $9.50 less. The store keeps $9.50 less in cash.");
  await page.getByRole("button", { name: "The plan keeps part of the copay" }).click(); await expect(says).toHaveText("Cash costs the patient $10.75 less. The store keeps $4.05 more in cash.");
  await page.getByRole("button", { name: "A dear brand drug" }).click(); await expect(says).toContainText("Insurance costs the patient"); await checkPage(page);
  await page.getByRole("button", { name: "A cheap generic" }).click();
  for (const [dial, to] of [[copay, "3000"], [pays, "1000"], [cost, "900"]] as const) { const before = await says.innerText(); await dial.fill(to); await expect(says).not.toHaveText(before); }
  for (const a of ["0", "5000", "10000"]) for (const b of ["-2500", "0", "10000"]) for (const c of ["5", "2000", "10000"]) { await copay.fill(a); await pays.fill(b); await cost.fill(c); await expect(says).toHaveText(/\.$/); expect(await page.locator(".hero").innerText()).not.toMatch(/NaN|undefined/); }
  await checkPage(page);
});

test("on a phone the links are behind one Menu button", async ({ page }, info) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu", exact: true }), link = page.getByRole("banner").getByRole("link", { name: "Pricing" });
  if (info.project.name !== "phone") { await expect(button).toBeHidden(); await expect(link).toBeVisible(); return; }
  await expect(link).toBeHidden();
  expect((await page.locator("header").boundingBox())!.height).toBeLessThan(80);
  await button.click(); await checkPage(page);
  await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(button).toBeFocused();
  await button.click(); await link.click();
  await page.waitForURL("**/pricing"); await page.goto("/contact");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Message").fill("Hello there");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Your message is saved")).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(180_000); // about twenty pages, each checked by axe
  for (const path of ["/", "/how-it-works", "/method", "/pricing", "/help", "/privacy", "/terms", "/contact", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) { await page.goto(path); await checkPage(page); }
  // Empty pages too: a new store has nothing in it yet.
  await signUp(page); for (const path of ["", "/add", "/plans", "/costs", "/price", "/month", "/history", "/settings", "/account"]) { await page.goto(`/app${path}`); await checkPage(page); }
});
