// Installs an older version, opens it, clicks "Update now" and checks that the new version opens.
// node update.mjs <old setup.exe> <new version> [folder with latest.json and the new setup.exe]
// With a folder, updates come from this computer. Without it, they come from GitHub.
// FOR=everyone tests the install in Program Files. Otherwise it's only for this user.
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const [oldSetup, newVersion, feed] = process.argv.slice(2);
const shownVersion = newVersion.replace(/-beta\.(\d+)$/, " beta $1"); // how people read it
const everyone = process.env.FOR === "everyone";
const mine = join(process.env.LOCALAPPDATA, "Deckbeard", "deckbeard.exe");
const shared = join(process.env.ProgramFiles, "Deckbeard", "deckbeard.exe");
const exe = everyone ? shared : mine;

// The version Windows knows for this user (HKCU) or for everyone (HKLM).
function installed(root) {
  try {
    const out = execFileSync("reg", ["query", `${root}\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Deckbeard`, "/v", "DisplayVersion", "/reg:64"], { stdio: "pipe" }).toString();
    return out.match(/DisplayVersion\s+REG_SZ\s+(\S+)/)?.[1];
  } catch { return undefined; }
}
function onlyOne(version) {
  assert.equal(installed(everyone ? "HKLM" : "HKCU"), version);
  assert.equal(installed(everyone ? "HKCU" : "HKLM"), undefined, "Installed twice");
  assert.ok(!existsSync(everyone ? mine : shared), "Installed twice");
}
mkdirSync("pictures", { recursive: true });

let damaged = false;
let released = false;
let looks = 0;
let downloads = 0;
if (feed) {
  const setup = readdirSync(feed).find((f) => f.endsWith("-setup.exe"));
  const latest = JSON.parse(readFileSync(join(feed, "latest.json"), "utf8"));
  latest.platforms["windows-x86_64"].url = "http://127.0.0.1:8787/setup.exe";
  createServer((req, res) => {
    if (req.url === (everyone ? "/latest.json" : "/beta.json")) {
      looks++;
      return res.end(JSON.stringify(released ? latest : { ...latest, version: "0.0.0" }));
    }
    if (req.url !== "/setup.exe") { res.statusCode = 404; return res.end(); }
    downloads++;
    const file = readFileSync(join(feed, setup));
    if (damaged) file[file.length >> 1] ^= 255;
    res.end(file);
  }).listen(8787, "127.0.0.1");
}

async function connect() {
  for (let i = 0; i < 90; i++) {
    try {
      const browser = await chromium.connectOverCDP("http://127.0.0.1:9222");
      const page = browser.contexts()[0]?.pages().find((p) => p.url().includes("tauri.localhost"));
      if (page) {
        await page.waitForFunction(() => document.getElementById("version")?.textContent, null, { timeout: 5000 });
        return { browser, page };
      }
      await browser.close();
    } catch {}
    await sleep(1000);
  }
  throw new Error("The program did not open");
}
const text = (page, id) => page.locator(`#${id}`).textContent();
const status = (page, part) =>
  page.waitForFunction((p) => document.getElementById("status").textContent.includes(p), part, { timeout: 60000 });

execFileSync(oldSetup, everyone ? ["/S", "/ALLUSERS"] : ["/S"]);
for (let i = 0; i < 60 && !existsSync(exe); i++) await sleep(1000);
assert.ok(existsSync(exe), "The program was not installed");
// Lets this test click in the window. Only for GitHub's throwaway machine, never for a real PC.
assert.ok(process.env.GITHUB_ACTIONS, "Only run this on GitHub");
execFileSync("reg", ["add", "HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge\\WebView2\\AdditionalBrowserArguments",
  "/v", "deckbeard.exe", "/t", "REG_SZ", "/d", "--remote-debugging-port=9222", "/f"]);
// The old version is a beta, so it looks for betas by itself. When it's for everyone, someone said no to them.
// This PC writes the time like in Denmark, while Windows itself is in English.
for (const [name, how] of [["sTimeFormat", "HH:mm:ss"], ["sShortTime", "HH:mm"]]) execFileSync("reg", ["add", "HKCU\\Control Panel\\International", "/v", name, "/d", how, "/f"]);
const settings = join(process.env.APPDATA, "io.github.gettic.deckbeard"); mkdirSync(settings, { recursive: true });
if (everyone || !feed) writeFileSync(join(settings, "beta.txt"), "no");
spawn(exe, { detached: true, stdio: "ignore" }).unref();

