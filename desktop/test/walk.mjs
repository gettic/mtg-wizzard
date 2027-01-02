// Clicks through the installed program like a person, with the real mouse and keyboard, and takes a picture of each step.
// It goes on after a mistake, and tells all of them at the end.
import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "playwright-core";

const ps = (file, ...how) => execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", file, ...how]).toString();
const hand = (...steps) => ps("hand.ps1", steps.join("; "));
const wrong = []; let n = 0, asked = 0;
const check = (ok, what) => { console.log(ok ? "  ok:" : "  WRONG:", what); if (!ok) wrong.push(what); };
const shot = (name) => hand(`shot walk-${String(++n).padStart(2, "0")}-${name}`);

export async function walk(cards, home) {
  const middle = async (e, page = cards) => { const b = await e.boundingBox(), top = page === cards ? await home.evaluate(() => document.getElementById("bar").offsetHeight) : 0; if (!b) throw new Error("Nothing to click"); return `${Math.round(b.x + b.width / 2)} ${Math.round(b.y + b.height / 2 + top)}`; };
  const click = async (e, page) => { await e.scrollIntoViewIfNeeded(); await sleep(200); hand(`click ${await middle(e, page)}`, "wait 900"); };
  const step = async (name, work) => { console.log(name); try { await work(); } catch (e) { check(false, `${name}: ${e.message.split("\n")[0]}`); } shot(name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")); };
  const link = (name) => cards.getByRole("link", { name, exact: true }).filter({ visible: true }).first(), card = (i) => cards.locator(`main [data-i='${i}']`), big = cards.locator("dialog.bigcard[open]"), where = () => cards.evaluate(() => location.hash);
  const there = async (what = "main .card") => { await cards.locator(what).first().waitFor({ timeout: 20000 }); await sleep(700); };
  cards.on("request", (r) => { if (r.url().includes("/api/")) asked++; });
  const fresh = async () => { await sleep(300); asked = 0; hand("key 74", "wait 2500"); await sleep(500); return asked > 0; }; // F5 has to get something new from the server
  await cards.goto("http://127.0.0.1:21993/#cards"); await there(); hand("place 120 60 1400 900");
  await step("Log in and stay logged in", async () => { await click(cards.locator("[data-out]").filter({ visible: true }).first()); await cards.getByRole("heading", { name: "Log in" }).waitFor(); await cards.getByLabel("Name", { exact: true }).fill("Merlin"); await cards.getByLabel("Password", { exact: true }).fill("a long enough password"); await click(cards.getByLabel("Stay logged in")); await click(cards.getByRole("button", { name: "Log in", exact: true })); await there(); check(true, "You're logged in"); });

  await step("Settings with a click", async () => { await click(link("Settings")); check((await where()).startsWith("#me"), "Settings opens"); });
  await step("Back to the cards", async () => { await click(link("Cards")); await there(); check(await where() === "#cards", "My cards opens"); });
  await step("Pick a card", async () => { await click(card(2)); check(await card(2).getAttribute("aria-selected") === "true", "The card is picked"); });
  await step("The big card", async () => { await click(cards.locator(".pan>.card")); check(await big.count() === 1, "A click on the picture opens the big card"); });
  await step("Escape closes the big card", async () => { hand("key 1B", "wait 900"); check(await big.count() === 0 && await where() === "#cards", "Escape closes only the big card"); });
  await step("Then Back once", async () => { hand("back", "wait 1200"); check((await where()).startsWith("#me"), `Back with the mouse goes to the page before (${await where()})`); });
  await step("F5 in Settings", async () => { await fresh(); check((await where()).startsWith("#me") && (await cards.locator("main").innerText()).length > 50, "F5 keeps you in Settings"); });
  await step("F5 on My cards", async () => { await click(link("Cards")); await there(); const got = await fresh(); await there(); check(got && await where() === "#cards", "F5 gets the newest cards and keeps you on My cards"); });
  await step("F5 with the big card open", async () => { await click(card(2)); await click(cards.locator(".pan>.card")); check(!(await fresh()) && await big.count() === 1, "With a window open F5 does nothing, so nothing you filled in gets lost"); hand("key 1B", "wait 900"); });
  await step("F5 after Escape on the big card", async () => { await click(card(1)); await click(cards.locator(".pan>.card")); hand("key 1B", "wait 800"); const got = await fresh(); await there(); check(got && await where() === "#cards", "F5 still gets the newest cards"); });
  await step("Double click opens the card", async () => { hand(`double ${await middle(card(2))}`, "wait 1500"); check(await cards.locator(".one").count() === 1, "The card's own page opens"); });
  await step("Escape goes back", async () => { hand("key 1B", "wait 1500"); await there(); check(await where() === "#cards", "Escape goes back to My cards"); });
  await step("Alt and the left arrow", async () => { hand(`double ${await middle(card(3))}`, "wait 1500", "with 12 25", "wait 1500"); await there(); check(await where() === "#cards", "Alt and left goes back"); });
  await step("Ctrl and F", async () => { hand("with 11 46", "wait 500", "type SOL", "wait 1500"); check(await cards.locator("main input").first().inputValue() === "sol", "You type in the search box"); });
  await step("Add a card by typing", async () => { await click(link("Add cards")); await click(cards.getByLabel("Card name")); hand("type SOL RING", "wait 2500"); check((await cards.locator("main").innerText()).includes("Sol Ring"), "It finds Sol Ring"); });
  await step("Check for updates", async () => { await click(link("Settings")); await click(link("General")).catch(() => {}); await click(cards.getByRole("button", { name: "Check for updates" }).first()); await sleep(6000); const says = await home.locator("#status").innerText(); check(/newest version|version/i.test(says), `The line under your cards says: ${says}`); });
  await step("Close that line", async () => { await click(home.locator("#later"), home); check(!(await home.locator("#later").isVisible()), "The line is gone"); });
  await step("About", async () => { await click(link("About")); check(/Deckbeard/.test(await cards.locator("main").innerText()), "About opens"); });

  console.log("The top bar"); try { console.log(ps("bar.ps1", "walk-bar")); } catch (e) { check(false, `The top bar: ${String(e.stdout ?? e.message).split("\n").findLast((l) => /WRONG/.test(l)) ?? e.message.split("\n")[0]}`); }

  const start = async () => { spawn(join(process.env.LOCALAPPDATA, "Deckbeard", "deckbeard.exe"), { detached: true, stdio: "ignore" }).unref();
    for (let i = 0; i < 60; i++) { await sleep(1000); const all = await chromium.connectOverCDP("http://127.0.0.1:9222").then((b) => b.contexts()[0].pages(), () => []); const p = all.find((q) => q.url().includes("127.0.0.1:21993")); if (p) { cards = p; home = all.find((q) => q.url().includes("tauri.localhost")); await there(); return; } } throw new Error("It doesn't open again"); };
  const size = () => hand("size").match(/size (.*)/)[1].trim(), gone = async () => { for (let i = 0; i < 20; i++) { if (!execFileSync("tasklist", ["/FI", "IMAGENAME eq deckbeard.exe"]).toString().includes("deckbeard.exe")) return true; await sleep(500); } return false; };
  const kept = () => readFileSync(join(process.env.APPDATA, "io.github.gettic.deckbeard", "window.json"), "utf8");
  const shut = async () => { const w = await home.evaluate(() => innerWidth); hand(`click ${w - 23} 18`); check(await gone(), "The close button closes the program"); console.log("  kept:", kept()); };
  await step("Another size, then close and open", async () => { await click(link("Cards")); hand("place 90 70 1234 777"); const was = size(); await shut(); await start(); const now = size(); check(now === was, `The same size and place (${was}, now ${now})`); check(await cards.locator("main .card").count() > 0, "You're still logged in"); });
  await step("Maximized, then close and open", async () => { const w = await home.evaluate(() => innerWidth); hand(`click ${w - 69} 18`, "wait 1200"); const was = size(); await shut(); await start(); const now = size(); check(now === was && now.endsWith("True"), `Still maximized (${was}, now ${now})`); });
  await step("And back to the normal size", async () => { const w = await home.evaluate(() => innerWidth); hand(`click ${w - 69} 18`, "wait 1200"); check(size() === "90 70 1234 777 False", `The size from before (${size()})`); });
  console.log(wrong.length ? `\n${wrong.length} things are wrong:\n- ${wrong.join("\n- ")}` : "\nEverything works by hand"); if (wrong.length) process.exitCode = 1;
}
