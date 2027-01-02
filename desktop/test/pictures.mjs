// Pictures of the program on Windows, with real cards and a made-up collection. They're only to look at.
// node pictures.mjs <setup.exe>
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

assert.ok(process.env.GITHUB_ACTIONS, "Only run this on GitHub");
const ps = (...how) => execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", ...how], { stdio: "inherit" });
const place = mkdtempSync(join(tmpdir(), "deckbeard-")), at = "http://127.0.0.1:21993/"; mkdirSync(join(place, "data")); mkdirSync("pictures", { recursive: true });
spawn(process.execPath, ["--no-warnings", "../../server/app/main.js"], { stdio: "inherit", env: { ...process.env, DATA: join(place, "data"), CONFIG: join(place, "config"), PORT: "21993", DOOR: "\\\\.\\pipe\\deckbeard" } });
execFileSync(process.argv[2], ["/S"]); await sleep(5000);
execFileSync("reg", ["add", "HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge\\WebView2\\AdditionalBrowserArguments", "/v", "deckbeard.exe", "/t", "REG_SZ", "/d", "--remote-debugging-port=9222", "/f"]);
spawn(join(process.env.LOCALAPPDATA, "Deckbeard", "deckbeard.exe"), { detached: true, stdio: "ignore" }).unref();
let pages; for (let i = 0; i < 60 && !pages; i++) { await sleep(1000); pages = await chromium.connectOverCDP("http://127.0.0.1:9222").then((b) => b.contexts()[0], () => null); }
const find = async (start) => { for (let i = 0; i < 60; i++) { const p = pages.pages().find((q) => q.url().includes(start)); if (p) return p; await sleep(500); } throw new Error(`No page ${start}`); };
const home = await find("tauri.localhost"); await home.fill("#address", at); await home.click("#open"); const cards = await find("127.0.0.1:21993");
await cards.getByLabel("Your name").fill("Merlin"); await cards.getByLabel("Password", { exact: true }).fill("a long enough password"); await cards.getByRole("button", { name: "Make my login" }).click(); await cards.getByRole("heading", { name: "Your box is empty" }).waitFor();
const names = ["Adeline, Resplendent Cathar", "Akroma's Will", "Archaeomancer's Map", "Smothering Tithe", "Swords to Plowshares", "Aetherize", "Brainstorm", "Counterspell", "Cyclonic Rift", "Mystic Remora", "Rhystic Study", "Bitterblossom", "Damnation", "Demonic Tutor", "Toxic Deluge", "Vampiric Tutor", "Blasphemous Act", "Chaos Warp", "Dockside Extortionist", "Goblin Bombardment", "Jeska's Will", "Lightning Bolt", "Avenger of Zendikar", "Beast Within", "Craterhoof Behemoth", "Cultivate", "Eternal Witness", "Abrupt Decay", "Assassin's Trophy", "Atraxa, Praetors' Voice", "Dovin's Veto", "Arcane Signet", "Lightning Greaves", "Sol Ring", "Ancient Tomb", "Command Tower", "Urborg, Tomb of Yawgmoth"];
for (let i = 0; i < 120 && !(await cards.evaluate(() => fetch("/api/names?q=sol+ring", { headers: { "X-Deckbeard": "1" } }).then((r) => r.ok && r.json()).then((n) => n.hits.length > 0, () => false))); i++) await sleep(5000); // it gets the whole card list first
console.log("Added", await cards.evaluate(async (names) => {
  const H = { "X-Deckbeard": "1" }, get = (p, q) => fetch(`/api/${p}?${new URLSearchParams(q)}`, { headers: H }).then((r) => r.json()); let n = 0;
  for (const name of names) {
    const hit = (await get("names", { q: name, set: "" })).hits.find((x) => x.name === name); if (!hit) { console.log(name); continue; }
    const all = (await get("versions", { card: hit.card })).filter((v) => v.eur > 0 && v.finishes.includes("nonfoil")); if (!all.length) continue;
    const v = all[n % Math.min(all.length, 3)], paid = (v.eur * (n % 7 === 4 ? 1.12 : 0.6 + (n % 4) / 10)).toFixed(2);
    const r = await fetch("/api/cards", { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ printing: v.id, finish: "nonfoil", condition: "NM", lang: "en", quantity: 1 + (n % 5 === 0), paid, currency: "EUR" }) }); if (!r.ok) throw new Error(await r.text()); n++;
  } return n; }, names));
await cards.reload(); await cards.locator("main .card").first().waitFor(); await sleep(8000); await cards.locator("main [data-i]").nth(3).click(); await sleep(3000);
ps("-File", "clean.ps1"); ps("-File", "bar.ps1", "cards", "-Look");
if (process.env.WALK) { await (await import("./walk.mjs")).walk(cards, home); process.exit(process.exitCode ?? 0); }
await cards.goto(`${at}#me/general`); await sleep(1500); ps("-File", "bar.ps1", "settings", "-Look");
await cards.locator("[data-out]").filter({ visible: true }).first().click(); await cards.getByRole("heading", { name: "Log in" }).waitFor(); await sleep(1000); ps("-File", "bar.ps1", "login", "-Look"); process.exit(0);