let { browser, page } = await connect();
const oldText = await text(page, "version");
console.log("Opened:", oldText);
assert.notEqual(oldText, `Version ${shownVersion}`);
if (oldText === "Version 0.0.1 beta 1") assert.match(await page.locator("main").textContent(), /The address of your Deckbeard/);

if (feed) {
  // The new version comes out while the program is open. Only the clock is moved, the rest is real.
  const later = (minutes) => page.evaluate((m) => { const now = Date.now; Date.now = () => now() + m * 60000; }, minutes);
  await status(page, "You have the newest version. Last checked at");
  await later(11);
  const before = looks;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  for (let i = 0; i < 20 && looks === before; i++) await sleep(500);
  assert.equal(looks, before + 1, "It did not look when the window came back");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await sleep(2000);
  assert.equal(looks, before + 1, "It looks too often");
  released = true;
  await later(61);
  await page.waitForFunction(() => !document.getElementById("update").hidden, null, { timeout: 90000 });
  assert.equal(await text(page, "version"), oldText);
  console.log("It finds a new version while it stays open");
}
await status(page, `Version ${shownVersion} is ready`);
await page.screenshot({ path: "pictures/before-update.png" });

await sleep(5000);
assert.equal(downloads, 0, "It downloaded something before the click");
assert.equal(await text(page, "version"), oldText);
console.log("Nothing is downloaded before the click");

if (feed) {
  damaged = true;
  await page.click("#update");
  await status(page, "The update didn't work");
  assert.equal(downloads, 1);
  assert.equal(await text(page, "version"), oldText);
  damaged = false;
  console.log("A damaged update is refused");
  await page.click("#check");
  await status(page, `Version ${shownVersion} is ready`);
}

await page.click("#update");
console.log("Clicked Update now"); if (feed) await status(page, "Installing it now").catch(() => console.log("It was gone before we could read what it says"));
await browser.close().catch(() => {});
let now;
for (let i = 0; i < 90 && now !== `Version ${shownVersion}`; i++) {
  await sleep(1000);
  try {
    ({ browser, page } = await connect());
    now = await text(page, "version");
    if (now !== `Version ${shownVersion}`) await browser.close();
  } catch {}
}
assert.equal(now, `Version ${shownVersion}`);
assert.ok(!existsSync(join(settings, "updating.txt")), "It still thinks the update has to come");
rmSync(join(settings, "beta.txt"), { force: true });
// The new version only asks GitHub. Before the very first release there is nothing there, and it has to say so.
await page.waitForFunction(() => !document.getElementById("status").textContent.startsWith("Looking"), null, { timeout: 60000 });
const last = await text(page, "status");
console.log("It says:", last);
assert.ok(last.startsWith("You have the newest version") || (feed && last.startsWith("Couldn't look for a new version")), last);
await page.screenshot({ path: "pictures/after-update.png" });
console.log("Updated by itself to:", now);
await page.click("#tell");
const opened = () => execFileSync("powershell", ["-NoProfile", "-Command",
  "(Get-CimInstance Win32_Process | Where-Object { $_.Name -ne 'powershell.exe' }).CommandLine"]).toString();
for (let i = 0; i < 20 && !opened().includes("2-problem.yml"); i++) await sleep(1000);
assert.ok(opened().includes(`&version=${newVersion}`), "The form did not open in the browser");
console.log("Tell us opens the form, with the version filled in");

assert.match(await page.evaluate(() => window.__TAURI__.core.invoke("clock")), /^\d\d:\d\d$/, "It doesn't write the time like this PC"); console.log("The time is written like this PC does it");

