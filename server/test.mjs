// Uses the running server in a real browser, as a person would: on a PC with only the keyboard, and on a phone.
// node test.mjs <version> [installer]
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { digits } from "./test/digits.mjs";

const [version, installer] = process.argv.slice(2);
const home = process.env.SERVER || "http://127.0.0.1:21993/";
mkdirSync("pictures", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", ignoreDefaultArgs: ["--hide-scrollbars"] }); // or a scroll bar that does nothing isn't seen;
const problems = [];
const open = async (options) => {
  const page = await browser.newPage(options);
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/status of (401|403|409)/.test(m.text())) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(String(e)));
  await page.goto(home); return page;
};
// Cardmarket blocked people when more than the card's number was in the link.
const shops = new Set(), toShop = async (page, name) => { for (const href of await page.locator("a[href*='cardmarket.com']").evaluateAll((all) => all.map((a) => a.href))) { assert.match(href, /^https:\/\/www\.cardmarket\.com\/en\/Magic\/Products(\?idProduct=\d+|\/Search\?searchString=[^&]+)$/, `The link to Cardmarket on ${name}`); shops.add(name); } };
const look = async (page, name) => {
  await toShop(page, name);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} is too wide`);
  assert.ok(await page.evaluate(() => innerWidth <= 1100 || document.documentElement.scrollHeight <= innerHeight), `${name} is taller than the window`); // on a PC only the parts inside scroll
  const nameless = await page.evaluate(() => [...document.querySelectorAll("input,select,button,a")].filter((e) => e.offsetParent && !(e.getAttribute("aria-hidden") || e.getAttribute("aria-label") || e.labels?.length || e.textContent.trim())).map((e) => e.outerHTML));
  assert.deepEqual(nameless, [], `Without a name on ${name}`);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("input[type=password]")].filter((i) => !i.id || !i.name || !i.form || !i.labels.length).length), 0, `A password manager can't fill in ${name}`);
  await page.screenshot({ path: `pictures/${name}.png` });
};
const password = "a long enough password";

const page = await open({ viewport: { width: 1280, height: 800 } });
await page.getByRole("heading", { name: "Make the first login" }).waitFor();
assert.equal(await page.getByRole("link", { name: "Download the PC program" }).count(), 1);
await look(page, "first-login");
assert.equal(await page.getByLabel("Code from the log").count(), 0, "It asks for the code at home");
const late = await open({ viewport: { width: 1280, height: 800 } }), later = await open({ viewport: { width: 1280, height: 800 } }); // left open on other devices
const comeBack = (p) => p.evaluate(() => dispatchEvent(new Event("focus")));
// It fits without a scroll bar, in the window the PC program opens with and in a smaller one.
const lot = page.viewportSize(); for (const [width, height] of [[1280, 788], [1084, 680]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(150); assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight), `The first login doesn't fit at ${width} x ${height}`); } await page.setViewportSize(lot);
// What's wrong is told in our own words, and never in the browser's own box.
const makeIt = page.getByRole("button", { name: "Make my login" }), blank = page.getByText("Fill this in first."); await makeIt.click(); assert.equal(await blank.count(), 2); await look(page, "empty-fields");
await page.getByLabel("Password", { exact: true }).fill("short"); assert.equal(await blank.count(), 1, "It stays while you type"); await makeIt.click(); await page.getByText("Use at least 6 characters.").waitFor(); assert.equal(await page.locator("form:not([novalidate])").count(), 0);
await page.getByLabel("Your name").fill("Merlin");
await page.getByLabel("Password", { exact: true }).fill(password);
await page.getByRole("button", { name: "Make my login" }).click();
await page.getByRole("heading", { name: "Your box is empty" }).waitFor();
await look(page, "empty");
await comeBack(late); await late.getByRole("heading", { name: "Log in" }).waitFor(); await late.getByText("The first login has just been made").waitFor(); await look(late, "first-login-made-elsewhere");
await later.evaluate(() => { const real = fetch; window.fetch = (u, o) => String(u).includes("state?look") && !window.sent ? new Promise(() => {}) : real(u, o).then((r) => { if (String(u).endsWith("first")) window.sent = true; return r; }); });
await later.getByLabel("Your name").fill("Mordred"); await later.getByLabel("Password", { exact: true }).fill(password); await later.getByRole("button", { name: "Make my login" }).click();
await later.getByText("The first login has just been made").waitFor(); await later.getByRole("button", { name: "Log in" }).waitFor(); await later.close();
await late.getByLabel("Name", { exact: true }).fill("Merlin"); await late.getByLabel("Password", { exact: true }).fill(password); await late.getByRole("button", { name: "Log in" }).click(); await late.getByRole("heading", { name: "Your box is empty" }).waitFor();

// Only the keyboard: find a card, choose the version by its number, add it, and the next one.
await page.getByRole("link", { name: "Add your first card" }).press("Enter");
const name = page.getByLabel("Card name");
await name.and(page.locator(":enabled")).waitFor({ timeout: 60000 });
const addOne = async (text, number, seen) => {
  await name.fill(text);
  if (number) await page.getByRole("option").first().waitFor(); // the others: Enter before the list is there
  await page.keyboard.press("Enter");
  await page.locator(".over:not([inert]) .what").getByText(/^\d+ versions?, newest first/).waitFor(); // the card before this one stays until then
  if (number) { await page.keyboard.type(number); await page.locator(".what").getByText("1 version fits.").waitFor(); await page.keyboard.press("Enter"); }
  await page.keyboard.press("Enter");
  await page.locator(".just").getByText(seen).waitFor();
};
await addOne("sol ri", "263", "1 copy · C21 263");
await addOne("jotun", "", "1 copy · CMM 5");
await addOne("trick", "", "<b>Trick</b>");
await look(page, "add-cards");
await page.getByRole("button", { name: "Undo 1 Jötun Grunt" }).click();
await page.locator(".just").getByText("Jötun Grunt").waitFor({ state: "detached" });
await addOne("counter", "", "Counterspell");
// Enter never leaves you without an answer.
await name.fill(""); await name.press("Enter"); await page.getByText("Type the name of a card first").waitFor(); await page.getByLabel(/^Set or number/).press("Enter"); await page.getByText("Type the name of a card first").waitFor();
await name.fill("sol ring"); await name.press("Enter"); await page.getByRole("heading", { name: "Versions of Sol Ring" }).waitFor(); await page.waitForFunction(() => document.activeElement.matches(".vs [aria-selected=true]")); await page.keyboard.press("ArrowRight"); await page.keyboard.press("Enter"); await page.waitForFunction(() => document.activeElement.matches(".hold .btn.p"));
// A word in many names shows a picture of each card. One click shows its versions, and Back goes to where you were.
await name.fill("s"); await name.fill("soldier"); await page.getByText("1/1 white token").waitFor(); await page.keyboard.press("Enter"); await page.getByRole("heading", { name: "Cards with “soldier”" }).waitFor(); assert.equal(await page.locator(".found .cd").count(), 2);
await page.getByRole("option", { name: /2\/2 red token · Haste/ }).click(); await page.getByRole("heading", { name: "Versions of Soldier" }).waitFor(); await page.goBack(); await page.getByRole("heading", { name: "Cards with “soldier”" }).waitFor();
await name.fill("conterspell"); await page.getByText("Did you mean").waitFor(); await page.keyboard.press("Enter"); await page.getByRole("heading", { name: "Versions of Counterspell" }).waitFor();
// Only a set: suggestions while you type, and all its cards.
await name.fill(""); const inSet = page.getByLabel(/^Set or number/); await inSet.fill("commander mas"); await page.getByRole("option", { name: /Commander Masters.*CMM/ }).first().waitFor(); await page.keyboard.press("Enter"); await page.getByRole("heading", { name: "Cards from Commander Masters" }).waitFor();
await inSet.fill("");