// Your own server, with a made-up Scryfall next to it.
const { startFake } = await import("../../server/test/fake.mjs");
const fake = await startFake();
const place = mkdtempSync(join(tmpdir(), "deckbeard-"));
mkdirSync(join(place, "data"));
const serve = () => spawn(process.execPath, ["--no-warnings", "../../server/app/main.js"], { stdio: ["ignore", "pipe", "inherit"],
  env: { ...process.env, DATA: join(place, "data"), CONFIG: join(place, "config"), PORT: "21993", SCRYFALL: fake.base, RATES: `${fake.base}/rates`, LEAST_CARDS: "5", DOOR: "\\\\.\\pipe\\deckbeard" } });
let server = serve(); server.stdout.on("data", (d) => process.stdout.write(d));
await sleep(3000);
// Asks Windows itself which windows the program has, and uses them as a person would.
const windows = (then = "") => execFileSync("powershell", ["-NoProfile", "-Command", `
  Add-Type -TypeDefinition 'using System; using System.Text; using System.Collections.Generic; using System.Runtime.InteropServices;
  public static class W { public delegate bool F(IntPtr h, IntPtr l);
    [DllImport("user32.dll")] static extern bool EnumWindows(F f, IntPtr l); [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int t, uint f); [DllImport("user32.dll")] public static extern IntPtr GetMenu(IntPtr h);
    [StructLayout(LayoutKind.Sequential)] public struct R { public int L,T,X,B; } [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r); [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
    [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr h, F f, IntPtr l); [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
    public static int Shown(IntPtr w) { int n = 0; EnumChildWindows(w, (h, l) => { var s = new StringBuilder(99); GetClassName(h, s, 99); if (s.ToString() == "WRY_WEBVIEW" && IsWindowVisible(h)) n++; return true; }, IntPtr.Zero); return n; }
    public static List<IntPtr> Of(uint id) { var all = new List<IntPtr>(); EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p); var s = new StringBuilder(99); GetWindowText(h, s, 99); if (p == id && IsWindowVisible(h) && s.ToString() == "Deckbeard") all.Add(h); return true; }, IntPtr.Zero); return all; } }'
  $all = [W]::Of((Get-Process deckbeard).Id); $h = $all[0]; ${then}; "$($all.Count) $h"`]).toString().trim();
let theWindow;
// How many pages the window shows. The browser itself always says "visible" while a test is connected, so ask Windows.
const shown = () => Number(windows('[Console]::Out.Write("shown " + [W]::Shown($h) + " ")').match(/shown (\d+)/)[1]);
// Our own top bar, with the real mouse
const bar = (...how) => execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "bar.ps1", ...how], { stdio: "inherit" });
const oneWindow = (when) => { const now = windows(); assert.match(now, /^1 /, `${now.split(" ")[0]} windows ${when}`); theWindow ??= now; assert.equal(now, theWindow, `Another window ${when}`); };
const resize = (w, h) => windows(`[void][W]::SetWindowPos($h, 0, 0, 0, ${w}, ${h}, 0x16)`);
const menu = () => { assert.match(windows('[Console]::Out.Write("bar " + [W]::GetMenu($h) + " ")'), /bar 0 /, "There is a menu bar"); windows("[void][W]::PostMessage($h, 0x112, [IntPtr]0x110, [IntPtr]0)"); }; // Alt and the space bar, Change server
const shot = (name) => void windows("[void][W]::SetWindowPos($h, [IntPtr]-1, 0, 0, 0, 0, 0x13); Start-Sleep -Milliseconds 400") ?? execFileSync("powershell", ["-NoProfile", "-Command", `Add-Type -AssemblyName System.Windows.Forms, System.Drawing; $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object Drawing.Bitmap $b.Width, $b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save("$PWD\\pictures\\window-${name}.png")`]);
const cardsPage = async () => {
  for (let i = 0; i < 40; i++) { const p = browser.contexts()[0].pages().find((q) => q.url().startsWith("http://127.0.0.1:21993")); if (p) return p; await sleep(500); }
  throw new Error(`Your cards didn't open. ${await text(page, "problem")}`);
};
const problem = (part) => page.waitForFunction((p) => document.getElementById("problem").textContent.includes(p), part, { timeout: 60000 });
const tryAddress = async (address) => { await page.fill("#address", address); await page.click("#open"); };
oneWindow("at the start");
await tryAddress(""); await problem("Fill in the address first"); await tryAddress("not an address"); await problem("That isn't an address");
await tryAddress("127.0.0.1:9"); await problem("Nothing answers");
await tryAddress(fake.base); await problem("it isn't Deckbeard");
await page.screenshot({ path: "pictures/address.png" });
if (everyone) writeFileSync(join(settings, "server.json"), JSON.stringify({ url: "http://127.0.0.1:21993/", id: "another" }));
await tryAddress("127.0.0.1:21993");
if (everyone) {
  // Another server was at the same address last time, so it has to warn first.
  await problem("This is another Deckbeard than last time");
  await page.screenshot({ path: "pictures/another-server.png" });
  await page.getByRole("button", { name: "Open it anyway" }).click();
  console.log("It warns when the server is another one than before");
}
const cards = await cardsPage();
await cards.getByRole("heading", { name: "Make the first login" }).waitFor();
assert.equal(await cards.getByRole("link", { name: "Download the PC program" }).filter({ visible: true }).count(), 0, "It offers the program inside the program");
await cards.screenshot({ path: "pictures/cards-window.png" });
oneWindow("after Open my cards");
const covered = () => cards.evaluate(() => [innerWidth, innerHeight]), whole = () => page.evaluate(() => [innerWidth, innerHeight - document.getElementById("bar").offsetHeight]);
for (let i = 0; i < 20 && String(await covered()) !== String(await whole()); i++) await sleep(500);
assert.deepEqual(await covered(), await whole(), "Your cards don't fill the window");
// A new version: a line under your cards, and Later puts it away.
await page.evaluate(() => { document.getElementById("update").hidden = false; line(); });
await sleep(1500); const strip = await page.evaluate(() => document.querySelector("footer").offsetHeight);
assert.ok(Math.abs((await whole())[1] - (await covered())[1] - strip) <= 2, `The line has no room: ${await whole()} and ${await covered()}, needs ${strip}`);
await shot("line"); await page.evaluate(() => document.getElementById("later").click()); await sleep(1000);
assert.deepEqual(await covered(), await whole(), "Later doesn't put the line away");
await page.evaluate(() => { document.getElementById("update").hidden = true; });
// Another size: your cards keep filling it.
resize(900, 640); await sleep(1500); assert.deepEqual(await covered(), await whole(), "Your cards don't follow the window"); await shot("smaller"); oneWindow("after another size");
// The menu shows the address again, and back.
const before = shown(); menu(); await page.waitForFunction(() => !document.getElementById("back").hidden, null, { timeout: 10000 }); await sleep(500); await shot("address-again"); oneWindow("after Change server");
const both = shown(); assert.equal(both, before - 1, `Your cards still cover the address: ${before} and ${both}`);
await page.click("#back"); await sleep(1000); assert.equal(shown(), before, "Your cards didn't come back"); oneWindow("after Back to my cards");
// The button in the settings can only make the program look. What it finds is in the line under your cards.
assert.equal(await cards.evaluate(() => window.deckbeardProgram), newVersion);
await sleep(11000); const where = cards.url(); await cards.evaluate(() => location.assign("/program/look")); await page.waitForFunction(() => !document.getElementById("later").hidden, null, { timeout: 20000 });
await page.waitForFunction(() => /newest version|Couldn't look/.test(document.getElementById("status").textContent), null, { timeout: 60000 }); await sleep(1000); await shot("asked"); assert.equal(await text(page, "later"), "Close");
assert.ok((await whole())[1] - (await covered())[1] > 30, "You can't see what it found"); assert.equal(cards.url(), where, "Your cards went to another page"); await cards.getByRole("heading", { name: "Make the first login" }).waitFor();
await page.click("#later"); await sleep(1000); assert.deepEqual(await covered(), await whole(), "Close doesn't put the line away"); oneWindow("after Check for updates");
console.log("Check for updates works from the settings");
// Betas: the page of your server can only make the program ask you.
const beta = () => page.evaluate(() => window.__TAURI__.core.invoke("saved_beta"));
if (newVersion.includes("-beta")) { // someone with a beta gets the next one too, until they say no
  assert.equal(await beta(), true, "A beta doesn't look for the next one"); assert.equal(await cards.evaluate(() => window.deckbeardBeta), true, "The settings don't know it");
  await cards.evaluate(() => location.assign("/program/beta")); await status(page, "You don't get new betas any more"); await page.click("#later"); await sleep(4000);
}
await cards.evaluate(() => location.assign("/program/beta")); await page.waitForFunction(() => !document.getElementById("beta").hidden, null, { timeout: 20000 }); await sleep(800); await shot("betas");
assert.equal(await beta(), false, "It wants betas by itself");
await page.click("#beta"); await sleep(1000); assert.equal(await beta(), true); assert.equal(await cards.evaluate(() => window.deckbeardBeta), true, "The settings don't know it");
await sleep(3000); await cards.evaluate(() => location.assign("/program/beta")); await status(page, "You don't get new betas any more"); assert.equal(await beta(), false); await page.click("#later"); await sleep(1000);
await cards.evaluate(() => location.assign("/program/server")); await page.waitForFunction(() => document.getElementById("server").checkVisibility() && !document.getElementById("back").hidden, null, { timeout: 10000 }); await page.click("#back"); await sleep(1000); assert.equal(shown(), before, "Your cards didn't come back");
console.log("Betas and Change server work from the settings");
if (!everyone) { execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "clean.ps1"]); bar("bar"); assert.deepEqual(await covered(), await whole(), "Your cards don't fill the window after all that"); oneWindow("after using the top bar");
  // Ctrl with + and - makes everything bigger and smaller, and 0 puts it back. 187, 189 and 48 are those keys.
  const zoom = () => cards.evaluate(() => devicePixelRatio), normal = await zoom(); bar("zoom", "-Ctrl", "187"); const bigger = await zoom(); bar("zoom", "-Ctrl", "48"); const back = await zoom(); bar("zoom", "-Ctrl", "189"); const smaller = await zoom(); bar("zoom", "-Ctrl", "48");
  assert.ok(bigger > normal && smaller < normal && back === normal && (await zoom()) === normal, `Ctrl with + and -: ${[normal, bigger, back, smaller]}`); console.log("Ctrl with +, - and 0 works"); }