const card = (x) => page.getByRole("option", { name: new RegExp(`^${x}`) });
const order = async (x) => { await page.getByRole("button", { name: /^Order/ }).click(); await page.getByRole("button", { name: x, exact: true }).click(); };
const headings = async () => (await page.locator("h2.part, th.part").allInnerTexts()).map((x) => x.replace(/\s+/g, " ").trim());
await page.getByRole("link", { name: "Cards", exact: true }).click();
await page.getByText(/^3 cards, worth about/).waitFor();
await card("Counterspell").waitFor();
// The very first time: all your cards, the new ones marked. With only one color it says so, and All is one click away.
assert.deepEqual(await headings(), ["Blue 1 card", "Multicolor 1 card", "Colorless 1 card"]); assert.equal(await page.locator(".cd .new").count(), 3); assert.ok(await page.locator(".only").isHidden());
await page.getByRole("button", { name: /^Blue/ }).click(); await page.getByText("Showing only blue: 1 of 3 cards").waitFor(); assert.equal(await page.locator(".grid .cd").count(), 1);
await page.getByRole("button", { name: "Show all" }).click(); await card("Sol Ring").waitFor(); assert.ok(await page.getByRole("button", { name: /^All 3/ }).evaluate((b) => b.ariaPressed === "true"));
await page.getByRole("button", { name: /^Blue/ }).click(); await card("Sol Ring").waitFor({ state: "detached" }); await page.getByRole("link", { name: "Cards", exact: true }).click(); await card("Sol Ring").waitFor();
await page.getByRole("button", { name: /^Colorless/ }).click();
await card("Sol Ring").waitFor();
assert.ok(await page.locator(".grid img.card").first().evaluate(async (i) => { await i.decode(); return i.naturalWidth > 0; }), "No picture");
await page.locator("aside").getByRole("heading", { name: "Sol Ring" }).waitFor();
await look(page, "my-cards");
// One more, one less, and the last one can come back.
const panel = page.getByRole("complementary", { name: "The card you picked" }), copies = panel.getByLabel(/^How many .* you have$/);
await panel.getByRole("button", { name: "One Sol Ring more" }).click(); await page.getByText(/^4 cards, worth about/).waitFor();
for (let i = 0; i < 2; i++) await panel.getByRole("button", { name: "One Sol Ring less" }).click();
await panel.getByText("out of your collection").waitFor(); assert.equal(await copies.inputValue(), "0");
await panel.getByRole("button", { name: "One Sol Ring more" }).click(); await page.getByText(/^3 cards, worth about/).waitFor();
await copies.fill("12"); await copies.press("Enter"); await page.getByText(/^14 cards, worth about/).waitFor(); await copies.fill("0"); await copies.press("Enter"); await panel.getByText("Type a number from 1").waitFor(); assert.equal(await copies.inputValue(), "12");
await copies.fill("1"); await copies.press("Enter"); await page.getByText(/^3 cards, worth about/).waitFor();
// The wrong version: another one, and back.
await panel.getByRole("button", { name: "Wrong version?" }).click(); await page.getByRole("button", { name: /^Tales of Middle-earth Commander, LTC 284/ }).click(); await panel.getByText(/LTC 284/).waitFor(); await page.getByText(/^3 cards, worth about/).waitFor();
await panel.getByRole("button", { name: "Wrong version?" }).click(); await page.getByRole("button", { name: /^Commander 2021, C21 263/ }).click(); await panel.getByText(/C21 263/).waitFor();
// The color behind the big card
await panel.getByRole("button", { name: "Change the color" }).click(); await panel.getByLabel("Card color").check(); await page.locator(".pan.t-card[data-glow]").waitFor(); assert.match(await page.locator(".pan.t-card").getAttribute("data-glow"), /^[wubrgmc]$/); await panel.getByLabel("Forest").check(); await page.locator(".pan.t-forest").waitFor(); await page.keyboard.press("Escape");
// The big card stays where it is when you click from card to card, whatever card it is, and the page itself never scrolls.
const was = page.viewportSize(); for (const [width, height] of [[1280, 788], [1366, 640], [1920, 950], [2560, 1300]]) {
  await page.setViewportSize({ width, height }); await page.waitForTimeout(300);
  const [places, over, doc] = await page.evaluate(async () => { const places = new Set(), pan = () => document.querySelector(".pan"); let over = 0;
    for (const e of [...document.querySelectorAll("main [data-i]")].slice(0, 40)) { e.click(); for (const wait of [0, 40]) { await new Promise((r) => setTimeout(r, wait)); const r = pan().querySelector(":scope>.card").getBoundingClientRect(); places.add([r.x, r.y, r.width, r.height, pan().querySelector(".prc").getBoundingClientRect().y].map(Math.round).join()); } over = Math.max(over, pan().scrollHeight - pan().clientHeight, pan().scrollWidth - pan().clientWidth); }
    const d = document.documentElement; return [[...places], over, [d.scrollHeight - d.clientHeight, d.scrollWidth - d.clientWidth]]; });
  assert.equal(places.length, 1, `The big card jumps at ${width}x${height}: ${places}`); assert.equal(over, 0, `The panel has a scroll bar at ${width}x${height}`); assert.deepEqual(doc, [0, 0], `The page scrolls at ${width}x${height}`);
}
// A window that gets small and big again, or a tablet you turn: the cards change their look along.
for (const [width, tiles] of [[1000, true], [1400, false]]) { await page.setViewportSize({ width, height: 800 }); await page.waitForFunction((tiles) => { const all = [...document.querySelectorAll("main .cd")]; return all.length > 0 && all.every((e) => e.classList.contains("tile") === tiles); }, tiles); }
// The buttons above the cards stay in one row.
for (const width of [1101, 1180, 1250, 1400, 1530, 1650, 1920, 2200]) {
  await page.setViewportSize({ width, height: 820 }); await page.waitForTimeout(200);
  const rows = await page.evaluate(() => [...document.querySelectorAll("main .top > :is(.find,.orders,.tog)")].filter((e) => e.checkVisibility()).map((e) => { const r = e.getBoundingClientRect(); return Math.round(r.top + r.height / 2); }));
  assert.ok(rows.length > 2 && Math.max(...rows) - Math.min(...rows) < 7, `Not in one row at ${width}: ${rows}`);
}
await page.setViewportSize(was); await panel.waitFor(); await page.waitForTimeout(500);
// The wizard only gets the room that's left: all the colors are there without a scroll bar, in every ordinary window.
for (const [width, height, wizard] of [[1920, 900, false], [1920, 950, true], [1536, 760, false], [1366, 640, false], [2560, 1300, true]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(150);
  assert.deepEqual(await page.evaluate(() => { const l = document.querySelector(".rail .jump ul"); return [l.children.length, l.scrollHeight <= l.clientHeight, document.querySelector(".wz img").checkVisibility()]; }), [9, true, wizard], `The menu at ${width} x ${height}`); assert.ok(await page.evaluate(() => { const e = document.querySelector(".pan"); return e.scrollHeight <= e.clientHeight; }), `The big card's panel scrolls at ${width} x ${height}`); } await page.setViewportSize(was);
// Escape closes only the big card, and the next Back goes to the page before.
await page.evaluate(() => { location.hash = "#me/help"; }); await page.waitForFunction(() => document.title.startsWith("Help, Settings")); await page.evaluate(() => { location.hash = "#cards"; }); await page.locator(".pan>.card").waitFor(); await page.waitForTimeout(500); await page.locator(".pan>.card").click(); await page.locator(".bigcard[open]").waitFor(); await page.waitForTimeout(600); await page.keyboard.press("Escape"); await page.locator(".bigcard[open]").waitFor({ state: "detached" }); await page.waitForTimeout(400); assert.ok(page.url().endsWith("#cards")); await page.goBack(); await page.waitForTimeout(500); assert.ok(page.url().endsWith("#me/help"), "After Escape on the big card, Back does nothing"); await page.goForward(); await page.locator(".pan>.card").waitFor(); await page.waitForTimeout(500);
// The big card: a second double click only closes it, and the same card stays picked.
const stays = await page.locator("[data-i][aria-selected=true]").getAttribute("data-i"); await page.locator(".pan>.card").dblclick(); await page.locator(".bigcard[open]").waitFor(); await page.waitForTimeout(500); await page.locator(".bigcard .card").dblclick(); await page.locator(".bigcard[open]").waitFor({ state: "detached" }); await page.waitForTimeout(700); assert.ok(page.url().endsWith("#cards")); assert.equal(await page.locator("[data-i][aria-selected=true]").getAttribute("data-i"), stays);
await page.getByRole("button", { name: "List" }).click();
await page.getByRole("row", { name: /Sol Ring.*C21/ }).waitFor();
await order("A to Z");
await page.getByRole("row", { name: /Counterspell/ }).waitFor();
await look(page, "list");
await order("Set, then card number");
await page.locator("th.part").first().waitFor();
assert.deepEqual(await headings(), ["Commander Masters CMM · 2 cards", "Commander 2021 C21 · 1 card"]);
await look(page, "list-by-set");
await page.getByRole("button", { name: "Pictures" }).click();
await card("Counterspell").waitFor();
assert.deepEqual(await headings(), ["Commander Masters CMM · 2 cards", "Commander 2021 C21 · 1 card"]);
await look(page, "by-set");
await page.getByRole("button", { name: /^Commander 2021/ }).click();
await card("Counterspell").waitFor({ state: "detached" }); await card("Sol Ring").waitFor();
await page.getByText(/^3 cards, worth about/).waitFor();
// An order of your own. It's still there after opening the page again.
await order("Make your own");
await page.getByLabel("First by").selectOption({ label: "Card type" });
await page.getByLabel("Card type, which way").selectOption({ label: "Lands first" });
await look(page, "own-order");
await page.getByRole("button", { name: "Use this order" }).click();
await page.getByRole("heading", { name: "Artifact 1 card" }).waitFor();
await page.reload();
await page.getByRole("heading", { name: "Artifact 1 card" }).waitFor();
assert.deepEqual(await headings(), ["Artifact 1 card", "Sorcery 1 card", "Instant 1 card"]);
await page.getByRole("searchbox", { name: "Search my cards" }).fill("trick");
await page.getByText(/^1 card found, worth about/).waitFor();
await page.getByRole("searchbox", { name: "Search my cards" }).fill("conterspell"); await page.getByText("No cards found").waitFor(); await page.getByRole("button", { name: "Counterspell?" }).click(); await page.getByText(/^1 card found, worth about/).waitFor();
await page.getByRole("searchbox", { name: "Search my cards" }).fill(""); await card("Counterspell").waitFor();

// The page of one card, where you can say that it's another kind. Only the keyboard.
await card("Counterspell").click(); await page.keyboard.press("Enter");
await page.getByRole("heading", { name: "Counterspell" }).waitFor();
await page.getByRole("button", { name: "Change details, Near mint" }).press("Enter");
await page.getByLabel("Foil", { exact: true }).selectOption("Etched foil"); await page.getByLabel("Condition").selectOption("Excellent");
await page.getByRole("button", { name: "Save" }).press("Enter");
await page.getByText("Excellent, etched foil").waitFor();
await look(page, "one-card");

await page.getByRole("link", { name: "Settings" }).first().click();
await page.getByLabel("Show prices in").selectOption("USD");
await page.locator(".toast").getByText("Saved", { exact: true }).waitFor();
const saved = (path) => page.waitForResponse((r) => r.url().endsWith(`/api/${path}`) && r.ok());
await Promise.all([saved("sets"), page.getByLabel("Show sets as").selectOption("name")]);
await look(page, "settings");
// The groups under Settings each have their own address, so Back works.
const group = async (name) => { await page.locator(".rail").getByRole("link", { name, exact: true }).click(); await page.waitForFunction((n) => document.title.startsWith(`${n}, Settings`), name); };
await group("Theme"); assert.match(page.url(), /#me\/theme$/);
await Promise.all([saved("show"), page.getByRole("radio", { name: "Under the row" }).check({ force: true })]);
await look(page, "settings-theme");
await group("Server"); await page.getByText(/of at most 5 GB used/).waitFor(); await look(page, "settings-server");
await page.goBack(); await page.getByRole("group", { name: "Show the picked card" }).waitFor();
assert.ok(await page.getByRole("radio", { name: "Under the row" }).isChecked());
await group("Accounts"); await page.getByLabel("Old password").waitFor();
await page.getByLabel("Their name").fill("Morgana");
await page.getByLabel("Their first password").fill(password);
await page.getByRole("button", { name: "Add a friend" }).click();
await page.getByText("Friend", { exact: true }).waitFor();
const toSend = await page.locator(".given pre").innerText(); for (const part of [new URL(home).origin, "Name: Morgana", `Password: ${password}`]) assert.ok(toSend.includes(part), `"${part}" isn't in the message for a friend`);
await page.getByLabel("New password").fill("look at me"); await page.getByRole("button", { name: "Show the password" }).nth(1).click(); assert.equal(await page.getByLabel("New password").getAttribute("type"), "text"); await page.getByRole("button", { name: "Hide the password" }).click(); await page.getByLabel("New password").fill("");
await look(page, "settings-accounts");

// Help is inside Deckbeard, and what's new in each version too.
await group("Help"); await page.getByText("How do I let a friend in?").click(); await page.getByText(/fill in a name and a first password/).waitFor(); await look(page, "help");
await group("What's new"); await page.getByRole("heading", { name: /^0\.1\.0/ }).waitFor(); assert.match(await page.getByRole("link", { name: "Read the full log on GitHub" }).last().getAttribute("href"), /releases\/tag\/v0\.0\.1$/); await look(page, "whats-new");
// After an update you see it by itself, once. Escape is enough.
const told = await page.evaluate(async () => (await (await fetch("api/news")).json()).slice(0, 2)); let asked = 0; page.on("request", (r) => { if (r.url().endsWith("api/news") && r.method() === "POST") asked++; });
await page.route("**/api/state", async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, json: { ...await answer.json(), news: told } }); }, { times: 1 });
await page.reload(); const fresh = page.getByRole("dialog", { name: /^What's new in / }); await fresh.waitFor(); assert.equal(asked, 1); assert.equal(await fresh.locator("li").count(), 5); await look(page, "whats-new-window");
// In a low window the buttons stay in view, and no text shows under them.
const room = page.viewportSize(); await page.setViewportSize({ width: room.width, height: 380 }); await page.waitForTimeout(300); const under = await fresh.evaluate((d) => { d.scrollTop = 0; return [d.scrollHeight - d.clientHeight, d.getBoundingClientRect().bottom - d.querySelector(".acts").getBoundingClientRect().bottom]; }); assert.ok(under[0] > 20 && Math.abs(under[1]) < 3, `Text shows under the buttons of What's new: ${under}`); await page.setViewportSize(room);
await page.getByRole("button", { name: "See everything" }).click(); await fresh.waitFor({ state: "detached" }); await page.getByRole("heading", { name: /^0\.1\.0/ }).waitFor(); assert.ok(page.url().endsWith("#me/news"));

// A second double click closes what the first one opened, and never opens the card under it. The way back is a button, in view when you scroll.
await page.getByRole("link", { name: "Cards", exact: true }).first().click(); await page.getByRole("button", { name: "Pictures" }).click(); const second = page.locator("[data-i='1']"), back = page.getByRole("button", { name: "My cards" }), picked = async () => { await second.waitFor(); await page.waitForTimeout(700); assert.equal(await page.locator("dialog[open]").count(), 0); assert.ok(page.url().endsWith("#cards")); assert.equal(await page.locator("[data-i][aria-selected=true]").getAttribute("data-i"), "1", "Another card is picked than before"); };
await second.dblclick(); await back.waitFor(); await page.waitForTimeout(600); await page.locator(".one>.card").dblclick(); await picked();
await second.dblclick(); await back.waitFor(); await page.keyboard.press("Escape"); await picked();
// A card glides to the big place, and nothing is left behind. Not when it's off, and not when the computer asks for less movement.
const glides = () => page.evaluate(() => new Promise((ok) => { document.querySelector("[data-i='0']").click(); document.querySelector("[data-i='1']").click(); document.querySelector("[data-i='0']").click(); requestAnimationFrame(() => ok(document.querySelectorAll(".flying:not(.beneath)").length)); }));
const resting = async () => { await page.waitForTimeout(900); assert.equal(await page.locator(".flying, .landing, .unfolding").count(), 0, "Something of a movement is left behind"); assert.equal(await page.locator("[data-i][aria-selected=true]").getAttribute("data-i"), "0"); };
const moves = async (on, where) => { await page.evaluate(() => { location.hash = "#me/theme"; }); if (where) await Promise.all([saved("show"), page.getByRole("radio", { name: where }).check({ force: true })]); await page.getByLabel("Animations", { exact: true }).setChecked(on); await page.evaluate(() => { location.hash = "#cards"; }); await second.waitFor(); await page.waitForTimeout(500); };
await moves(true, "On the right"); assert.equal(await glides(), 1, "The card doesn't glide"); await resting(); await moves(false); assert.equal(await glides(), 0, "It moves while animations are off"); await resting();
await moves(true); await page.emulateMedia({ reducedMotion: "reduce" }); await page.waitForTimeout(200); assert.equal(await glides(), 0, "It moves while the computer asks for less"); await resting(); await page.emulateMedia({ reducedMotion: null }); await moves(true, "Under the row");
await second.dblclick(); await back.waitFor(); const wayOut = await back.boundingBox(); assert.ok(wayOut.height >= 42 && wayOut.y >= 0); await back.click(); await picked();
await second.click(); await page.locator(".under-row").waitFor({ state: "detached" });

// The picked card in a strip under its row: with the mouse, and with the keyboard.
await page.getByRole("link", { name: "Cards", exact: true }).click();
await page.getByText(/worth about (US)?\$\d/).waitFor();
await card("Sol Ring").click(); await panel.getByText("Commander 2021").waitFor();
assert.equal(await panel.getByRole("link", { name: /on Cardmarket, opens another website$/ }).getAttribute("href"), "https://www.cardmarket.com/en/Magic/Products?idProduct=1002");
// Before the first visit to Cardmarket you hear that it may ask you to log in, and only then. The visit itself is caught here.
await page.context().route("https://www.cardmarket.com/**", (route) => route.fulfill({ body: "Please login and retry." })); const market = panel.getByRole("link", { name: /on Cardmarket/ });
await market.click(); await page.getByRole("heading", { name: "Cardmarket may ask you to log in" }).waitFor(); await look(page, "cardmarket"); await page.getByRole("button", { name: "Not now" }).click(); await page.waitForTimeout(300); assert.equal(page.context().pages().length, 1);
await market.click(); let [visited] = await Promise.all([page.context().waitForEvent("page"), page.getByRole("button", { name: "Open Cardmarket" }).click()]); await visited.close(); [visited] = await Promise.all([page.context().waitForEvent("page"), market.click()]); await visited.close();
// Text can be marked, and the cards, signs and buttons can't.
assert.deepEqual(await page.evaluate(() => ["h1", "main img", ".cd, tr[data-i]", ".btn", ".rail a"].map((s) => getComputedStyle(document.querySelector(s)).userSelect)), ["auto", "none", "none", "none", "none"]);
assert.deepEqual(await page.evaluate(() => { const img = document.querySelector("main img"); return ["dragstart", "dragover", "drop"].map((k) => !img.dispatchEvent(new DragEvent(k, { bubbles: true, cancelable: true }))); }), [true, true, true], "You can drag a card out of the page");
await look(page, "strip");
await page.keyboard.press("Escape"); await panel.waitFor({ state: "detached" });
await page.keyboard.press("Enter"); await panel.waitFor();
await card("Sol Ring").click(); await panel.waitFor({ state: "detached" });
await page.getByRole("button", { name: "List" }).click();
await page.getByRole("row", { name: /Commander 2021/ }).click(); await panel.waitFor();
await look(page, "strip-in-list");
await page.getByRole("link", { name: "Settings" }).first().click(); await group("About");
if (installer) {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download the PC program" }).click()]);
  assert.equal(download.suggestedFilename(), `Deckbeard-${version}-setup.exe`);
  assert.ok(readFileSync(await download.path()).equals(readFileSync(installer)), "Not the same installer");
}
assert.ok((await page.getByRole("link", { name: "Tell us" }).getAttribute("href")).endsWith(`&version=${version}`));
await page.getByText(`Version ${version.replace(/-beta\.(\d+)$/, " beta $1")}`).waitFor();

// Logging in again on the PC: only the name is remembered, and only when you want that.
const logOut = async () => { await page.locator(".rail").getByRole("button", { name: "Log out" }).click(); await page.getByRole("button", { name: "Log in" }).waitFor(); };
const loginCookie = async () => (await page.context().cookies()).find((c) => c.name === "deckbeard");
const logIn = async () => { await page.getByLabel("Password", { exact: true }).fill(password); await page.keyboard.press("Enter"); await page.getByText(/worth about/).waitFor(); };
assert.equal((await loginCookie()).expires, -1, "Without Stay logged in, the browser has to forget it");
await logOut(); assert.equal(await page.getByLabel("Name", { exact: true }).inputValue(), "");
await page.getByLabel("Name", { exact: true }).fill("Merlin"); await page.getByLabel("Remember my username").check(); await page.getByLabel("Stay logged in").check();
await look(page, "log-in"); await logIn();
assert.ok((await loginCookie()).expires > Date.now() / 1000 + 300 * 86400, "Stay logged in has to last");
await logOut(); assert.equal(await page.getByLabel("Name", { exact: true }).inputValue(), "Merlin"); assert.equal(await page.getByLabel("Password", { exact: true }).inputValue(), "");
assert.ok(!(await page.evaluate(() => JSON.stringify(localStorage))).includes(password), "The password is kept in the browser");
await page.getByLabel("Remember my username").uncheck(); await logIn();
await logOut(); assert.equal(await page.getByLabel("Name", { exact: true }).inputValue(), "");

const phone = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await phone.getByLabel("Name", { exact: true }).waitFor(); assert.equal(await phone.getByRole("link", { name: "Download the PC program" }).count(), 0);
await phone.getByLabel("Name", { exact: true }).fill("Morgana");
await phone.getByLabel("Password", { exact: true }).fill("wrong password");
await phone.getByRole("button", { name: "Log in" }).tap();
await phone.getByText(/Wrong name or password/).waitFor();
await phone.getByLabel("Password", { exact: true }).fill(password);
await phone.getByRole("button", { name: "Log in" }).tap();
await phone.getByRole("heading", { name: "Your box is empty" }).waitFor();
await phone.getByRole("link", { name: "Add cards", exact: true }).last().tap();
await phone.getByLabel("Card name").fill("sol ring");
await phone.getByLabel("Card name").press("Enter");
// Enter puts the keyboard away and shows the versions. Nothing is picked until you tap one.
const add = phone.getByRole("button", { name: "Add to collection" }), c21 = phone.getByRole("option", { name: /C21 263/ }), ltc = phone.getByRole("option", { name: /LTC 284/ }), big = phone.getByRole("dialog", { name: "The card, big" });
await c21.waitFor(); await phone.waitForTimeout(400); assert.ok(!(await phone.evaluate(() => document.activeElement.matches("input")))); assert.ok(await add.isHidden(), "Something is picked already");
await look(phone, "phone-versions");
// Tap opens the menu. The same card again, the cross and Back close it, and another card switches.
const calm = () => phone.waitForTimeout(500);
await c21.tap(); await add.waitFor(); await look(phone, "phone-picked"); await calm(); await c21.tap(); await add.waitFor({ state: "hidden" }); await calm();
await c21.tap(); await add.waitFor(); await phone.getByRole("button", { name: "Close" }).tap(); await add.waitFor({ state: "hidden" }); await calm();
await c21.tap(); await add.waitFor(); await phone.goBack(); await add.waitFor({ state: "hidden" }); await c21.waitFor(); await calm();
// Two quick taps show the card big, and Back only closes that.
const at = await c21.boundingBox(); for (let i = 0; i < 2; i++) await phone.touchscreen.tap(at.x + 40, at.y + 60);
await big.waitFor(); await look(phone, "phone-very-big"); await phone.goBack(); await big.waitFor({ state: "detached" }); await add.waitFor(); await calm();
await phone.getByRole("button", { name: "Show Sol Ring big" }).tap(); await big.waitFor(); await calm(); await big.tap(); await big.waitFor({ state: "detached" }); await calm();
await add.tap(); await add.waitFor({ state: "hidden" }); await c21.waitFor();
await phone.getByRole("button", { name: /^Undo 1 Sol Ring/ }).waitFor();
await look(phone, "phone-add");
await phone.getByRole("link", { name: "Cards", exact: true }).last().tap();
await phone.getByText(/^1 card, worth about/).waitFor();
await look(phone, "phone-my-cards");
await phone.getByRole("option", { name: /^Sol Ring/ }).tap();
await phone.getByRole("button", { name: "Show big card" }).tap();
await phone.getByRole("link", { name: "Open card" }).waitFor();
await look(phone, "phone-big-card");
await phone.goBack(); await phone.getByRole("button", { name: "Show big card" }).waitFor();
await calm(); await phone.goBack(); await phone.getByRole("button", { name: "Show big card" }).waitFor({ state: "hidden" }); assert.match(phone.url(), /#cards/, "Back left My cards");
const mine = phone.getByRole("option", { name: /^Sol Ring/ }); await calm(); await mine.tap(); await calm(); await phone.getByRole("button", { name: "Close" }).tap(); await phone.getByRole("button", { name: "Show big card" }).waitFor({ state: "hidden" }); await calm();
// The order comes up from the bottom too. Back closes it, and so does a tap next to it, which does nothing else.
const sheet = phone.getByRole("dialog", { name: "Order" }), orderButton = phone.getByRole("button", { name: /^Order/ }); await orderButton.tap(); await sheet.waitFor(); await phone.goBack(); await sheet.waitFor({ state: "hidden" }); assert.match(phone.url(), /#cards/); await calm();
await orderButton.tap(); await sheet.waitFor(); await phone.locator("main a[href='#money']:visible").first().tap(); await sheet.waitFor({ state: "hidden" }); await calm(); assert.match(phone.url(), /#cards/, "The tap did more than close the order"); await calm();
// The row under the filter button: Back closes it, and so does the button.
const sizes = phone.getByRole("button", { name: /^Size of the cards/ }), bigger = phone.getByRole("button", { name: "Bigger cards" });
await sizes.tap(); await bigger.waitFor(); await calm(); await phone.goBack(); await bigger.waitFor({ state: "hidden" }); assert.match(phone.url(), /#cards/, "Back left My cards"); await calm();
await sizes.tap(); await bigger.waitFor(); await calm(); await sizes.tap(); await bigger.waitFor({ state: "hidden" }); await calm(); assert.equal(await phone.evaluate(() => history.state?.layer ?? 0), 0);
// Two quick taps, and then Back two times: still on My cards.
const spot = await mine.boundingBox(); for (let i = 0; i < 2; i++) await phone.touchscreen.tap(spot.x + 40, spot.y + 60);
await big.waitFor(); await calm(); await phone.goBack(); await big.waitFor({ state: "detached" }); await phone.goBack(); await phone.getByRole("button", { name: "Show big card" }).waitFor({ state: "hidden" }); await mine.waitFor(); assert.match(phone.url(), /#cards/, "Back left My cards after two taps"); await calm();
// Back closes the window on top, and only that. From a card, one Back is enough, also when the menu was open.
const which = phone.getByRole("dialog", { name: "Which version do you have?" }); await mine.tap(); await phone.getByRole("button", { name: "Wrong version?" }).tap(); await which.waitFor(); await phone.goBack(); await which.waitFor({ state: "detached" }); await phone.getByRole("button", { name: "Show big card" }).waitFor();
await phone.evaluate(() => { location.hash = document.querySelector(".pan a.open").hash; }); await phone.getByRole("heading", { name: "Your copies" }).waitFor(); await phone.goBack(); await mine.waitFor(); await calm(); assert.equal(await phone.evaluate(() => history.state?.layer ?? 0), 0);
await phone.goto(phone.url().replace(/#.*/, "#add")); await phone.getByLabel("Card name").fill("sol ring"); await phone.getByLabel("Card name").press("Enter"); await c21.waitFor(); await calm(); await c21.tap(); await add.waitFor();
const whence = phone.getByRole("dialog", { name: "Where are these cards from?" }), bought = phone.getByRole("dialog", { name: "New purchase" });
await phone.getByRole("button", { name: /^From/ }).tap(); await whence.waitFor(); await whence.getByRole("button", { name: "New purchase" }).tap(); await bought.waitFor(); await phone.goBack(); await bought.waitFor({ state: "detached" }); assert.ok(await whence.isVisible(), "Back closed the wrong window");
await phone.goBack(); await whence.waitFor({ state: "detached" }); assert.ok(await add.isVisible(), "Back closed the panel under the window"); await phone.goBack(); await add.waitFor({ state: "hidden" }); await c21.waitFor(); await calm();
// Settings on a phone starts with a list of the groups, and someone who isn't the owner doesn't see the owner's.
await phone.getByRole("link", { name: "Settings" }).last().tap();
const groups = phone.locator(".list a"); await groups.first().waitFor();
assert.deepEqual(await groups.locator("b").allInnerTexts(), ["General", "Theme", "Accounts", "What's new", "Help", "About"]);
await groups.filter({ hasText: "Accounts" }).tap(); await phone.getByRole("heading", { name: "Accounts" }).waitFor();
await look(phone, "phone-settings");
assert.equal(await phone.getByLabel("Their name").count(), 0);
await phone.getByRole("link", { name: "Settings" }).first().tap(); await groups.first().waitFor();
await phone.goto(new URL("#me/server", phone.url()).href); await groups.first().waitFor(); await phone.getByRole("button", { name: "Log out Morgana" }).waitFor(); assert.equal(await phone.getByText(/GB used/).count(), 0);
await phone.getByRole("button", { name: "Log out Morgana" }).tap(); await phone.getByRole("button", { name: "Log in" }).waitFor();

// Two-step login: on with the app, backup codes, in with a code, and then for who must use it.
await page.getByLabel("Name", { exact: true }).fill("Merlin"); await logIn(); await page.getByRole("link", { name: "Settings" }).first().click(); await group("Accounts");
const must = (who) => page.getByLabel(`${who} must use two-step login`); await must("You").waitFor(); assert.ok(await must("You").isDisabled());
assert.doesNotMatch(await page.locator(".person").last().innerText(), /0|false/);
await page.getByRole("button", { name: "Turn it on" }).press("Enter");
// A password manager has to recognise the field: an id, a name, and whose password it is, in one form.
assert.equal(await page.locator("input[type=password]:visible").count(), 1, "More than one password box while turning it on");
assert.deepEqual(await page.getByLabel("Your password").evaluate((i) => [i.name, /^password-\d+$/.test(i.id), i.autocomplete, i.form.elements.username.value, i.form.elements.username.autocomplete]), ["password", true, "current-password", "Merlin", "username"]);
await page.getByLabel("Your password").fill(password); await page.keyboard.press("Enter");
await page.getByRole("img", { name: "QR code" }).waitFor();
const key = (await page.locator(".key code").innerText()).replaceAll(" ", "");
await look(page, "two-step-scan");
assert.deepEqual(await page.getByLabel("Code from the app").evaluate((i) => [i.name, /^totp-\d+$/.test(i.id), i.autocomplete]), ["totp", true, "one-time-code"]); assert.equal(await page.locator("input[type=password]:visible").count(), 0);
await page.getByLabel("Code from the app").fill("000000"); await page.keyboard.press("Enter"); await page.getByText("That code is wrong").waitFor();
let used = Date.now(); await page.getByLabel("Code from the app").fill(digits(key, used)); await page.keyboard.press("Enter");
await page.getByRole("heading", { name: "Save your backup codes" }).waitFor();
const backups = await page.locator(".backups li").allInnerTexts(); assert.equal(backups.length, 10);
await look(page, "two-step-codes");
const [textFile] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save as text file" }).click()]);
assert.match(textFile.suggestedFilename(), /^Deckbeard backup codes \d{4}-\d\d-\d\d\.txt$/); const written = readFileSync(await textFile.path(), "utf8");
for (const part of ["Username: Merlin", `Address:  ${new URL(home).origin}`, "Each code works once", ...backups]) assert.ok(written.includes(part), `The file with backup codes doesn't say ${part}`);
await page.getByRole("button", { name: "Copy" }).click(); await page.getByText("Copied").first().waitFor();
await page.getByRole("button", { name: "I have saved them" }).click(); await page.getByText("10 backup codes left.").waitFor();
await must("You").and(page.locator(":enabled")).check(); await page.getByText("You have to use it here.").waitFor(); await must("Morgana").check(); await page.getByText("Not set up yet").waitFor();
await look(page, "two-step-on");
await logOut(); await page.getByLabel("Name", { exact: true }).fill("Merlin"); await page.getByLabel("Password", { exact: true }).fill(password); await page.keyboard.press("Enter");
await page.getByLabel("Code from the app").waitFor(); await look(page, "two-step-log-in");
await page.getByLabel("Code from the app").fill(digits(key, used)); await page.keyboard.press("Enter"); await page.getByText("That code is already used").waitFor();
await page.getByRole("button", { name: "I don't have my phone" }).click(); await page.getByLabel("Backup code").fill(backups[3].toLowerCase()); await page.keyboard.press("Enter");
await page.getByText(/worth about/).waitFor();
// A friend has to set it up right after the password, and sees nothing else before that.
await phone.getByLabel("Name", { exact: true }).fill("Morgana"); await phone.getByLabel("Password", { exact: true }).fill(password); await phone.getByRole("button", { name: "Log in" }).tap();
await phone.getByRole("heading", { name: "Turn on two-step login" }).waitFor(); await phone.getByRole("img", { name: "QR code" }).waitFor();
assert.equal(await phone.getByRole("link", { name: "Cards", exact: true }).count(), 0); assert.match(await phone.getByRole("link", { name: "Open my app" }).getAttribute("href"), /^otpauth:\/\/totp\//);
await look(phone, "phone-two-step");
await phone.reload(); await phone.getByLabel("Your password").fill(password); await phone.getByRole("button", { name: "Next" }).tap();
await phone.getByLabel("Code from the app").fill(digits((await phone.locator(".key code").innerText()).replaceAll(" ", ""))); await phone.getByRole("button", { name: "Turn it on" }).tap();
await phone.getByRole("heading", { name: "Save your backup codes" }).waitFor(); await look(phone, "phone-two-step-codes");
await phone.getByRole("button", { name: "I have saved them" }).tap(); await phone.getByText(/^1 card, worth about/).waitFor();
// She lost her phone: the owner turns it off for her, and her phone is logged out at once.
await page.getByRole("link", { name: "Settings" }).first().click(); await group("Accounts");
const reset = page.getByRole("button", { name: "Turn off 2FA for Morgana" }); await reset.click(); await page.getByRole("button", { name: "Yes, turn it off for Morgana" }).click(); await reset.waitFor({ state: "detached" });
await phone.getByRole("link", { name: "Settings" }).last().tap(); await phone.getByRole("link", { name: /^Accounts/ }).tap(); await phone.getByRole("button", { name: "Log in" }).waitFor();
// She doesn't have to any more, and then off for yourself. That takes the password and a code.
await must("Morgana").uncheck(); await must("You").uncheck(); await page.getByRole("button", { name: "Turn it off", exact: true }).click();
await page.getByLabel("Your password").fill(password); await page.getByLabel("Code from the app, or a backup code").fill(backups[4]); await page.keyboard.press("Enter");
await page.getByRole("button", { name: "Turn it on" }).waitFor();

// A friend forgot the password: the owner passes on a code.
const again = page.getByRole("button", { name: "Reset password for Morgana" }); await again.click(); await page.getByRole("button", { name: "Yes, reset it for Morgana" }).click();
const given = await page.locator(".given code").innerText(); assert.match(given, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/); await look(page, "reset-password");
await phone.getByRole("link", { name: "I forgot my password" }).tap(); await phone.getByLabel("Code", { exact: true }).fill(given); await phone.getByLabel("New password").fill("another long password"); await phone.getByRole("button", { name: "Use this password" }).tap();
await phone.getByText(/^1 card, worth about/).waitFor();

// What you paid: a card first, then a box made from the window behind "From", also for the card that was just added.
const putOne = async (number) => { await page.getByLabel("Card name").fill("sol ring"); await page.getByRole("option", { name: /^Sol Ring/ }).first().waitFor(); await page.keyboard.press("Enter"); await page.getByLabel("Set or number on the card").fill(number); await page.getByRole("button", { name: "Add to collection" }).click(); await page.getByRole("button", { name: /^Undo 1 Sol Ring/ }).first().waitFor(); };
await page.getByRole("link", { name: "Add cards", exact: true }).first().click(); await putOne("263");
await page.locator(".from").filter({ hasText: "Not set" }).click(); await page.getByRole("button", { name: "New purchase" }).click();
const made = page.getByRole("dialog", { name: "New purchase" }); await made.getByLabel("Name").fill("Test box"); await made.getByLabel(/^Price with shipping/).fill("75"); await made.getByLabel("Boosters in it").fill("36");
await look(page, "new-purchase"); await made.getByRole("button", { name: "Add this purchase" }).click(); await made.waitFor({ state: "detached" });
const from = page.getByRole("dialog", { name: "Where are these cards from?" }); assert.ok(await from.getByRole("radio", { name: /^Test box/ }).isChecked(), "The new purchase isn't chosen");
await from.getByLabel(/which you just added$/).check(); await look(page, "from"); await from.getByRole("button", { name: "Done" }).click(); await from.waitFor({ state: "detached" });
await page.locator(".from").filter({ hasText: "Test box" }).waitFor(); await putOne("263"); await page.locator(".from").filter({ hasText: "Test box" }).waitFor();
await page.getByRole("link", { name: "Won or lost" }).first().click(); const box = page.locator(".packs li").filter({ hasText: "Test box" });
await box.getByText(/^2 cards added/).waitFor(); await box.getByRole("button", { name: "One booster of Test box more" }).click(); await box.getByText("1 of 36 boosters opened").waitFor(); await look(page, "won-or-lost");
const numbers = async () => page.locator(".ring b").innerText(); assert.match(await numbers(), /\d/);
await page.getByRole("button", { name: "Hide the amounts" }).click(); await page.locator(".ring b").filter({ hasText: "•••" }).waitFor(); assert.doesNotMatch(await page.locator(".sums").innerText(), /\d kr/);
await page.getByRole("button", { name: "Hide the amounts" }).click(); await page.locator(".ring b").filter({ hasText: /\d/ }).waitFor();
await box.getByRole("button", { name: "Delete Test box" }).click(); await page.getByRole("button", { name: "Yes, delete it and keep the cards" }).click(); await box.waitFor({ state: "detached" });
// The line can be hidden, and then nothing is filled in behind your back.
await page.getByRole("link", { name: "Settings" }).first().click(); await page.getByLabel("Where new cards are from").selectOption("no");
await page.getByRole("link", { name: "Add cards", exact: true }).first().click(); await putOne("263"); assert.ok(await page.locator(".from").isHidden(), "The line is still there");
// Cards changed on one device show up on the other, and a password changed there logs this one out.
await Promise.all([late.waitForResponse(/api\/state/), comeBack(late)]); await late.waitForTimeout(500); // it may still show cards from before it was logged out
await late.getByLabel("Name", { exact: true }).or(late.getByText(/worth about/)).first().waitFor();
if (await late.getByLabel("Name", { exact: true }).isVisible()) { await late.getByLabel("Name", { exact: true }).fill("Merlin"); await late.getByLabel("Password", { exact: true }).fill(password); await late.getByRole("button", { name: "Log in" }).click(); }
await comeBack(late); const sumOf = (p) => p.getByText(/worth about/).first().innerText().then((t) => t.match(/^[\d.]+/)[0]); await late.getByText(/worth about/).first().waitFor(); await late.waitForTimeout(1500); const had = Number(await sumOf(late));
await putOne("263"); await comeBack(late); await late.getByText(new RegExp(`^${had + 1} cards, worth about`)).waitFor();
await page.evaluate(async (now) => { const { person } = await (await fetch("api/state")).json(); for (const [old, password] of [[now, now + "!"], [now + "!", now]]) await fetch("api/password", { method: "POST", headers: { "Content-Type": "application/json", "X-Deckbeard": "1" }, body: JSON.stringify({ id: person.id, old, password }) }); }, password);
await comeBack(late); await late.getByText("Your password was changed. Log in with the new one.").waitFor(); await look(late, "logged-out-why"); await late.getByLabel("Name", { exact: true }).fill("Merlin"); await late.getByLabel("Password", { exact: true }).fill(password); await late.getByRole("button", { name: "Log in" }).click(); await late.getByText(/worth about/).first().waitFor();
await late.context().clearCookies(); await comeBack(late); await late.getByText("You're logged out on this device").waitFor(); await look(late, "logged-out-elsewhere"); await late.close();
// On the phone the ring is above the cards.
await phone.locator(".ring-home .ring").waitFor(); await look(phone, "phone-ring"); await phone.getByRole("link", { name: /^See / }).tap(); await phone.getByRole("heading", { name: /^Won or lost( ?Beta)?$/ }).waitFor(); await look(phone, "phone-won-or-lost");

console.log("Links to Cardmarket checked on:", [...shops].join(", "));
await browser.close();
assert.deepEqual(problems, [], "The browser complained");
console.log("Works in the browser on PC and phone, and with only the keyboard");