console.log("It stays one window, also with another size, the address and a new version");
for (const command of ["install_update", "check_for_update", "saved_server", "open_server", "tell_us"]) {
  const got = await cards.evaluate((c) => window.__TAURI_INTERNALS__ ? window.__TAURI_INTERNALS__.invoke(c, { url: "http://x", id: "" }).then(() => "allowed", (e) => `refused: ${e}`) : "refused", command);
  assert.match(got, /^refused/, `The server's page may use ${command}`);
}
// Every kind of link to another website has to reach your own browser. This small website notes who came.
// The program itself also asks for a link for a moment, before it's stopped and given to your browser. That isn't a tab.
const came = []; createServer((req, res) => { if (req.headers["sec-fetch-site"] === "none") came.push(req.url); res.end("You can close this"); }).listen(8099, "127.0.0.1");
const leads = async (name, how) => {
  await cards.evaluate((n) => { const a = Object.assign(document.createElement("a"), { id: "try", href: `http://127.0.0.1:8099/${n}?idProduct=1&from=deckbeard`, textContent: n }); if (n !== "same") { a.target = "_blank"; a.rel = "noopener noreferrer"; } a.style.cssText = "position:fixed;top:0;left:0;z-index:99"; document.body.append(a); }, name);
  await how(cards.locator("#try")); await cards.evaluate(() => document.getElementById("try").remove());
  for (let i = 0; i < 40 && !came.includes(`/${name}?idProduct=1&from=deckbeard`); i++) await sleep(500);
  assert.ok(came.includes(`/${name}?idProduct=1&from=deckbeard`), `A link (${name}) didn't open in the browser. It got: ${came}`);
};
await leads("same", (a) => a.click()); await leads("new-window", (a) => a.click()); await leads("middle", (a) => a.click({ button: "middle" })); await leads("control", (a) => a.click({ modifiers: ["Control"] }));
await leads("script", () => cards.evaluate(() => { window.open("http://127.0.0.1:8099/script?idProduct=1&from=deckbeard", "_blank", "noopener"); }));
await sleep(3000); for (const n of ["same", "new-window", "middle", "control", "script"]) assert.equal(came.filter((u) => u.startsWith(`/${n}?`)).length, 1, `${n} opened more than once`);
// Help is a page of Deckbeard itself, so it stays in the window.
const visitors = came.length, was = cards.url(); await cards.getByRole("link", { name: "Help", exact: true }).first().click(); await cards.waitForURL(/#help/); await cards.screenshot({ path: "pictures/help.png" }); await sleep(2000);
assert.equal(came.length, visitors, "Help opened the browser"); oneWindow("after Help"); await cards.goBack(); await cards.waitForURL(was);
// The page's own links, with the real address first changed to the small website: a browser that is already open shows no address to look for.
for (const [name, part] of [["Tell us if something is wrong", "where=The+web+page"], ["See how it's made", "/gettic/deckbeard"]]) {
  const link = cards.getByRole("link", { name }), before = came.length; assert.match(await link.getAttribute("href"), /^https:\/\/github\.com\//);
  await link.evaluate((a) => { a.href = a.href.replace("https://github.com", "http://127.0.0.1:8099"); }); await link.click();
  const arrived = () => came.slice(before).some((u) => part.startsWith("/") ? u === part : u.includes(part)); for (let i = 0; i < 40 && !arrived(); i++) await sleep(500);
  assert.ok(arrived(), `${name} did not open in the browser. It got: ${came.slice(before)}`);
}
console.log("All links to other websites open in the browser");
await cards.evaluate(() => dispatchEvent(new CustomEvent("deckbeard-link", { detail: "https://www.cardmarket.com/en/Magic" }))); await cards.getByRole("heading", { name: "Your browser didn't open" }).waitFor(); await cards.screenshot({ path: "pictures/no-browser.png" });
await cards.locator("dialog").getByRole("button", { name: "Close", exact: true }).last().click(); await sleep(500);
assert.ok(cards.url().startsWith("http://127.0.0.1:21993"), "Another website opened in the window with your cards");
console.log("Opens your own server, which can't use anything of the program");

const again = async (gently) => {
  if (gently) windows("[void][W]::PostMessage($h, 0x10, [IntPtr]0, [IntPtr]0)");
  await browser.close().catch(() => {});
  if (gently) await sleep(3000);
  try { execFileSync("taskkill", ["/IM", "deckbeard.exe", "/F"], { stdio: "pipe" }); if (gently) console.log("It had to be stopped"); } catch { if (!gently) throw new Error("It wasn't running"); }
  await sleep(2000);
  spawn(exe, { detached: true, stdio: "ignore" }).unref();
  ({ browser, page } = await connect());
};
await again();
/** How it looks, in a few sizes of the window. */
const pictures = async (p) => {
  resize(1280, 820); await sleep(1500); if (everyone) return; // it was made small above
  for (const [w, h] of [[1280, 820], [1920, 1080], [2560, 1440]]) {
    try { execFileSync("powershell", ["-NoProfile", "-Command", `Set-DisplayResolution -Width ${Math.max(w, 1920)} -Height ${Math.max(h, 1080)} -Force`], { stdio: "pipe" }); } catch { console.log(`This screen can't be ${w}x${h}`); }
    await sleep(2000); resize(w, h); await sleep(1500);
    for (const [name, hash] of [["cards", "#cards"], ["settings", "#me/general"]]) { await p.goto(new URL(hash, p.url()).href); await sleep(1200); await shot(`${w}-${name}`); }
  }
  resize(1280, 820); await sleep(800);
};
let inside = await cardsPage(); await inside.getByRole("heading", { name: "Make the first login" }).waitFor();
theWindow = undefined; oneWindow("when it opens your cards by itself");
console.log("Next time it opens your cards by itself");
const secret = "a long enough password", logIn = async () => { await inside.getByLabel("Name", { exact: true }).fill("Merlin"); await inside.getByLabel("Password", { exact: true }).fill(secret); await inside.getByRole("button", { name: "Log in" }).click(); };
assert.equal(await inside.getByLabel("Code from the log").count(), 0, "It asks for the code at home"); await inside.getByLabel("Your name").fill("Merlin"); await inside.getByLabel("Password", { exact: true }).fill(secret);
await inside.getByLabel("Stay logged in").uncheck();
await inside.getByRole("button", { name: "Make my login" }).click(); await inside.getByRole("heading", { name: "Your box is empty" }).waitFor();
await sleep(35000); await again(); // the browser inside saves what it keeps every half minute
inside = await cardsPage(); await inside.getByRole("heading", { name: "Log in" }).waitFor();
console.log("Without Stay logged in, closing the program logs you out");
await inside.getByLabel("Remember my username").check(); await inside.getByLabel("Stay logged in").check(); await logIn(); await inside.getByRole("heading", { name: "Your box is empty" }).waitFor();
await sleep(35000); await again();
inside = await cardsPage(); await inside.getByRole("heading", { name: "Your box is empty" }).waitFor();
await pictures(inside); await inside.locator("[data-out]").filter({ visible: true }).first().click();
await inside.getByRole("heading", { name: "Log in" }).waitFor(); assert.equal(await inside.getByLabel("Name", { exact: true }).inputValue(), "Merlin"); assert.ok(await inside.getByLabel("Stay logged in").isChecked(), "The box isn't how it was left");
theWindow = undefined; oneWindow("after logging out");
console.log("With it you stay logged in, and your name is remembered");
// Backup codes as a text file: a download inside the program, into the normal Downloads folder.
if (!everyone) {
  await logIn(); await inside.getByRole("heading", { name: "Your box is empty" }).waitFor(); await inside.goto(new URL("#me/accounts", inside.url()).href); await inside.getByRole("button", { name: "Turn it on" }).click();
  await inside.getByLabel("Your password").fill(secret); await inside.keyboard.press("Enter"); const key = (await inside.locator(".key code").innerText()).replaceAll(" ", ""), { digits } = await import("../../server/test/digits.mjs");
  await inside.getByLabel("Code from the app").fill(digits(key, Date.now())); await inside.keyboard.press("Enter"); await inside.getByRole("button", { name: "Save as text file" }).waitFor();
  const wire = await inside.context().browser().newBrowserCDPSession(); await wire.send("Browser.setDownloadBehavior", { behavior: "default" }); // or the test itself catches the file, and Windows never gets it
  await inside.getByRole("button", { name: "Save as text file" }).click();
  const downloaded = () => readdirSync(join(process.env.USERPROFILE, "Downloads")).find((f) => /^Deckbeard backup codes .*\.txt$/.test(f));
  for (let i = 0; i < 20 && !downloaded(); i++) await sleep(500);
  await shot("backup-codes"); assert.ok(downloaded(), "The backup codes weren't saved"); console.log("Backup codes can be saved as a text file");
} else {
  // It doesn't feel like a web page: a card can't be marked, and the menu and the keys of a browser do nothing.
  const { marks, SIX } = await import("../../server/test/marks.mjs"); await logIn(); await inside.getByRole("heading", { name: "Your box is empty" }).waitFor();
  await inside.evaluate(async (six) => { for (const printing of six) { const r = await fetch("/api/cards", { method: "POST", headers: { "Content-Type": "application/json", "X-Deckbeard": "1" }, body: JSON.stringify({ printing, finish: "nonfoil", condition: "NM", lang: "en", quantity: 1 }) }); if (!r.ok) throw new Error(await r.text()); } }, SIX);
  const mouse = async (...all) => { let times = 0; for (const a of all) { if (a.type === "pointerMove") { times = 0; await inside.mouse.move(a.x, a.y, { steps: a.duration ? 5 : 1 }); } else if (a.type === "pointerDown") await inside.mouse.down({ clickCount: ++times }); else await inside.mouse.up({ clickCount: times }); } };
  await marks({ name: "The PC program", mouse, height: await inside.evaluate(() => innerHeight), see: (code) => inside.evaluate(`(${code})()`), shot: async () => (await inside.screenshot()).toString("base64"), visit: async (hash) => { await inside.evaluate((h) => { location.hash = h; }, hash); await inside.reload(); } });
  await inside.evaluate(() => { window.same = true; window.menus = []; addEventListener("contextmenu", (e) => menus.push(e.defaultPrevented)); }); await inside.locator("main .card").first().click({ button: "right" });
  for (const key of ["F5", "Control+r", "Control+p", "Control+s", "Control+u", "Control+j", "F3"]) { await inside.keyboard.press(key); await sleep(300); }
  assert.deepEqual(await inside.evaluate(() => [window.same, menus, document.activeElement.type]), [true, [true], "search"]); theWindow = undefined; oneWindow("after the keys of a browser"); console.log("No menu of a browser on a card, and its keys do nothing. F5 looks for your newest cards, F3 searches");
}
// The server stops while you're looking at your cards, and comes back.
server.kill(); await sleep(1000); await page.evaluate(() => askServer()); await status(page, "Your server doesn't answer"); await sleep(600); await shot("server-gone");
server = serve(); await sleep(4000); await page.evaluate(() => askServer()); await page.waitForFunction(() => document.getElementById("later").hidden, null, { timeout: 20000 });
console.log("It says so when your server stops, and the line goes away when it's back");
// Its own size and place, and a server that isn't there yet.
server.kill(); const size = () => windows("$r = New-Object W+R; [void][W]::GetWindowRect($h, [ref]$r); [Console]::Out.Write(\"at $($r.L) $($r.T) $($r.X) $($r.B) \")").match(/at ([-\d ]+) /)[1];
windows("[void][W]::SetWindowPos($h, 0, 60, 50, 1111, 733, 0x14)"); await sleep(1000); const left = size(); await again(true);
await page.waitForFunction(() => document.getElementById("wait-title").textContent === "Your Deckbeard isn't answering", null, { timeout: 60000 });
assert.equal(await text(page, "wait-where"), "http://127.0.0.1:21993/"); assert.ok(await page.locator("#again").isVisible()); assert.ok(!(await page.locator("#server").isVisible()));
await sleep(500); assert.equal(size(), left, "The window isn't where you left it"); await shot("not-answering"); if (!everyone) bar("bar-no-server", "-Quick"); await page.click("#other"); assert.ok(await page.locator("#address").isVisible());
await again(); await page.waitForFunction(() => !document.getElementById("wait-do").hidden, null, { timeout: 60000 }); server = serve(); await cardsPage();
console.log("It says so when your server is off, opens by itself when it's back, and the window is where you left it");
// Closed while it fills the screen: it opens like that again, and still knows its own size.
const command = (c) => windows(`[void][W]::PostMessage($h, 0x112, [IntPtr]${c}, [IntPtr]0)`); // what the buttons at the top ask Windows
command("0xF030"); await sleep(1500); const filled = size(); assert.notEqual(filled, left, "It doesn't get bigger"); await again(true); await cardsPage(); assert.equal(size(), filled, "It doesn't fill the screen again");
command("0xF120"); await sleep(1500); assert.equal(size(), left, "It forgot its own size after filling the screen"); console.log("It fills the screen again after closing, and goes back to its own size");
// An update that Windows didn't allow: the same version opens again, and says why.
writeFileSync(join(settings, "updating.txt"), "99.0.0"); await again(); await status(page, "Version 99.0.0 wasn't installed"); await sleep(6000); await shot("not-allowed"); assert.ok(!existsSync(join(settings, "updating.txt")));
if (everyone) assert.match(await text(page, "status"), /needs a yes/);
console.log("It says why an update didn't happen"); server.kill();
fake.close();
onlyOne(newVersion);
console.log("Installed once,", everyone ? "for everyone" : "only for this user");

await browser.close().catch(() => {});
if (everyone) execFileSync("taskkill", ["/IM", "deckbeard.exe", "/F"]); else bar("-Close");
await sleep(2000);
execFileSync(join(exe, "..", "uninstall.exe"), ["/S"]);
for (let i = 0; i < 30 && (existsSync(exe) || installed("HKLM") || installed("HKCU")); i++) await sleep(1000);
assert.ok(!existsSync(exe) && !installed("HKLM") && !installed("HKCU"), "Something is left after uninstalling");
for (const place of [process.env.PUBLIC, process.env.USERPROFILE]) assert.ok(!existsSync(join(place, "Desktop", "Deckbeard.lnk")), "The shortcut is still there");
console.log("Uninstalled, and nothing is left");
process.exit(0);
