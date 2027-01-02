// All of Deckbeard's pages. Text from cards and people is only ever put in as text, never as HTML.
const main = document.querySelector("#main"), said = document.querySelector("#said");
let state = {}, page = 0;
let seen = 0, behind = false, note = ""; // what this page knows of your changes, if another device changed more, and a line for the login page
const OUT = "You're logged out on this device. Log in to go on.";
const small = widths("(max-width: 1100px)"), wide = widths("(min-width: 1600px)"), foot = document.querySelector("footer");

/** el("p", { class: "quiet" }, "text", other) */
function el(tag, props = {}, ...inside) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k in e && !["list", "form"].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...inside.flat(Infinity).filter((x) => x != null && x !== false));
  return e;
}
const tell = (text) => { said.textContent = ""; requestAnimationFrame(() => { said.textContent = text; }); };

/** The same, and everyone sees it: a small line at the bottom for a few seconds. */
const toast = el("div", { class: "toast", popover: "manual", "aria-hidden": "true" }); let toasted;
function flash(text, wrong) {
  tell(text); toast.replaceChildren(ico(wrong ? "info" : "check"), el("span", {}, text)); toast.classList.toggle("bad", !!wrong);
  if (!toast.isConnected) document.body.append(toast);
  toast.hidePopover?.(); toast.showPopover?.(); // again, so it's also on top of a window that opened since
  toast.classList.add("up"); clearTimeout(toasted); toasted = setTimeout(() => { toast.classList.remove("up"); toast.hidePopover?.(); }, wrong ? 7000 : 3500);
}

/** Something takes long. Only the server knows if that's a disk that has to wake up, so ask it. It always answers. */
const waits = { all: 0, on: false };
async function sleepy() {
  const slow = await fetch("health").then((r) => r.json()).then((h) => h.slow, () => false);
  if (slow && waits.all > 0 && !waits.on) { waits.on = true; flash("Waking up your disk. This can take a few seconds…"); clearTimeout(toasted); }
}
function awake() { if (waits.on) { waits.on = false; toast.classList.remove("up"); toast.hidePopover?.(); } }

async function ask(path, body) {
  let answer; waits.all++; const late = setTimeout(sleepy, 1800);
  try {
    answer = await fetch(`api/${path}`, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json", "X-Deckbeard": "1" }, body: JSON.stringify(body) });
  } catch { throw new Error("Deckbeard's server doesn't answer. Check that it's running, and try again."); }
  finally { clearTimeout(late); if (--waits.all <= 0) awake(); }
  const result = await answer.json().catch(() => ({})), changes = Number(answer.headers.get("X-Changes"));
  if (changes) { if (changes > seen + 1) behind = true; seen = Math.max(seen, changes); }
  if (answer.ok) return result;
  if (answer.status === 401 && state.person) { state.person = null; note = result.out ?? OUT; show(); }
  if (result.must && state.person && !state.person.must) { state.person.must = true; show(); } // the owner just asked you for two-step login
  throw new Error(result.error ?? "Something went wrong. Try again.");
}

const round = new Intl.NumberFormat("da-DK", { maximumFractionDigits: 0 });
/** Prices come in euros, and are shown in the money you chose. */
function priceParts(eur, rough) {
  const mine = state.person?.currency ?? "DKK", [money, rate] = state.rate?.[mine] ? [mine, state.rate[mine]] : ["EUR", 1];
  return new Intl.NumberFormat(money === "DKK" ? "da-DK" : undefined, { style: "currency", currency: money, ...(rough && { maximumFractionDigits: 0 }) }).formatToParts(eur * rate)
    .map((p) => p.type === "currency" ? { ...p, value: p.value.replace("kr.", "kr") } : p);
}
const price = (eur, rough) => eur == null ? "No price" : priceParts(eur, rough).map((p) => p.value).join("");
const bigPrice = (eur) => el("div", { class: "big" }, eur == null ? el("small", {}, "No price") : priceParts(eur).map((p) => p.type === "currency" ? el("small", {}, p.value) : p.value));
/** Only the card's number, or its name when Scryfall doesn't know the number. Cardmarket blocked people who came with the rest of Scryfall's link. */
const plain = (url) => { const { origin, pathname, searchParams: has } = new URL(url), key = ["idProduct", "searchString"].find((k) => has.get(k)); return origin + pathname + (key ? `?${new URLSearchParams({ [key]: has.get(key) })}` : ""); };
/** Only ever a link to Cardmarket itself. */
/** A few cards have no page of their own that we know of. Then it opens a search, and the button says so. */
const shop = (url, name, text = /\/Search\?/.test(url ?? "") ? "Search Cardmarket" : "Cardmarket") => /^https:\/\/www\.cardmarket\.com\//.test(url ?? "") && el("a", { class: "btn", href: plain(url), target: "_blank", rel: "noopener noreferrer", "aria-label": `${/^Search/.test(text) ? "Search Cardmarket for " : ""}${name}${/^Search/.test(text) ? "" : " on Cardmarket"}, opens another website`, onclick: askFirst }, text, ico("out"));
/** Cardmarket doesn't show its pages to everyone who isn't logged in there. Say so once on each device, before you stand there with an empty page. */
let warned = false;
async function askFirst(e) {
  if (warned ||= kept("cardmarket", "") === "told") return;
  e.preventDefault(); const link = e.currentTarget;
  const go = await ontop("Cardmarket may ask you to log in", (done) => el("div", { class: "no-link" }, el("p", {}, "Cardmarket is another website. If you aren't logged in there, it can show an almost empty page that says “Please login and retry”. Log in on cardmarket.com in the same browser, and then open the card from here again."), el("p", { class: "ty" }, "You don't need it to see what a card is worth. That price is already here."), el("div", { class: "acts" }, el("button", { class: "btn p", type: "button", onclick: () => done(true) }, "Open Cardmarket", ico("out")), el("button", { class: "btn", type: "button", onclick: () => done(false) }, "Not now"))));
  if (!go) return; warned = true; keep("cardmarket", "told"); link.isConnected ? link.click() : window.open(link.href, "_blank", "noopener");
}
const many = (n, one, more) => `${round.format(n)} ${n === 1 ? one : more}`;
const COLORS = { 0: "White", 1: "Blue", 2: "Black", 3: "Red", 4: "Green", 5: "Multicolor", 6: "Colorless", 7: "Land" };
const FOIL = { nonfoil: "Not foil", foil: "Foil", etched: "Etched foil" };
const CONDITION = { MT: "Mint", NM: "Near mint", EX: "Excellent", GD: "Good", LP: "Light played", PL: "Played", PO: "Poor" };
const LANG = { en: "English", de: "German", fr: "French", it: "Italian", es: "Spanish", pt: "Portuguese", ja: "Japanese", ko: "Korean", ru: "Russian", zhs: "Chinese, simplified", zht: "Chinese, traditional" };
const RARITY = { common: "Common", uncommon: "Uncommon", rare: "Rare", mythic: "Mythic rare", special: "Special", bonus: "Bonus" };
const PANELS = { card: "Card color", grey: "Dark grey", ember: "Ember", night: "Midnight blue", forest: "Forest", dusk: "Dusk violet", black: "Black" };
const place = (c) => `${c.setcode.toUpperCase()} ${c.number}`;
const kind = (c) => `${CONDITION[c.condition]}${c.finish === "nonfoil" ? "" : `, ${FOIL[c.finish].toLowerCase()}`}${c.lang === "en" ? "" : `, ${LANG[c.lang]}`}`;
const kept = (name, usual) => { try { return localStorage.getItem(name) ?? usual; } catch { return usual; } };
const keep = (name, value) => { try { localStorage.setItem(name, value); } catch {} };

const ico = (name) => el("i", { class: `ic i-${name}`, "aria-hidden": "true" });
const WORDS = { W: "white", U: "blue", B: "black", R: "red", G: "green", C: "colorless", T: "tap", Q: "untap", X: "X", P: "life" };
/** One mana symbol, such as R or W/U. The server gets it once, and keeps it. */
function mana(code, silent) {
  const clean = code.toUpperCase().replace("½", "HALF").replace("∞", "INFINITY").replace(/[^0-9A-Z]/g, ""), words = code.split("/").map((c) => WORDS[c] ?? c).join(" or ");
  return el("img", { class: "ms", src: `api/symbol/${clean}`, alt: silent ? "" : words, onerror() { this.replaceWith(silent ? "" : `{${code}}`); } });
}
const withSymbols = (text) => text.split(/(\{[^{}]+\})/).filter(Boolean).map((t) => /^\{.+\}$/.test(t) ? mana(t.slice(1, -1)) : t);
const costOf = (cost) => cost && el("span", { class: "cost" }, el("span", { class: "hide" }, "Costs"), withSymbols(cost));
const colorSign = (id) => id === "5" ? el("span", { class: "five" }, [..."WUBRG"].map((c) => mana(c, true))) : id === "7" ? el("span", { class: "ms land" }, ico("land")) : id in COLORS && mana("WUBRG C"[id], true);

/** The symbol of a set, in the color of the rarity like on the card. Without a symbol only the code is left. */
const signs = new Map();
function setSign(code, rarity) {
  const src = new URL(`api/set/${encodeURIComponent(code)}`, location.href).href, sign = el("i", { class: `ic sign ${rarity in RARITY ? `r-${rarity}` : ""}`, "aria-hidden": "true" });
  sign.style.setProperty("--i", `url("${src}")`);
  if (!signs.has(code)) signs.set(code, new Promise((done) => { const i = new Image(); i.onload = () => done(true); i.onerror = () => { done(false); signs.delete(code); }; i.src = src; }));
  signs.get(code).then((ok) => { if (!ok) sign.remove(); });
  return sign;
}
/** A set, the way you chose: its short code, or its full name. */
function setOf(c, after) {
  const full = state.person.sets === "name" && c.setname, code = c.setcode.toUpperCase();
  return el("span", { class: "set", title: `${c.setname ?? code}${c.rarity ? `, ${(RARITY[c.rarity] ?? c.rarity).toLowerCase()}` : ""}` }, setSign(c.setcode, c.rarity), full ? [el("span", { class: "long" }, c.setname), el("small", {}, code)] : code, after && el("span", {}, after));
}

function picture(id, name, have = true, alt = "") {
  const none = () => el("div", { class: "card nopic" }, name);
  if (!have) return none();
  return el("img", { class: "card", src: `api/picture/${id}`, alt, loading: "lazy", width: 488, height: 680, onerror() { this.replaceWith(none()); } });
}
let ids = 0;
function field(label, input, hint) {
  input.id ||= `f${++ids}`;
  const h = hint && el("p", { class: "hint", id: `${input.id}-h` }, hint);
  if (h) input.setAttribute("aria-describedby", h.id);
  return el("div", {}, el("label", { htmlFor: input.id }, label), input.type === "password" ? eyed(input) : input, h);
}
/** A password with an eye, to see what you typed. It's a password again when you send it. */
function eyed(input) {
  const b = el("button", { class: "look", type: "button", onclick() { draw(input.type === "password"); input.focus(); } });
  const draw = (on) => { input.type = on ? "text" : "password"; b.replaceChildren(ico(on ? "eye-slash" : "eye")); b.title = on ? "Hide the password" : "Show the password"; b.setAttribute("aria-label", b.title); };
  draw(false); input.hide = () => draw(false); return el("div", { class: "eyed" }, input, b);
}
const choose = (options, value, onchange) => { const s = el("select", { onchange }, Object.entries(options).map(([v, t]) => el("option", { value: v }, t))); if (value in options) s.value = value; return s; };

/** What is wrong with what you typed, in our own words. The browser's own box looks like it belongs to another program. */
function wrongWith(i) {
  const v = i.value.trim();
  if (i.type === "number") return (!v && !i.required && !i.validity.badInput) || (v && Number.isInteger(Number(v)) && Number(v) >= Number(i.min) && Number(v) <= Number(i.max)) ? "" : `Type a number from ${i.min} to ${i.max}.`;
  if (!i.required) return "";
  if (!v) return "Fill this in first.";
  if (i.minLength > 0 && i.value.length < i.minLength) return `Use at least ${i.minLength} characters.`;
  return i.pattern && !new RegExp(`^(?:${i.pattern})$`).test(i.value) ? i.dataset.wrong : "";
}
/** Says it under each field that isn't right, and goes to the first one. True when everything is right. */
function allRight(inputs) {
  let first;
  for (const i of inputs) {
    i.clear?.(); const what = i.type !== "checkbox" && !i.closest("[hidden]") && wrongWith(i); if (!what) continue;
    const says = el("p", { class: "bad", id: `bad${++ids}`, role: "alert" }, what), was = i.getAttribute("aria-describedby");
    (i.closest(".row") ?? i.closest(".eyed") ?? i).after(says); i.setAttribute("aria-invalid", "true"); i.setAttribute("aria-describedby", `${says.id} ${was ?? ""}`.trim());
    i.clear = () => { says.remove(); i.removeAttribute("aria-invalid"); was ? i.setAttribute("aria-describedby", was) : i.removeAttribute("aria-describedby"); i.clear = null; };
    i.addEventListener("input", () => i.clear?.(), { once: true }); first ??= i;
  }
  first?.focus(); return !first;
}
/** A form that shows what went wrong, and can't be sent twice. */
function form(button, fields, send, icon) {
  const wrong = el("p", { class: "wrong", role: "alert" });
  const b = el("button", { class: "btn p" }, icon && ico(icon), button);
  const all = fields.flat(Infinity).filter(Boolean).flatMap((f) => [f, ...(f.querySelectorAll?.("input") ?? [])]), whose = all.some((f) => f.type === "password") && !all.some((f) => f.name === "username" || f.name === "friend") && state.person;
  return el("form", { method: "post", noValidate: true, async onsubmit(e) {
    e.preventDefault(); wrong.textContent = ""; if (!allRight(this.querySelectorAll("input"))) return; b.disabled = true; for (const f of all) f.hide?.();
    try { await send(); } catch (error) { wrong.textContent = error.message; } finally { b.disabled = false; }
  } }, whose && el("input", { class: "whose", type: "text", name: "username", autocomplete: "username", tabIndex: -1, "aria-hidden": "true", value: whose.name }), fields, wrong, b);
}
// Password managers look at the id and the name of a field, and want to know whose password it is.
const named = (name) => ({ name, id: `${name}-${++ids}` });
const password = (mode) => el("input", { ...named(mode === "new-password" ? mode : "password"), type: "password", autocomplete: mode, required: true, maxLength: 200, ...(mode === "new-password" && { minLength: 6 }) });
const nameBox = () => el("input", { ...named("username"), type: "text", autocomplete: "username", required: true, maxLength: 30, autocapitalize: "none", spellcheck: false });
const codeBox = () => el("input", { ...named("backup-code"), type: "text", class: "code", autocomplete: "one-time-code", required: true, maxLength: 20, autocapitalize: "characters", spellcheck: false, placeholder: "ABCD-EFGH-JKLM" });
/** Something you can turn on or off. This device remembers it. */
function tick(name, text) { const box = el("input", { type: "checkbox", class: "tick", checked: kept(name, "") === "yes" }); box.row = el("label", { class: "check" }, box, text); return box; }
const stayBox = () => tick("stay", "Stay logged in");
/** Another address opens the page by itself, so it must not be opened twice. */
const toCards = () => { if (location.hash === "#cards") show(); else location.hash = "#cards"; };
let typed = null; // the password, only until the next page, for who has to set up two-step login right away
async function enter(path, body, stay) {
  const { ticket } = await ask(path, { ...body, ...(stay && { stay: stay.checked }) }); if (stay) keep("stay", stay.checked ? "yes" : "");
  if (ticket) return codePage(ticket);
  typed = body.password ?? null; state = await ask("state"); seen = state.changes ?? 0; toCards(); }

function door(title, ...inside) {
  document.body.className = "out";
  main.className = "";
  main.replaceChildren(el("div", { class: "door" }, el("img", { src: "wizard-login.webp", alt: "", width: 1204, height: 2260 }),
    el("div", { class: "box" }, el("h1", {}, "Deckbeard"), el("p", { class: "tag" }, "All your Magic cards in one place."), el("h2", {}, title), note && el("p", { class: "note", role: "status" }, note), inside), foot));
  note = "";
}
/** The PC program never lets a server's page do anything. It can only ask, by going to an address the program knows. */
const askProgram = (what) => location.assign(`/program/${what}`);
/** 0.2.0-beta.1 is "0.2.0 beta 1" for people. */
const plainVersion = (v) => v.replace(/-beta\.(\d+)$/, " beta $1");
/** The PC program, for someone on a PC who doesn't use it yet. The program itself says that it's there. */
const phone = matchMedia("(hover: none)").matches || /Android|iPhone|iPad/.test(navigator.userAgent), program = !!window.deckbeardProgram;
/** The PC program and the server each have a version of their own. Inside the program you see both, or it looks like an update went wrong. */
const mixed = () => typeof window.deckbeardProgram === "string";
const bothVersions = () => [`This program: ${plainVersion(window.deckbeardProgram)}`, `Your server: ${plainVersion(state.version ?? "")}`];
const isBefore = (a, b) => { const parts = (v) => { const [n, beta] = v.split("-beta."); return [...n.split(".").map(Number), beta ? Number(beta) : Infinity]; }, x = parts(a), y = parts(b), i = x.findIndex((n, k) => n !== y[k]); return i >= 0 && x[i] < y[i]; };
/** Which of the two is behind, and what to do. A beta is allowed to be ahead. */
function whoIsBehind() {
  const mine = window.deckbeardProgram, theirs = state.version ?? "";
  if (!/-beta/.test(mine) && isBefore(theirs, mine)) return `Your server has an older version than this program. ${state.person?.owner ? "To update it on Unraid, go to Docker, click Check for updates, and apply the update for Deckbeard." : "The person who runs it can update it."}`;
  if (!/-beta/.test(theirs) && isBefore(mine, theirs)) return "This program has an older version than your server. Click Check for updates.";
  return "";
}
const lookForUpdate = () => el("button", { class: "btn", type: "button", onclick: () => askProgram("look") }, "Check for updates");
function getProgram() {
  if (typeof window.deckbeardProgram === "string") return el("button", { class: "link", type: "button", onclick: () => askProgram("server") }, "Change server");
  if (phone || program) return null;
  const a = foot.querySelector("[download]").cloneNode(); a.className = "btn get"; a.append(ico("download"), el("span", {}, "Download the PC program"), el("small", {}, "For Windows"));
  return a;
}
function firstPage() {
  const code = state.code && codeBox(), name = nameBox(), pass = password("new-password"), stay = stayBox();
  door("Make the first login", code ? el("p", {}, "You're not opening this from home, so it needs a code from the log of your server. Or open it at home instead, such as with WebUI on Unraid. Then you don't need the code.")
    : el("p", {}, "This one is yours: whoever makes it runs this Deckbeard. Do it before you open Deckbeard to the internet."),
    form("Make my login", [code && field("Code from the log", code), field("Your name", name), field("Password", pass, "At least 6 characters. Longer is safer, such as a short sentence."), stay.row],
      async () => { try { await enter("first", { code: code ? code.value : undefined, name: name.value, password: pass.value }, stay); } catch (error) { await lookAgain(); if (state.first) throw error; } }), getProgram());
}
function loginPage() {
  const name = nameBox(), pass = password("current-password"), remember = tick("remember", "Remember my username"), stay = stayBox();
  if (remember.checked) name.value = kept("name", "");
  door("Log in", form("Log in", [field("Name", name), field("Password", pass), el("div", { class: "checks" }, remember.row, stay.row)], async () => {
    await enter("login", { name: name.value, password: pass.value }, stay);
    keep("remember", remember.checked ? "yes" : ""); keep("name", remember.checked ? name.value.trim() : ""); // only ever the name
  }), el("div", {}, el("a", { class: "link", href: "#forgot" }, "I forgot my password")), getProgram());
  if (name.value && !phone) pass.focus();
}
// Two-step login (2FA)
const digitBox = () => el("input", { ...named("totp"), type: "text", class: "code", inputMode: "numeric", autocomplete: "one-time-code", required: true, maxLength: 7, pattern: "[0-9 ]{6,7}", "data-wrong": "It's the 6 digits from the app.", spellcheck: false, placeholder: "123 456" });
/** After the password. With a backup code for who doesn't have the phone. */
function codePage(ticket, backup) {
  const code = backup ? codeBox() : digitBox();
  door("One more step", el("p", {}, backup ? "Type one of the backup codes you saved. Each one works once." : "Open the authenticator app on your phone, and type the 6 digits it shows for Deckbeard."),
    form("Log in", [field(backup ? "Backup code" : "Code from the app", code)], () => enter("code", { ticket, code: code.value })),
    el("div", { class: "checks" }, el("button", { class: "link", type: "button", onclick: () => codePage(ticket, !backup) }, backup ? "Use the app instead" : "I don't have my phone"), el("button", { class: "link", type: "button", onclick: () => loginPage() }, "Start over")),
    backup && el("p", {}, "No backup codes either? Whoever runs this Deckbeard can turn two-step login off for you."));
  code.focus();
}
/** Draws a QR code from rows of 0 and 1. Always dark on white, or a phone can't read it. */
function qr(rows) {
  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
  path.setAttribute("d", rows.flatMap((row, y) => [...row.matchAll(/1+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`)).join(""));
  for (const [k, v] of Object.entries({ viewBox: `0 0 ${rows.length} ${rows.length}`, class: "qr", role: "img", "aria-label": "QR code for your authenticator app", "shape-rendering": "crispEdges" })) svg.setAttribute(k, v);
  svg.append(path); return svg;
}
/** Also works on a page without https, where a browser doesn't allow the newer way. */
function copyButton(text) {
  const b = el("button", { class: "btn", type: "button", async onclick() {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch { const t = el("textarea", { class: "hide", value: text }); b.after(t); t.select(); ok = document.execCommand("copy"); t.remove(); b.focus(); }
    b.lastChild.textContent = ok ? "Copied" : "Copy it by hand"; tell(b.lastChild.textContent); setTimeout(() => { b.lastChild.textContent = "Copy"; }, 2500);
  } }, ico("copy"), el("span", {}, "Copy"));
  return b;
}
function backupCodes(box, codes, done) {
  const ok = el("button", { class: "btn p", type: "button", onclick: done }, "I have saved them");
  box.parentElement.querySelector(".cancel")?.remove(); // or the codes are gone before you saved them
  box.replaceChildren(el("h3", { tabIndex: -1 }, "Save your backup codes"), el("p", { class: "hint" }, "Lost your phone? Then one of these gets you in. Each one works once. You only see them now, so keep them somewhere other than on your phone."),
    el("ul", { class: "backups" }, codes.map((c) => el("li", {}, c))), el("div", { class: "acts" }, ok, el("button", { class: "btn", type: "button", onclick: (e) => saveCodes(codes, e.currentTarget) }, ico("download"), el("span", {}, "Save as text file")), copyButton(codes.join("\n"))));
  box.firstChild.focus();
}
/** The codes as a small text file, that still says what it is when you find it in five years. */
function saveCodes(codes, button) {
  const day = new Date(), two = (n) => String(n).padStart(2, "0"), date = `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;
  const text = ["Backup codes for Deckbeard", "", `Address:  ${location.origin}`, `Username: ${state.person.name}`, `Made on:  ${date}`, "", "Each code works once. Use one when you don't have your phone:", "log in, press \"I don't have my phone\", and type a code.", "New codes make these stop working. Keep this file somewhere safe.", "", ...codes, ""].join("\r\n");
  const link = el("a", { href: URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" })), download: `Deckbeard backup codes ${date}.txt` });
  document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 60000); tell("Saved as a text file");
  button.lastChild.textContent = "Saved"; setTimeout(() => { button.lastChild.textContent = "Save as text file"; }, 2500);
}
/** Turning it on: your password, the picture to scan, a first code, and then the backup codes. */
async function setUp(box, done, pass) {
  const begin = async (password) => {
    const { key, link, picture } = await ask("2fa/start", { password }), code = digitBox(), parts = key.match(/.{1,4}/g).join(" ");
    box.replaceChildren(el("div", { class: phone ? "scan last" : "scan" }, el("div", { class: "pic" }, phone && el("p", {}, "Is the app on another phone? Scan this with it:"), qr(picture)), el("ol", {},
      el("li", {}, el("b", {}, "Get an authenticator app on your phone"), el("span", {}, "Such as Google Authenticator, Microsoft Authenticator or Aegis. They are free.")),
      el("li", {}, el("b", {}, phone ? "Add Deckbeard to it" : "Scan the picture with that app"), phone && /^otpauth:/.test(link) && el("a", { class: "btn", href: link }, "Open my app"), el("span", {}, phone ? "Or type this key into the app:" : "Can't scan it, or do you keep it in a password manager? Use this key instead:"), el("span", { class: "key" }, el("code", {}, parts), copyButton(key))),
      el("li", {}, el("b", {}, "Type the 6 digits the app shows"), form("Turn it on", [field("Code from the app", code)], async () => { const { codes } = await ask("2fa/on", { code: code.value }); backupCodes(box, codes, done); })))));
    code.focus({ preventScroll: phone });
  };
  if (pass) try { return await begin(pass); } catch {}
  const old = password("current-password");
  box.replaceChildren(form("Next", [field("Your password", old)], () => begin(old.value))); box.querySelector(".btn").classList.remove("p"); if (!box.closest(".door")) old.focus();
}
/** The owner wants you to use it, so there is nothing else to do first. */
function mustPage() {
  const box = el("div", { class: "setup" }), pass = typed; typed = null;
  door("Turn on two-step login", el("p", {}, "Whoever runs this Deckbeard wants you to use it. It takes a minute. From then on, a stolen password isn't enough to get in."), box, el("div", {}, el("button", { class: "link", type: "button", onclick: logOut }, "Log out")));
  main.firstChild.classList.add("wide"); setUp(box, () => { state.person.must = false; state.person.twostep = true; show(); }, pass);
}
async function logOut() { note = ""; try { await ask("logout", {}); } catch {} state.person = null; added.length = 0; fresh.clear(); Object.assign(look, { q: "", part: null, card: null, open: false, count: 0, top: 0 }); toCards(); }
function forgotPage() {
  const code = codeBox(), pass = password("new-password"), stay = stayBox();
  door("New password", el("p", {}, "Ask the person who gave you your login for a code. Type it here, and choose a new password."),
    form("Use this password", [field("Code", code), field("New password", pass, "At least 6 characters. Longer is safer, such as a short sentence."), stay.row], () => enter("forgotten", { code: code.value, password: pass.value }, stay)),
    el("details", { class: "mine" }, el("summary", {}, "I run this Deckbeard myself"), el("p", {}, "You can make a code on the server. On Unraid: click Deckbeard's icon on the Docker page, choose Console, and type:"), el("div", { class: "key" }, el("code", {}, "deckbeard new-password"), copyButton("deckbeard new-password"))), wayBack("Log in", () => { location.hash = "#cards"; }));
}
function troublePage({ text, backup, kind }) {
  door("Deckbeard stopped to keep your cards safe", el("p", {}, text),
    backup && el("p", {}, `${kind === "newer" ? `Or go back to how your cards were on ${backup}, just before the newer version. What you changed after that isn't in there.` : `There is a good backup from ${backup}.`} To use it, open Deckbeard's Console on the server and type: deckbeard use-backup`),
    kind === "missing" && el("p", {}, "Did you empty the folder yourself, and want to begin again? Then type: deckbeard start-fresh"),
    el("button", { class: "btn p", onclick: start }, "Try again"));
}

// The order of your cards. The server knows the same words, in order.js.
const ORDERS = { "color,name": "Color, then A to Z", name: "A to Z", "set,number": "Set, then card number", "set,color,name": "Set, then color, then A to Z", added: "Newest first", price: "Most valuable first" };
const STEPS = { // its name, the normal way, the other way, and what you jump to
  color: ["Color", "White to land", "Land to white", "color"], name: ["Name", "A to Z", "Z to A", "letter"], set: ["Set", "Newest set first", "Oldest set first", "set"],
  number: ["Card number", "Lowest first", "Highest first"], type: ["Card type", "Creatures first", "Lands first", "card type"], rarity: ["Rarity", "Rarest first", "Common first", "rarity"],
  mana: ["Mana cost", "Lowest first", "Highest first", "mana cost"], price: ["Price", "Most valuable first", "Cheapest first"], added: ["Date added", "Newest first", "Oldest first", "day"],
  copies: ["Number of copies", "Most first", "Fewest first", "number of copies"], condition: ["Condition", "Best first", "Worst first", "condition"],
  foil: ["Foil", "Not foil first", "Foil first", "kind of foil"], language: ["Language", "English first", "English last", "language"],
};
const TYPES = ["Creature", "Planeswalker", "Battle", "Instant", "Sorcery", "Artifact", "Enchantment", "Land", "Token or something else"];
const keyOf = (step) => step.replace(/^-/, "");
const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
/** What a heading says. */
function titleOf(key, { part, title }) {
  if (key === "set") return title ?? part.toUpperCase();
  if (part === "") return "Not in the card list";
  return { color: () => COLORS[part], name: () => part === "#" ? "Numbers and signs" : part, type: () => TYPES[part], rarity: () => RARITY[part] ?? part, mana: () => `${Number(part)} mana`,
    added: () => day.format(new Date(part)), copies: () => many(Number(part), "copy", "copies"), condition: () => CONDITION[part], foil: () => FOIL[part], language: () => LANG[part] }[key]();
}

/** The top of a page: its name, one line about it, and what you can do there. */
function topOf(title, line, ...tools) {
  return el("div", { class: "top" }, el("img", { class: "face small", src: "face.jpg", alt: "" }), el("div", { class: "ti" }, el("h1", {}, title), line), tools);
}
/** Pictures or a list. This device remembers it. */
function viewSwitch(name, changed) {
  const now = () => kept(name, "pictures") === "list" ? "list" : "pictures";
  const buttons = [["pictures", "Pictures"], ["list", "List"]].map(([v, text]) => el("button", { type: "button", "aria-pressed": String(now() === v), onclick() { keep(name, v); buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === this))); changed(v); } }, ico(v), el("span", {}, text)));
  return [el("div", { class: "fld tog", role: "group", "aria-label": "Show as" }, buttons), now];
}

/** Bigger and smaller cards. By itself the size fits the window, and few cards get bigger. This device remembers what you choose.
    "few" says how many cards there are, when all of them should fit on the screen. */
const narrow = widths("(max-width: 600px)");
function zoomer(box, { least, across, few }) {
  let cols = 0, usual = 0, gap = 0, wide = 0;
  const cell = (c) => (wide - gap * (c - 1)) / c, fits = (w) => (wide + gap) / (w + gap);
  const button = (by, icon, label) => el("button", { type: "button", "aria-label": label, title: label, onclick() { keep("size", String(cell(cols - by) / usual)); fit(); tell(`${many(cols, "card", "cards")} in a row`); } }, ico(icon));
  const less = button(-1, "zoom-out", "Smaller cards"), more = button(1, "zoom-in", "Bigger cards"), group = el("div", { class: "fld tog zoom", role: "group", "aria-label": "Size of the cards" }, less, more);
  function fit() {
    const grid = box.querySelector(".grid"); group.hidden = !grid; if (!grid?.clientWidth) return;
    wide = grid.clientWidth; gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
    const n = few?.() ?? 0, high = innerHeight - box.getBoundingClientRect().top - 20;
    usual = narrow.matches ? cell(across) : Math.min(300, Math.max(least, wide / 7));
    if (n && !narrow.matches) for (let c = 1; c < 30; c++) { const w = cell(c); if (w <= 340 && Math.ceil(n / c) * (w * 1.394 + 82) <= high) { usual = Math.max(usual, w); break; } }
    const low = narrow.matches ? 1 : Math.max(1, Math.ceil(fits(480))), top = narrow.matches ? 3 : Math.max(low, Math.floor(fits(110)));
    cols = Math.min(top, Math.max(low, Math.round(fits(usual * (Number(kept("size", "1")) || 1)))));
    box.style.setProperty("--cols", cols); box.style.setProperty("--k", narrow.matches ? Math.min(1.25, Math.max(1, cell(cols) / cell(across))).toFixed(3) : Math.min(1.3, Math.max(.9, cell(cols) / 190)).toFixed(3));
    more.disabled = cols <= low; less.disabled = cols >= top;
  }
  const sized = new ResizeObserver(() => { if (!box.isConnected) return; fit(); }); sized.observe(box);
  return [group, fit];
}

// Windows and panels on top of the page. Back closes the one on top, and everything else that closes one goes through Back too.
const layers = [];
function layer(close) { layers.push(close); history.pushState({ layer: layers.length }, ""); }
function wentBack() {
  const open = history.state?.layer ?? 0;
  if (open > layers.length) return history.back(); // back from another page, to a window that isn't there any more
  if (open === layers.length) return back?.();
  while (layers.length > open) layers.pop()();
}
/** A small menu. On a phone Back closes it too, and the tap that closes it does nothing else. */
function popup(set) {
  let open = false, leaving = false;
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
  return (on, tapped) => {
    if (!small.matches) return set(on);
    if (on && !open) { open = true; set(true); layer(() => { open = leaving = false; set(false); }); }
    if (on || !open || leaving) return;
    leaving = true; history.back();
    if (tapped) { addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => removeEventListener("click", stop, true), 500); }
  };
}

/** What opens with a double click closes with one too. Then the second click may not land on what was under it. */
function restOfClick() {
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); }, kinds = ["click", "dblclick"];
  for (const k of kinds) addEventListener(k, stop, true);
  setTimeout(() => { for (const k of kinds) removeEventListener(k, stop, true); }, 450);
}
/** The way back from a page, always the same button, and always in view. */
const wayBack = (text, go) => el("button", { class: "back", type: "button", onclick: go }, ico("back"), el("span", {}, text));

/** One card as big as the screen, to read it. Swipe or the arrows show the next one, and a tap or Back closes it. */
function bigCard(cards, i, closed, small) {
  const from = document.activeElement, art = el("div", { class: "art" }), says = el("p"), shut = () => { restOfClick(); history.back(); }, since = performance.now(); let moved = false, start = null;
  const box = el("dialog", { class: "bigcard", "aria-label": "The card, big" }, art, says, el("button", { type: "button", class: "x", "aria-label": "Close" }, ico("close")));
  const draw = () => { const c = cards[i]; art.replaceChildren(picture(c.printing ?? c.id, c.name, c.picture, c.name)); says.textContent = [c.name, place(c), c.variant, c.released?.slice(0, 4)].filter(Boolean).join(" · "); };
  const step = (by) => { if (!cards[i + by]) return; i += by; draw(); };
  const end = () => { box.close(); box.remove(); closed?.(i); if (from?.isConnected) from.focus({ preventScroll: true }); };
  // the second click of a double click doesn't close what the first one opened
  box.addEventListener("click", (e) => { if (performance.now() - since < 450 && !e.target.closest(".x")) return; if (!moved) shut(); moved = false; });
  box.addEventListener("cancel", (e) => { e.preventDefault(); history.back(); });
  box.addEventListener("keydown", (e) => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); step(by); } });
  box.addEventListener("touchstart", (e) => { moved = false; start = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  box.addEventListener("touchend", (e) => { if (!start) return; const t = e.changedTouches[0], x = t.clientX - start[0], y = t.clientY - start[1]; start = null; if (Math.max(Math.abs(x), Math.abs(y)) > 20) { moved = true; setTimeout(() => { moved = false; }, 400); } if (Math.abs(x) > 50 && Math.abs(x) > 1.5 * Math.abs(y)) step(x < 0 ? 1 : -1); else if (y > 80) shut(); }, { passive: true });
  draw(); document.body.append(box); box.showModal(); layer(end); motion.big(small, art.firstChild);
}
/** A picture that you can press to see it big. */
function pressable(img, name, show) {
  if (img.tagName !== "IMG") return img;
  for (const [k, v] of Object.entries({ role: "button", tabindex: "0", alt: `Show ${name} big` })) img.setAttribute(k, v);
  img.classList.add("press"); img.addEventListener("click", show); img.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(); } }); return img;
}
/** A panel that came up from the bottom goes away when you swipe it down. */
function swipeDown(pan, away) {
  let from = null;
  pan.addEventListener("touchstart", (e) => { from = e.touches.length === 1 && !pan.scrollTop ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  pan.addEventListener("touchend", (e) => { if (!from) return; const t = e.changedTouches[0], down = t.clientY - from[1]; if (down > 60 && down > 2 * Math.abs(t.clientX - from[0])) away(); from = null; }, { passive: true });
}
/** On a phone: how many and the price on the picture itself, so the cards can use the whole width. Long prices lose their decimals. */
const short = (eur) => { const text = price(eur); return text.length > 9 && eur != null ? price(eur, true) : text; };
const onCard = (img, left, right) => el("div", { class: "on" }, img, left && el("span", { class: "l" }, left), right && el("span", { class: "r" }, right));
/** The button with the filters in the search line. */
function filterButton(label, box) {
  const show = popup((on) => { box().classList.toggle("tools", on); b.setAttribute("aria-expanded", String(on)); });
  const b = el("button", { class: "filters", type: "button", "aria-label": label, title: label, "aria-expanded": "false", onclick: () => show(b.getAttribute("aria-expanded") !== "true") }, ico("sliders"));
  return b;
}
/** Cards you can pick with the mouse, a finger or the arrow keys. Only one of them is in the Tab order. */
function pickable(box, { pick, open, count, closed, again, big }) {
  let at = -1;
  const one = (i) => box.querySelector(`[data-i="${i}"]`);
  /** Only moves to a card, without picking it. */
  const rest = (i, focus) => { const was = one(at), e = one(i); if (was) { was.setAttribute("aria-selected", "false"); was.tabIndex = -1; } at = i; if (e) { e.tabIndex = 0; if (focus) { e.focus({ preventScroll: true }); e.scrollIntoView({ block: "nearest" }); } } };
  const go = (i, focus = true) => {
    const e = one(i); if (!e) return;
    const was = one(at); if (was) { was.setAttribute("aria-selected", "false"); was.tabIndex = -1; }
    at = i; e.setAttribute("aria-selected", "true"); e.tabIndex = 0;
    if (focus) { e.focus({ preventScroll: true }); e.scrollIntoView({ block: "nearest" }); }
    pick(i, focus);
  };
  box.addEventListener("click", (e) => { const i = e.target.closest("[data-i]")?.dataset.i; if (i == null) return; const n = Number(i), on = n === at && e.target.closest("[data-i]").getAttribute("aria-selected") === "true";
    if (big && !closed?.()) tapped = { i: n, t: e.timeStamp, x: e.clientX, y: e.clientY };
    if (!(on && small.matches && again?.())) go(n); });
  // The second of two quick taps shows the card big. The panel may have come up under the finger by then, so that tap isn't for a button in it.
  let tapped = null;
  const second = (e) => {
    if (!box.isConnected) return removeEventListener("click", second, true);
    const t = tapped; tapped = null; if (!t || !e.isTrusted || !e.detail || e.timeStamp - t.t > 350 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 30) return;
    e.preventDefault(); e.stopImmediatePropagation(); big(t.i);
  };
  if (big) addEventListener("click", second, true);
  // A double click opens the card you clicked first, also when the page made room for it in between and something else is under the mouse now.
  let hit = null;
  const twice = (e) => {
    if (!box.isConnected) return removeEventListener("click", twice, true);
    const i = e.detail === 1 && !small.matches ? e.target.closest?.("[data-i]") : null, was = hit; hit = i && box.contains(i) ? Number(i.dataset.i) : null;
    if (e.detail !== 2 || was === null || small.matches) return;
    e.preventDefault(); e.stopImmediatePropagation(); open(was);
  };
  if (open && !big) addEventListener("click", twice, true);
  box.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || !e.target.closest("[data-i]")) return;
    const here = one(at)?.getBoundingClientRect(), by = { ArrowLeft: -1, ArrowRight: 1 }[e.key], row = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    let to = null;
    if (by) to = at + by;
    else if (row) { // the card straight above or below
      let best = Infinity, top = null;
      for (let i = at + row; i >= 0 && i < count(); i += row) { const r = one(i)?.getBoundingClientRect(); if (!r) break; if (Math.abs(r.top - here.top) < 4) continue; top ??= r.top; if (Math.abs(r.top - top) > 4) break; const far = Math.abs(r.left - here.left); if (far < best) { best = far; to = i; } }
    } else if (e.key === "Home") to = 0; else if (e.key === "End") to = count() - 1;
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return open?.(at, e.key); }
    else return;
    e.preventDefault(); if (to != null && to !== at && to >= 0 && to < count()) (closed?.() ? rest(to, true) : go(to));
  });
  return { go, rest, forget() { at = -1; }, get at() { return at; } };
}

/** Choose the color behind the big card. Everyone has their own, and it is saved at once. */
let choosers = 0;
function colorChoices(draw) {
  const name = `panel${++choosers}`;
  return Object.entries(PANELS).map(([id, text]) => draw(el("input", { type: "radio", name, value: id, "data-panel": true, checked: state.person.panel === id, onchange() {
    state.person.panel = id;
    for (const e of document.querySelectorAll(".pan")) { for (const p in PANELS) e.classList.remove(`t-${p}`); e.classList.add(`t-${id}`); }
    for (const r of document.querySelectorAll("[data-panel]")) r.checked = r.value === id;
    ask("panel", { panel: id }).then(() => flash("Saved"), (error) => flash(error.message, true));
  } }), id, `${text}${id === "card" ? " (standard)" : ""}`));
}
function panel(label, more = "") {
  const colors = el("fieldset", { class: "colors", hidden: true }, el("legend", { class: "hide" }, "Color behind the big card"), colorChoices((input, id, text) => el("label", {}, input, text, el("span", { class: `ch t-${id}` }))));
  const pal = el("button", { class: "pal", type: "button", "aria-label": "Change the color behind the big card", "aria-expanded": "false" }, ico("palette"));
  const show = popup((on) => { colors.hidden = !on; pal.setAttribute("aria-expanded", String(on)); if (on) { colors.querySelector(":checked")?.focus(); motion.menu(colors); } });
  pal.addEventListener("click", () => show(colors.hidden));
  const inside = el("div", { class: "hide" }), pan = el("aside", { class: `pan t-${state.person.panel} ${more}`, "aria-label": label }, pal, colors);
  pan.addEventListener("keydown", (e) => { if (e.key === "Escape" && !colors.hidden) { e.stopPropagation(); show(false); pal.focus(); } });
  pan.addEventListener("click", (e) => { if (colors.hidden || colors.contains(e.target) || pal.contains(e.target)) return; if (small.matches) { e.preventDefault(); e.stopPropagation(); } show(false); }, true);
  return { pan, tint(c) { pan.dataset.glow = c?.glow ?? ""; }, fill(...parts) { pan.replaceChildren(pal, colors, ...parts.flat(Infinity).filter(Boolean)); } };
}
/** The name and what's under it always get the same room, so nothing jumps when you click from card to card. */
const naming = (c, under) => el("div", { class: "naming" }, el("h2", { class: c.name.length + 1.6 * (c.cost?.split("{").length ?? 0) > 20 ? "long" : "" }, el("span", {}, c.name), costOf(c.cost)), under);
const line = (c) => el("p", { class: "ty set-line" }, c.setname && [setSign(c.setcode, c.rarity), c.setname, " · "], place(c), c.rarity && ` · ${RARITY[c.rarity] ?? c.rarity}`, c.called && el("span", { class: "called" }, `Printed as ${c.called}`));

/** Tokens and art cards have no versions people know, and there are many with the same name. So say what they look like. */
function looksOf(h) {
  if (!h.extra) return null;
  if (!/\bToken\b/.test(h.type ?? "")) return [/^Emblem/.test(h.type ?? "") ? "Emblem" : /^Card/.test(h.type ?? "") ? "Art card" : h.type?.replaceAll(" — ", ", ") || "Token or art card"];
  const rule = (h.rules ?? "").replace(/\([^)]*\)/g, "").split("\n")[0].trim();
  return [`${[h.stats, COLORS[h.color]?.toLowerCase()].filter(Boolean).join(" ").replace(/^./, (x) => x.toUpperCase())} token`, rule && [" · ", withSymbols(rule.length > 44 ? `${rule.slice(0, 42).replace(/\{[^}]*$/, "").trim()}…` : rule)]];
}
/** What's special about your copies. Near mint and English is what most cards are, so that isn't said. */
const special = (c) => [c.condition !== "NM" && CONDITION[c.condition], c.lang !== "en" && LANG[c.lang]].filter(Boolean).join(", ");
const WORN = ["EX", "GD", "LP", "PL", "PO"];
const trend = (c) => `Cardmarket price for one${WORN.includes(c.condition) ? ". For a card like new" : ""}`;
/** "Did you mean ...?" as buttons. */
const meant = (names, use) => el("div", { class: "meant" }, el("p", {}, "Did you mean"), names.map((n) => el("button", { class: "btn", type: "button", onclick: () => use(n) }, `${n}?`)));

/** Some cards have hundreds of versions. This puts the old ones first, or only shows one year or one look. */
function sifter(changed) {
  const box = el("div", { class: "sift", hidden: true }); let order = "", year = "", look = "", all = [];
  const sift = (list) => { const some = list.filter((v) => (!year || v.released.startsWith(year)) && (!look || v.variant.split(", ").includes(look))); return order ? some.reverse() : some; };
  const draw = () => {
    const years = [...new Set(all.map((v) => v.released.slice(0, 4)))].sort().reverse(), looks = [...new Set(all.flatMap((v) => v.variant.split(", ")).filter(Boolean))].sort();
    const one = (label, options, value, use) => { const s = choose(options, value, () => { use(s.value); changed(); }); s.setAttribute("aria-label", label); return s; };
    box.replaceChildren(one("Order", { "": "Newest first", old: "Oldest first" }, order, (v) => { order = v; }), one("Year", Object.fromEntries([["", "All years"], ...years.map((y) => [`${y} `, y])]), year && `${year} `, (v) => { year = v.trim(); }), looks.length > 0 && one("Look", { "": "All looks", ...Object.fromEntries(looks.map((l) => [l, l])) }, look, (v) => { look = v; }));
  };
  return { box, sift, set(versions) { if (versions === all) return; all = versions; order = year = look = ""; box.hidden = all.length < 12; draw(); }, reset() { year = look = ""; draw(); }, hide() { box.hidden = true; }, get some() { return !!(year || look); }, get old() { return !!order; } };
}
/** For a card that was added as the wrong version. What you paid and where it's from stays with it. */
const wrongVersion = (x, name) => ontop("Which version do you have?", (done) => {
  const wrong = el("p", { class: "wrong", role: "alert" }), list = el("ul", { class: "pickver" }), count = el("input", { type: "number", min: 1, max: x.quantity, value: x.quantity, required: true, title: "", inputMode: "numeric" }), find = el("input", { placeholder: "Such as CMM or 410", maxLength: 40, autocomplete: "off", spellcheck: false });
  let all = []; const sifted = sifter(() => draw());
  const draw = () => {
    const words = find.value.toLowerCase().trim().split(/\s+/).filter(Boolean), some = sifted.sift(all.filter((v) => words.every((w) => v.setcode.startsWith(w) || v.number.toLowerCase() === w.replace(/^0+(?=\d)/, "") || v.setname.toLowerCase().includes(w))));
    list.replaceChildren(...some.map((v) => el("li", {}, el("button", { type: "button", disabled: v.id === x.printing, "aria-label": `${v.setname}, ${place(v)}, ${v.variant || "Normal"}, ${v.released.slice(0, 4)}`, async onclick() {
      wrong.textContent = ""; if (x.quantity > 1 && !allRight([count])) return;
      try { const got = await ask("change", { id: x.id, quantity: Number(count.value), printing: v.id }); flash(`Changed to ${place(v)}`); done({ ...got, printing: v.id }); } catch (error) { wrong.textContent = error.message; }
    } }, picture(v.id, v.name, v.picture), el("span", { class: "a" }, setOf(v), el("span", {}, v.released.slice(0, 4))), el("span", { class: "b" }, v.id === x.printing ? "What it is now" : `${v.number} · ${v.variant || "Normal"}`)))));
    if (!some.length && all.length) list.replaceChildren(el("li", { class: "quiet" }, "No version fits that."));
  };
  find.addEventListener("input", draw);
  ask(`card?${new URLSearchParams({ id: x.printing })}`).then(({ card }) => ask(`versions?${new URLSearchParams({ card: card.card ?? "" })}`)).then((got) => { all = got; sifted.set(all); draw(); if (all.length < 2) { pair.hidden = true; wrong.textContent = "There is only one version of this card."; } }, (error) => { wrong.textContent = error.message; });
  const pair = el("div", { class: "pair" }, field("Set or number", find), x.quantity > 1 && field(`How many of the ${round.format(x.quantity)}`, count));
  return el("div", { class: "swap" }, el("p", { class: "hint" }, `Choose the version of ${name} you really have. What you paid and where it's from stays the same.${x.beganfor > 0 || x.bought?.some((b) => b.paid == null && b.worth != null) ? " If you added it before today, its price back then goes away, because we don't know what the other version cost that day." : ""}`), pair, sifted.box, wrong, list);
});

/** The minus and plus button of cards you have, and you can type the number. The last one can be put back with plus. */
let saving = Promise.resolve();
function stepper(c, changed) {
  const less = el("button", { type: "button", "aria-label": `One ${c.name} less`, onclick: () => step(-1) }, ico("minus")), more = el("button", { type: "button", "aria-label": `One ${c.name} more`, onclick: () => step(1) }, ico("plus")), count = el("input", { inputMode: "numeric", maxLength: 4, autocomplete: "off", "aria-label": `How many ${c.name} you have`, onfocus() { this.select(); }, onchange: () => typed(), onkeydown(e) { if (e.key === "Enter") { e.preventDefault(); this.blur(); } else if (e.key === "Escape") { e.stopPropagation(); draw(); this.select(); } } });
  const draw = () => { count.value = c.quantity; count.style.width = `${Math.max(38, 18 + 11 * String(c.quantity).length)}px`; count.disabled = less.disabled = c.quantity < 1; };
  const typed = () => { const text = count.value.trim(); saving = saving.then(async () => {
    const want = /^\d+$/.test(text) ? Number(text) : 0, was = c.quantity; if (want === was) return draw();
    try {
      if (!want) throw new Error("Type a number from 1 to 9999. To take out the last one, press minus.");
      if (want < was) { const { back, ...now } = await ask("take", { id: c.id, quantity: was - want }); Object.assign(c, now); }
      else for (let n = want - was; n > 0; n -= 999) Object.assign(c, await ask("more", { id: c.id, quantity: Math.min(999, n) }));
      c.backs = []; tell(`You have ${c.quantity} ${c.name}`); draw(); changed(c.quantity - was);
    } catch (error) { draw(); tell(error.message); changed(c.quantity - was, error.message); }
  }); };
  const step = (by) => { saving = saving.then(async () => {
    if (by < 0 && c.quantity < 1) return;
    try {
      c.backs ??= []; // what minus took out. Plus puts it back with its own date and price
      if (by < 0) { const { back, ...now } = await ask("take", { id: c.id, quantity: 1 }); c.backs.push(back); Object.assign(c, now); }
      else if (c.quantity) Object.assign(c, await ask("more", { id: c.id, quantity: 1, back: c.backs.pop() }));
      else { const got = await ask("cards", { printing: c.printing, finish: c.finish, condition: c.condition, lang: c.lang, quantity: 1, back: c.backs.pop() }); delete got.name; Object.assign(c, got); }
      draw(); motion.count(count, by); if (!c.quantity && document.activeElement === document.body) more.focus();
      tell(c.quantity ? `You have ${c.quantity} ${c.name}` : `${c.name} is out of your cards`); changed(by);
    } catch (error) { tell(error.message); changed(0, error.message); }
  }); };
  draw();
  return el("div", { class: "step" }, less, count, more);
}

// My cards
/** The cards you added since you last looked at My cards. They get a small sign there. */
const fresh = new Set(); let looked = false;
const look = { q: "", part: null, card: null, open: false, count: 0, top: 0 };
async function cardsPage(mine) {
  looked = true;
  const me = state.person, sum = el("p"), strip = me.show === "row" && !small.matches, { pan, fill, tint } = panel("The card you picked", strip ? "shelf" : ""), box = el("div", { class: `scrolls${strip ? " wide" : ""}` }), bar = el("nav", { class: "az", "aria-label": "Go to a letter" });
  const search = el("input", { type: "search", value: look.q, maxLength: 100, placeholder: "Search", "aria-label": "Search my cards", enterKeyHint: "search", onkeydown(e) { if (e.key === "Enter" && small.matches) this.blur(); } });
  const [toggle, view] = viewSwitch("view", () => { look.top = 0; draw(); });
  const [zoom, fit] = zoomer(box, { least: 150, across: 3 });
  const chips = el("div", { class: "jump", "data-jump": true }), rail = document.querySelector(".rail [data-jump]");
  const called = el("b"), opener = el("button", { class: "fld", type: "button", "aria-expanded": "false", onclick: () => showOrders(menu.hidden) }, small.matches && ico("order"), el("small", {}, "Order"), called, ico("down")), menu = el("div", { class: "ord", role: "dialog", "aria-label": "Order", hidden: true });
  const top = topOf("My cards", sum, el("label", { class: "fld find" }, ico("search"), search, small.matches && filterButton("Size of the cards, and the list", () => top)), chips, el("div", { class: "orders" }, opener, menu), zoom, toggle);
  const views = el("div", { class: "view" }, box, bar), left = el("div", { class: "left" }, top, views);
  main.className = strip ? "" : "haspan"; main.replaceChildren(left, ...(strip ? [] : [pan]));
  let call = 0, rows = [], last = {}, watch = null;
  let wait; search.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(() => { look.q = search.value.trim(); load(); }, 250); });

  // The order
  let own = null;
  const use = (text) => {
    if (keyOf(text.split(",")[0]) !== keyOf(me.order.split(",")[0])) look.part = null;
    me.order = text; look.top = 0; showOrders(false); opener.focus();
    ask("order", { order: text }).catch((error) => flash(error.message, true)); // remembered for this person, on every device
    return load();
  };
  const showOrders = popup((on) => {
    menu.hidden = !on; opener.setAttribute("aria-expanded", String(on));
    if (!on) return;
    own = me.order in ORDERS ? null : me.order; drawOrders(); menu.querySelector("[aria-pressed=true]").focus(); motion.menu(menu);
  });
  function drawOrders(focus) {
    const choice = (text, name, more) => el("button", { type: "button", "aria-pressed": String(own ? text === null : text === me.order), ...more }, el("i", { class: "rd" }), name);
    menu.replaceChildren(el("h2", {}, "Order"), ...Object.entries(ORDERS).map(([text, name]) => choice(text, name, { onclick: () => use(text) })), choice(null, "Make your own", { class: "own", onclick() { own ??= me.order; drawOrders("own0"); } }), ...(own ? ownOrder() : []));
    if (focus) document.getElementById(focus)?.focus();
  }
  function ownOrder() {
    const steps = own.split(","), change = (i, step, id) => { own = [...steps.slice(0, i), ...(step ? [step] : []), ...steps.slice(i + 1)].join(); drawOrders(id); };
    return [el("div", { class: "pairs" }, ["First by", "Then by", "Then by"].slice(0, steps.length + 1).map((label, i) => {
      const step = steps[i] ?? "", key = keyOf(step), names = Object.entries(STEPS).filter(([k]) => k === key || !steps.some((s) => keyOf(s) === k)).map(([k, [name]]) => [k, name]);
      const what = choose(Object.fromEntries([...(i ? [["", "Nothing more"]] : []), ...names]), key, () => change(i, what.value, what.id)); what.id = `own${i}`;
      const way = key && choose({ "": STEPS[key][1], "-": STEPS[key][2] }, step.startsWith("-") ? "-" : "", () => change(i, way.value + key, way.id)); if (way) { way.id = `way${i}`; way.setAttribute("aria-label", `${STEPS[key][0]}, which way`); }
      return el("div", {}, el("label", { htmlFor: what.id }, label), what, way);
    })), el("button", { class: "btn p", type: "button", onclick: () => use(own) }, "Use this order")];
  }
  menu.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.stopPropagation(); showOrders(false); return opener.focus(); }
    const all = [...menu.querySelectorAll("[aria-pressed]")], at = all.indexOf(document.activeElement);
    if (at >= 0 && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); all[(at + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length].focus(); }
  });
  outside = (e) => { if (!menu.hidden && e.target.isConnected && !menu.contains(e.target) && !opener.contains(e.target)) showOrders(false, true); };

  // The cards
  async function load(more) {
    const now = more ? call : ++call, key = keyOf(me.order.split(",")[0]);
    try {
      const got = await ask(`cards?${new URLSearchParams({ q: look.q, order: me.order, from: more ? rows.length : 0, ...(look.part != null && { group: look.part }) })}`);
      if (now !== call || mine !== page) return;
      // All your cards are one long list. You can choose one part of it, such as a color, and then it says so.
      const there = got.parts.some((p) => p.part === look.part);
      if (got.parts.length && look.part != null && !there) { look.part = null; return load(); }
      const from = more ? rows.length : 0;
      last = { ...got, key }; rows = more ? [...rows, ...got.rows] : got.rows;
      if (more) add(from); else { draw(); if (look.q) tell(many(got.all.cards, "card found", "cards found")); }
      return true;
    } catch (error) { if (now === call && mine === page) box.prepend(el("p", { class: "wrong", role: "alert" }, error.message)); }
  }
  const heads = () => last.parts, multi = () => last.parts.length > 0 && last.key !== "name" && look.part == null;
  function heading(part) {
    const h = heads().find((x) => x.part === part); if (!h) return null;
    return [last.key === "set" && h.part && setSign(h.part), titleOf(last.key, h), " ", el("small", {}, `${last.key === "set" && h.title ? `${part.toUpperCase()} · ` : ""}${many(h.cards, "card", "cards")}`)];
  }
  let moneyCall = 0;
  const ring = el("div", { class: "ring-home", hidden: true });
  /** From the ring to the cards of that color. */
  const jumpTo = async (part) => { if (keyOf(me.order.split(",")[0]) !== "color") { me.order = "color,name"; ask("order", { order: me.order }).catch(() => {}); } look.part = part; look.top = 0; await load(); };
  const result = el("a", { class: "result", href: "#money", hidden: true });
  /** Won or lost, next to what it's all worth. The page behind it says how that is counted. */
  async function wonLine() {
    const now = ++moneyCall; let m; try { m = counted(await ask("money")); } catch { return; }
    if (now !== moneyCall || mine !== page) return;
    const one = m.paid.any ? m.paid : m.began; ring.hidden = result.hidden = !!look.q || !last.all?.cards; if (result.hidden) return;
    if (!one.any && !small.matches) { result.hidden = true; return; }
    if (small.matches) { ring.replaceChildren(overview(m, jumpTo)); ring.hidden = false; result.hidden = true; return; }
    result.replaceChildren(change(one.now - one.was, one.was, true), one === m.began ? " since you added them" : "", ico("next"));
  }
  const only = el("div", { class: "only", role: "status", hidden: true });
  /** Says it when you don't see all your cards, so nobody thinks that some are gone. */
  function showOnly() {
    const part = look.part != null && heads().find((h) => h.part === look.part), name = part && titleOf(last.key, part), q = look.q && `“${look.q}” in the name`;
    only.hidden = !part && !q || !last.total; if (only.hidden) return;
    const what = part && (last.key === "color" && look.part !== "" ? name.toLowerCase() : name);
    only.replaceChildren(el("span", {}, "Showing only ", el("b", {}, [what, q && (part ? `with ${q}` : `cards with ${q}`)].filter(Boolean).join(" ")), `: ${round.format(part ? part.cards : last.all.cards)} of ${many(last.total, "card", "cards")}`),
      el("button", { class: "btn p", type: "button", onclick() { look.part = null; look.q = search.value = ""; look.top = 0; load().then(() => box.querySelector("[tabindex='0']")?.focus({ preventScroll: true })); } }, "Show all"));
  }
  function totals() {
    showOnly();
    const { cards: count, worth, noprice: none, worn: old } = last.all; for (const b of pan.querySelectorAll(".swapper")) b.hidden = !look.card?.quantity;
    sum.replaceChildren(count ? `${many(count, "card", "cards")}${look.q ? " found" : ""}, worth about ${total(worth, true)}` : look.q ? "No cards found" : "No cards yet", " ", result, el("span", { class: "worn", hidden: !old || !count }, `${many(old, "worn card is", "worn cards are")} counted as like new`)); if (small.matches && !ring.isConnected) top.after(ring); if (!only.isConnected) views.before(only); result.hidden ||= !!look.q || !count; wonLine();
    sum.title = none ? `${many(none, "card has", "cards have")} no price` : "";
    for (const jump of [rail, chips]) drawJump(jump);
  }
  function drawJump(jump) {
    const { key } = last, parts = heads(), count = (id) => parts.find((h) => h.part === id)?.cards ?? 0;
    jump.hidden = !parts.length || key === "name"; if (jump.hidden) return jump.replaceChildren();
    let all;
    if (key === "color") { all = [...Object.entries(COLORS).map(([part]) => ({ part })), ...(count("") ? [{ part: "" }] : [])]; if (me.order.startsWith("-")) all.reverse(); all.unshift({ part: null, cards: last.all.cards }); }
    else all = [{ part: null, cards: last.all.cards }, ...parts];
    const old = jump.querySelector("ul")?.scrollTop ?? 0, list = el("ul", { class: "scrolls", "aria-label": `Show one ${STEPS[key][3]}` }, all.map((h) => el("li", {}, el("button", { type: "button", title: h.title ?? "", "aria-pressed": String(h.part === look.part), disabled: h.part !== null && !count(h.part), onclick() { look.part = h.part; look.top = 0; load().then(() => jump.querySelector("[aria-pressed=true]")?.focus()); } },
      key === "color" ? colorSign(h.part) : key === "set" && h.part && setSign(h.part), el("span", {}, h.part === null ? "All" : titleOf(key, h)), " ", el("span", { class: "q" }, round.format(h.part === null ? h.cards : count(h.part)))))));
    const first = !old && !jump.querySelector("ul"); if (jump === rail && first) motion.mark("color", null);
    jump.replaceChildren(el("div", { class: "lab", "aria-hidden": "true" }, `Jump to ${STEPS[key][3]}`), list); list.scrollTop = old;
    const on = jump.querySelector("[aria-pressed=true]"); if (on && small.matches) list.scrollLeft = on.offsetLeft - 60;
    if (jump === rail) motion.mark("color", on);
  }
  const copies = (c) => [many(c.quantity, "copy", "copies"), c.finish !== "nonfoil" && el("span", { class: "f" }, ", foil")];
  function item(c, i) {
    const own = { "data-i": i, tabIndex: -1, "aria-selected": "false", class: c.quantity ? "" : "none" }, isNew = fresh.has(c.id) && el("span", { class: "new" }, "New");
    if (small.matches && view() !== "list") {
      const known = c.price != null && (c.spentfor > 0 ? [c.price - c.spent / c.spentfor, c.spent / c.spentfor] : c.beganfor > 0 ? [c.price - c.began / c.beganfor, c.began / c.beganfor] : null);
      return el("li", { ...own, class: `cd tile ${own.class}`, role: "option", "aria-label": `${c.name}, ${place(c)}, ${kind(c)}, ${many(c.quantity, "copy", "copies")}, ${price(c.price)}${isNew ? ", new" : ""}` }, onCard(picture(c.printing, c.name, c.picture), [round.format(c.quantity), c.finish !== "nonfoil" && el("i", {}, "Foil")], short(c.price)), isNew,
        el("p", { class: "st" }, setSign(c.setcode, c.rarity), el("span", {}, c.setcode.toUpperCase()), el("small", {}, c.number)), el("p", { class: "gain" }, known ? Math.abs(known[0]) >= .005 ? gainOf(...known) : el("span", {}, "No change") : c.packed > 0 && c.price != null ? el("span", {}, "From a purchase") : "\u00a0"), special(c) && el("p", { class: "sp" }, special(c)));
    }
    if (view() !== "list") return el("li", { ...own, class: `cd ${c.finish === "nonfoil" ? "" : "foil"} ${own.class}`, role: "option", "aria-label": `${c.name}, ${place(c)}, ${kind(c)}, ${many(c.quantity, "copy", "copies")}, ${price(c.price)}${isNew ? ", new" : ""}`, title: c.name }, picture(c.printing, c.name, c.picture), isNew, el("p", {}, el("span", {}, copies(c)), el("b", {}, price(c.price))), special(c) && el("p", { class: "sp" }, special(c)));
    const full = me.sets === "name";
    return el("tr", own, el("td", {}, el("div", { class: "who" }, picture(c.printing, c.name, c.picture), el("span", {}, el("span", { class: "nm", title: c.name }, c.name), isNew, el("span", { class: "under" }, setOf(c))))), el("td", { class: "h" }, costOf(c.cost)), el("td", { class: "h t" }, (c.type ?? "").split(" // ")[0].split("—")[0].trim()),
      el("td", { class: full ? "h s" : "h" }, setOf(c)), el("td", { class: "h k", title: kind(c) }, kind(c)), el("td", { class: "r" }, round.format(c.quantity)), el("td", { class: "r" }, price(c.price)));
  }
  const picks = pickable(box, { ...(small.matches && { big: (i) => bigCard(rows, i, null, tileOf(i)), again() { if (pan.hidden || !main.classList.contains("picking")) return false; close(); return true; } }), count: () => rows.length, closed: () => strip && !look.open,
    open(i, key) { if (strip && key && (!look.open || key === " ")) return picks.go(i); look.card = rows[i]; look.open = strip; location.hash = `#card/${rows[i].printing}`; },
    pick(i, byHand) { if (strip) return openStrip(i, byHand); look.card = rows[i]; if (byHand || !small.matches) showCard(byHand && tileOf(i)); } });
  const tileOf = (i) => box.querySelector(`[data-i="${i}"] .card`);
  /** Puts the cards from this number on the page. The ones before are already there. */
  function add(from) {
    const list = view() === "list";
    const into = () => box.querySelector(list ? "tbody:last-of-type" : ".grid:last-of-type");
    for (let i = from; i < rows.length;) {
      const part = rows[i].part; let to = i + 1; while (to < rows.length && (!multi() || rows[to].part === part)) to++;
      let home = i && (!multi() || rows[i - 1].part === part) ? into() : null;
      if (!home) {
        const title = multi() && heading(part), id = `part${i}`;
        if (list) { home = el("tbody", {}, title && el("tr", {}, el("th", { class: "part", colSpan: 7, scope: "rowgroup" }, title))); box.querySelector("table").append(home); }
        else { home = el("ul", { class: "grid", role: "listbox", ...(title ? { "aria-labelledby": id } : { "aria-label": look.part != null ? titleOf(last.key, heads().find((h) => h.part === look.part)) : "My cards" }) }); more.before(...(title ? [el("h2", { class: "part", id }, title)] : []), home); }
      }
      home.append(...rows.slice(i, to).map((c, n) => item(c, i + n))); i = to;
    }
    more.hidden = !last.more; fit(); scrolled(); putStrip();
  }
  const more = el("button", { class: "btn more", type: "button", async onclick() { if (this.disabled) return; this.disabled = true; await load(true); this.disabled = false; } }, "Show more");
  function draw() {
    if (!last.all) return;
    const empty = !last.all.cards && !look.q;
    top.classList.toggle("aslist", view() === "list"); totals(); called.textContent = ORDERS[me.order] ?? "Your own order";
    main.classList.toggle("haspan", !empty && !strip); document.body.classList.toggle("bare", empty); pan.hidden = empty;
    for (const e of top.querySelectorAll(".find, .orders, .tog, .jump")) e.hidden = empty || (e.matches(".jump") && e.hidden);
    if (empty) { rail.hidden = bar.hidden = only.hidden = true;
      return views.replaceChildren(el("section", { class: "empty" }, el("img", { src: "wizard.webp", alt: "", width: 1000, height: 1223 }), el("h2", {}, "Your box is empty"), el("p", {}, "Type the name of a card you own, pick your version, and it goes in here."), el("a", { class: "btn p tall", href: "#add" }, ico("plus"), "Add your first card"))); }
    if (!views.contains(box)) views.replaceChildren(box, bar);
    picks.forget(); pan.hidden = small.matches; if (up) { up = false; main.classList.remove("picking"); full(false); history.back(); }
    if (!rows.length) { bar.hidden = true; tint(); fill(el("div", { class: "nothing" }, "The card you pick shows up here.")); return box.replaceChildren(el("p", { class: "quiet" }, `None of your cards have “${look.q}” in the name.`), last.guess?.length ? meant(last.guess, (n) => { search.value = look.q = n; load(); }) : ""); }
    const set = el("th", { class: "h", scope: "col" }, "Set");
    box.replaceChildren(...(view() === "list" ? [el("table", { role: "grid", "aria-label": "My cards" }, el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Card"), el("th", { class: "h", scope: "col" }, "Cost"), el("th", { class: "h t", scope: "col" }, "Card type"), set, el("th", { class: "h k", scope: "col" }, "Condition"), el("th", { class: "r", scope: "col" }, "Copies"), el("th", { class: "r", scope: "col" }, "Price each"))))] : []), more);
    letters(); add(0); box.scrollTop = 0;
    const at = rows.findIndex((c) => c.id === look.card?.id); strip && !(look.open && at >= 0) ? (shutStrip(), picks.rest(Math.max(0, at))) : picks.go(Math.max(0, at), false);
    watch?.disconnect(); watch = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting) && !more.hidden) more.click(); }, { root: small.matches ? null : box, rootMargin: "1500px" }); watch.observe(more);
  }

  // The other way to show the picked card: a wide strip under its row.
  const shelf = el("li", { class: "under-row", role: "group" }), shelfRow = el("tr", { class: "under-row" }, el("td", { colSpan: 7 }));
  function shutStrip() { look.open = false; shelf.remove(); shelfRow.remove(); picks.rest(picks.at); }
  function openStrip(i, byHand) {
    if (byHand && look.open && look.card === rows[i]) return shutStrip();
    const e = box.querySelector(`[data-i="${i}"]`), before = e.getBoundingClientRect().top;
    look.card = rows[i]; look.open = true; showCard(); putStrip();
    if (!byHand) return;
    box.scrollTop += e.getBoundingClientRect().top - before; // the card you click stays where it is
    pan.scrollIntoView({ block: "nearest" }); e.scrollIntoView({ block: "nearest" }); motion.strip(pan, tileOf(i));
  }
  /** Puts the strip after the last card of the row, also when the window gets another size. */
  function putStrip() {
    if (!strip || !look.open) return;
    const e = box.querySelector("[aria-selected=true]"); if (!e) return;
    if (e.tagName === "TR") { shelf.remove(); shelfRow.firstChild.replaceChildren(pan); return e.after(shelfRow); }
    shelf.remove(); shelf.replaceChildren(pan);
    let end = e; while (end.nextElementSibling && Math.abs(end.nextElementSibling.offsetTop - e.offsetTop) < 4) end = end.nextElementSibling;
    end.after(shelf); shelf.style.setProperty("--x", `${e.offsetLeft + e.offsetWidth / 2 - shelf.offsetLeft}px`);
  }
  if (strip) { let had = 0, cols = ""; const sized = new ResizeObserver(() => { if (!box.isConnected && mine !== page) return sized.disconnect(); if (box.clientWidth !== had || box.style.getPropertyValue("--cols") !== cols) { cols = box.style.getPropertyValue("--cols"); had = box.clientWidth; putStrip(); } }); sized.observe(box); }

  // The letters next to the cards. The ones you see now are marked.
  const letterOf = (c) => last.key === "name" ? c.part : c.letter;
  function letters() {
    const have = last.key === "name" ? heads().map((h) => h.part) : last.letters; bar.hidden = !have.length;
    const all = [...(have.includes("#") ? "#" : ""), ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"], step = me.order.split(",").find((s) => keyOf(s) === "name"); if (step?.startsWith("-")) all.reverse();
    bar.replaceChildren(...all.map((l) => el("button", { type: "button", disabled: !have.includes(l), "aria-label": l === "#" ? "Numbers and signs" : l, async onclick() {
      let at; while ((at = rows.findIndex((c) => letterOf(c) === l)) < 0 && last.more) if (!(await load(true))) return;
      if (at < 0) return; picks.go(at, false); const e = box.querySelector(`[data-i="${at}"]`); e.scrollIntoView({ block: "start" }); e.focus({ preventScroll: true });
    } }, l)));
  }
  let soon = 0;
  function scrolled() { soon ||= requestAnimationFrame(() => {
    soon = 0; if (mine !== page) return;
    look.top = small.matches ? scrollY : box.scrollTop; look.count = rows.length;
    if (bar.hidden || small.matches) return;
    const { top: a, bottom: b } = box.getBoundingClientRect(), seen = new Set();
    for (const e of box.querySelectorAll("[data-i]")) { const r = e.getBoundingClientRect(); if (r.top > b - 30) break; if (r.bottom > a + 60) seen.add(letterOf(rows[e.dataset.i])); }
    const all = [...bar.children], on = all.map((x) => seen.has(x.textContent)), from = on.indexOf(true), to = on.lastIndexOf(true);
    all.forEach((x, i) => x.classList.toggle("in", i >= from && i <= to && from >= 0));
  }); }
  box.addEventListener("scroll", scrolled, { passive: true }); if (small.matches) addEventListener("scroll", scrolled, { passive: true });

  // The big card. On a phone it comes up from the bottom, and can fill the screen.
  const full = (on) => { pan.classList.toggle("full", on); left.inert = on; document.querySelector(".foot").inert = on; if (on) pan.querySelector(".hd .back").focus(); };
  let up = false; const away = () => { if (!up) return; up = false; full(false); pan.hidden = true; main.classList.remove("picking"); box.querySelector("[aria-selected=true]")?.focus({ preventScroll: true }); };
  const close = () => history.back(); // the top one first: the big card, and then the menu
  swipeDown(pan, () => up && close());
  function showCard(from) {
    const old = pan.querySelector(":scope>.card"), oldRect = motion.rectOf(old), first = small.matches && !up;
    const c = look.card, i = rows.indexOf(c), gone = el("p", { class: "hint gone", role: "status" }); pan.hidden = false; main.classList.add("picking"); tint(c); if (small.matches && !up) { up = true; layer(away); }
    let paid = paidRows(c);
    const swap = el("button", { class: "link swapper", type: "button", "aria-haspopup": "dialog", async onclick() { const got = await wrongVersion(c, c.name); if (!got || mine !== page) return; look.card = { id: got.id }; look.top = box.scrollTop; const was = look.top; if (pan.classList.contains("full")) history.back(); await load(); if (!small.matches) box.scrollTop = was; } }, "Wrong version?");
    const now = (by, wrong) => {
      gone.textContent = wrong ?? (c.quantity ? "" : "This card is out of your collection. Press plus to put it back."); gone.hidden = !gone.textContent; if (!by) return;
      last.total += by; last.all.cards += by; if (WORN.includes(c.condition) && c.price != null) last.all.worn += by; last.all.worth += by * (c.price ?? 0); const h = heads().find((p) => p.part === c.part); if (h) h.cards += by;
      paid.replaceWith(paid = paidRows(c)); totals(); const e = box.querySelector(`[data-i="${i}"]`), fresh = item(c, i), on = e?.getAttribute("aria-selected"); if (e) { fresh.setAttribute("aria-selected", on); fresh.tabIndex = e.tabIndex; e.replaceWith(fresh); }
    };
    if (strip) {
      const text = el("div", { class: "say" }), draw = (x) => text.replaceChildren(el("h2", {}, el("span", {}, c.name), costOf(c.cost) ?? ""), el("p", { class: "ty" }, [(c.type ?? "").replaceAll(" — ", ", "), x?.stats].filter(Boolean).join(" · ")),
        ...(x?.rules ? [el("div", { class: "ru" }, x.rules.split("\n").filter(Boolean).map((t) => el("p", {}, withSymbols(t))))] : []), ...(x?.flavor ? [el("p", { class: "fl" }, x.flavor.replaceAll("*", ""))] : []), line(c));
      draw(); ask(`card?${new URLSearchParams({ id: c.printing })}`).then(({ card }) => { if (look.card === c) draw(card); }, () => {});
      fill(el("div", { class: "art" }, picture(c.printing, c.name, c.picture)), text,
        el("div", { class: "own" }, el("div", { class: "row have" }, el("span", {}, "You have"), stepper(c, now)), el("div", { class: "row kind" }, el("span", {}, "Condition"), el("b", {}, kind(c))), swap, paid, gone),
        el("div", { class: "cost-box" }, el("div", { class: "lab" }, "Price"), bigPrice(c.price), el("p", { class: "ty" }, trend(c)), el("a", { class: "btn p", href: `#card/${c.printing}` }, "Open card"), shop(c.market, c.name)));
      now(0); return motion.foil(pan, c.finish !== "nonfoil");
    }
    fill(el("div", { class: "hd" }, wayBack("My cards", () => history.back())), el("button", { class: "grab", type: "button", "aria-label": "Close", onclick: close }),
      pressable(picture(c.printing, c.name, c.picture), c.name, () => bigCard(rows, i, null, pan.querySelector(":scope>.card"))), naming(c, line(c)), el("div", { class: "prc" }, bigPrice(c.price), el("span", {}, trend(c))),
      el("div", { class: "row have" }, el("span", {}, "You have"), stepper(c, now)), el("div", { class: "row kind" }, el("span", {}, "Condition"), el("b", {}, kind(c))), swap, paid, gone,
      el("div", { class: "bt" }, el("a", { class: "btn p open", href: `#card/${c.printing}` }, "Open card"), el("button", { class: "btn p show", type: "button", onclick() { layer(() => full(false)); full(true); } }, ico("bigger"), "Show big card"), shop(c.market, c.name)));
    now(0); motion.foil(pan, c.finish !== "nonfoil"); if (first) motion.rise(pan); else if (from) motion.pick({ from, to: pan.querySelector(":scope>.card"), old, oldRect });
  }
  if (strip) main.firstChild.addEventListener("keydown", (e) => { if (e.key === "Escape" && look.open && !e.defaultPrevented && views.contains(e.target)) { shutStrip(); box.querySelector("[data-i][tabindex='0']")?.focus({ preventScroll: true }); } });
  pan.addEventListener("keydown", (e) => { if (e.key === "Escape" && up && !e.defaultPrevented) close(); });

  const { count, top: was } = look; // coming back from one card: to the same place
  await load();
  while (was && rows.length < count && last.more && mine === page) if (!(await load(true))) break;
  if (was && mine === page) { if (small.matches) scrollTo(0, was); else box.scrollTop = was; }
}

// One card
async function cardPage(mine, id) {
  // Back to where you were: the same place in the list, with the same card picked.
  const from = ["#cards", "#money"].find((h) => cameFrom.startsWith(h)), go = () => { if (from) history.back(); else location.hash = "#cards"; };
  const inside = el("div", { class: "left scrolls" }, el("div", { class: "backs" }, wayBack(from === "#money" ? "Won or lost" : "My cards", go)));
  addEventListener("keydown", function esc(e) { if (mine !== page) return removeEventListener("keydown", esc); if (e.key === "Escape" && !e.defaultPrevented && !layers.length && !e.target.closest?.("dialog")) { e.preventDefault(); go(); } });
  main.className = ""; main.replaceChildren(inside);
  const wrong = el("p", { class: "wrong", role: "alert" }); inside.append(wrong);
  let got, buys = []; const names = (c) => ({ ...c, printing: id, name: got.card.name });
  const draw = async () => {
    try { got = await ask(`card?${new URLSearchParams({ id })}`); } catch (error) { wrong.textContent = error.message; return; }
    if (mine !== page) return;
    try { buys = await ask("purchases"); } catch {}
    if (mine !== page) return;
    const c = got.card, mineToo = got.copies.map(names);
    document.title = `${c.name}, Deckbeard`;
    const copies = el("section", { class: "box" }), sumLine = el("p", { class: "hint" }), worth = () => { const all = mineToo.reduce((n, x) => n + x.quantity * (x.price ?? 0), 0); sumLine.textContent = `${mineToo.some((x) => WORN.includes(x.condition)) ? "The Cardmarket price for one, when it's like new. Yours can be worth less." : "The Cardmarket price for one."}${all ? ` All your copies: ${total(all)}.` : ""}`; };
    worth();
    copies.append(el("h2", {}, "Your copies"), ...(mineToo.length ? mineToo.map((x) => copyRow(x, c, worth, draw, buys)) : [el("p", { class: "hint" }, "You don't have this version.")]));
    const foil = c.eur != null && c.eur_foil != null;
    inside.querySelector(".one")?.remove();
    const art = picture(id, c.name, c.picture); art.addEventListener("dblclick", () => { restOfClick(); go(); }); // a double click brought you here
    inside.append(el("div", { class: "one" }, art, el("div", {}, el("h1", {}, c.name, costOf(c.cost)),
      el("p", { class: "ty" }, [c.type?.replaceAll(" — ", ", "), c.stats].filter(Boolean).join(" · ")), line(c),
      c.variant && el("p", { class: "ty" }, c.variant),
      c.rules && el("div", { class: "ru" }, c.rules.split("\n").filter(Boolean).map((t) => el("p", {}, withSymbols(t)))), c.flavor && el("p", { class: "fl" }, c.flavor.replaceAll("*", "")),
      el("div", { class: "boxes" }, copies, el("section", { class: "box" }, el("h2", {}, "Price"), bigPrice(c.eur ?? c.eur_foil), foil && el("p", { class: "ty" }, `Foil ${price(c.eur_foil)}`), sumLine, shop(c.market, c.name))))));
    motion.foil(inside.querySelector(".one"), mineToo.some((x) => x.finish !== "nonfoil"));
  };
  await draw();
}
/** Some copies of the same kind, where you can say that they are another kind. */
function copyRow(x, card, worth, again, buys) {
  const note = el("p", { class: "hint" }), box = el("div", { class: "cop" });
  const change = el("button", { class: "btn", type: "button", "aria-expanded": "false", "aria-label": `Change details, ${kind(x)}`, onclick() { const on = this.getAttribute("aria-expanded") !== "true"; this.setAttribute("aria-expanded", String(on)); box.querySelector("form")?.remove(); if (on) { box.append(edit()); box.querySelector("select").focus(); } } }, ico("change"), "Change details");
  const edit = () => {
    const finish = choose(Object.fromEntries(Object.entries(FOIL).filter(([f]) => card.finishes.includes(f) || f === x.finish)), x.finish), condition = choose(CONDITION, x.condition), lang = choose(LANG, x.lang), count = x.quantity > 1 && el("input", { type: "number", min: 1, max: x.quantity, value: x.quantity, required: true });
    const f = form("Save", [field("Foil", finish), field("Condition", condition), field("Language", lang), count && field(`How many of the ${x.quantity}`, count)], async () => { await ask("change", { id: x.id, quantity: count ? Number(count.value) : x.quantity, finish: finish.value, condition: condition.value, lang: lang.value }); flash("Saved"); await again(); main.querySelector(".cop .btn")?.focus(); });
    f.lastChild.classList.add("wide"); return f;
  };
  const swap = el("button", { class: "btn", type: "button", "aria-haspopup": "dialog", async onclick() { const got = await wrongVersion(x, card.name); if (!got) return; if (got.printing !== x.printing) location.replace(`#card/${got.printing}`); } }, "Wrong version?");
  const list = el("ul", { class: "buys", "aria-label": "When you got them" });
  const fillList = () => list.replaceChildren(...(x.bought ?? []).map((b) => boughtRow(b, x, buys, again)));
  const fresh = async () => { try { x.bought = (await ask(`card?${new URLSearchParams({ id: x.printing })}`)).copies.find((c) => c.id === x.id)?.bought ?? []; fillList(); } catch (error) { note.textContent = error.message; } };
  fillList();
  box.append(stepper(x, (by, wrong) => { if (by) fresh(); note.textContent = wrong ?? (x.quantity ? "" : "Out of your collection. Press plus to put it back."); change.hidden = swap.hidden = !x.quantity; worth(); }), el("b", {}, `${CONDITION[x.condition]}${x.finish === "nonfoil" ? "" : `, ${FOIL[x.finish].toLowerCase()}`}`), el("span", { class: "quiet" }, LANG[x.lang]), el("div", { class: "two-btn" }, change, swap), list, note);
  return box;
}

// Add cards. What you choose stays chosen, because people add many cards of the same kind in a row.
const usual = { condition: "NM", lang: "en", from: "", paid: "" };
const added = [];
const START = "Type the name of a card, or choose a set. Then pick the version you have.";
async function addPage(mine) {
  if (looked) { fresh.clear(); looked = false; }
  const info = el("p"), wrong = el("p", { class: "wrong", role: "alert" });
  const name = el("input", { role: "combobox", "aria-expanded": "false", "aria-controls": "names", "aria-autocomplete": "list", autocomplete: "off", enterKeyHint: "search", spellcheck: false, maxLength: 100 });
  const list = el("ul", { id: "names", role: "listbox", "aria-label": "Cards", hidden: true }), find = el("input", { enterKeyHint: "search", placeholder: small.matches ? "Set or no." : "Such as CMM or 410", maxLength: 40, autocomplete: "off", spellcheck: false });
  const { pan: hold, fill, tint } = panel("The card you picked", "hold"), box = el("div", { class: "scrolls" }), title = el("h2"), number = el("small"), just = el("section", { class: "just", hidden: true });
  const [toggle, view] = viewSwitch("versions", () => found ? drawFound() : draw()), [zoom, fit] = zoomer(box, { least: 164, across: 3, few: () => found ? found.total : fits.length });
  const toFound = el("button", { class: "back", type: "button", hidden: true, onclick() { if (asked) return history.back(); name.value = others.q; showAll(); } }), allOf = el("button", { class: "link", type: "button", hidden: true, onclick() { find.value = ""; for_ = ""; sifted.reset(); found ? showAll() : draw(); } });
  const over = el("div", { class: "over", hidden: true }, el("div", { class: "what" }, toFound, title, el("div", { class: "num" }, number, allOf)), zoom, toggle), sifted = sifter(() => { pick = null; draw(); });
  const setList = el("ul", { id: "sets", role: "listbox", "aria-label": "Sets", hidden: true });
  for (const [k, v] of Object.entries({ role: "combobox", "aria-expanded": "false", "aria-controls": "sets", "aria-autocomplete": "list" })) find.setAttribute(k, v);
  const setField = field(["Set or number", el("span", { class: "large" }, " on the card")], find); setField.className = "names bare"; setField.append(setList);
  const nameField = field("Card name", name); nameField.className = "names"; nameField.append(ico("search"), list); if (small.matches) { name.placeholder = "Card name"; nameField.append(filterButton("Size of the cards, the list, and which versions", () => main)); }
  main.className = "haspan adding"; main.replaceChildren(el("div", { class: "left adds" }, topOf("Add cards", info), el("div", { class: "two" }, nameField, setField), wrong, over, sifted.box, el("div", { class: "view" }, box), just), hold);
  let hits = [], all = [], fits = [], card = null, real = 0;
  let found = null, asked = null, others = null, for_ = ""; // all cards with a word in the name, and the ones you came from
  const nothing = () => tint() ?? fill(el("div", { class: "nothing" }, "The card you pick shows up here."));
  nothing();
  const ready = state.cards.state === "ready";
  info.textContent = ready ? START : state.cards.state === "failed" ? "The list of all Magic cards couldn't be downloaded. Deckbeard tries again in ten minutes." : "Deckbeard is downloading the list of all Magic cards. That takes a minute or two the first time.";
  name.disabled = find.disabled = !ready;
  if (!ready) { setTimeout(async () => { if (mine !== page) return; try { state.cards = (await ask("state")).cards; } catch {} if (mine === page) addPage(mine); }, 5000); return; }

  let at = -1, call = 0, pick = null, wait, behind = false, eager = false;
  const close = () => { list.hidden = true; name.setAttribute("aria-expanded", "false"); name.removeAttribute("aria-activedescendant"); at = -1; };
  const mark = (i) => { at = i; [...list.children].forEach((li, n) => { li.setAttribute("aria-selected", String(n === i)); if (n === i) { name.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); } }); };
  const oops = (error) => { wrong.textContent = error.message; if (box.inert) clear(START, true); };
  /** What you looked at before stays there, but only to look at, until there is something new. So the page doesn't jump, and nobody adds the card from before. */
  const old = (on) => { for (const e of [over, sifted.box, box, hold]) { e.inert = on; e.classList.toggle("old", on); } };
  const clear = (text, all_) => { all = []; fits = []; found = card = pick = null; info.textContent = text; const empty = all_ || !box.firstElementChild || box.querySelector(".how"); old(!empty); if (empty || small.matches) nothing(); if (empty) { over.hidden = toFound.hidden = allOf.hidden = true; sifted.hide(); box.replaceChildren(...(all_ ? [steps()] : box.children)); } };
  const steps = () => el("section", { class: "how" }, el("h2", {}, "How it works"), el("ol", {}, [["Type the name", "A part of it is enough, such as sol ring. You can also choose a set first."], ["Pick the picture that looks like your card", "Many cards were printed more than once. The set and the number at the bottom of your card tell which one it is."], [`Press Add to collection`, "Then type the next one. Something wrong? Undo is at the bottom."]].map(([a, b]) => el("li", {}, el("div", {}, el("b", {}, a), el("span", {}, b))))));
  box.replaceChildren(steps());
  // Someone who types fast presses Enter before the list is there. Then the list on the screen is still the old one,
  // so wait for the new one and take its first card.
  name.addEventListener("input", () => { clearTimeout(wait); behind = true; eager = false; asked = null; if (for_ === "version") find.value = for_ = ""; clear(name.value.trim() || find.value.trim() ? "Choose your card from the list, or press Enter to see all of them." : START, !name.value.trim() && !find.value.trim()); const now = ++call; wait = setTimeout(async () => {
    try {
      const got = await ask(`names?${new URLSearchParams({ q: name.value, set: find.value })}`);
      if (now !== call || mine !== page) return;
      wrong.textContent = ""; hits = got.hits; real = got.real; others = { q: name.value.trim(), total: got.total }; if (!got.total) hits = (got.guess ?? []).map((n) => ({ guess: n })); behind = false; const word = name.value.trim(); if (got.total > 1) hits.push({ every: true, name: `All ${many(got.total, "card", "cards")} with “${word}”` });
      list.replaceChildren(...hits.map((h, i) => el("li", { id: `n${i}`, role: "option", "aria-selected": "false", class: h.every && "every", onpointerdown(e) { e.preventDefault(); choice(h); } }, h.guess ? el("div", {}, el("small", {}, "Did you mean"), h.guess) : h.as || h.extra ? el("div", {}, h.as || h.name, el("small", {}, h.as ? h.name : looksOf(h))) : h.name, h.every || h.guess ? ico("next") : el("span", {}, many(h.versions, "version", "versions")))));
      list.hidden = !hits.length; name.setAttribute("aria-expanded", String(!!hits.length)); at = -1;
      if (word.length > 1 && !got.total) info.textContent = find.value.trim() ? `No card with that name in “${find.value.trim()}”. Empty that box to look in all sets.` : hits.length ? `No card has “${word}” in its name.` : "No card has that name. Check the spelling, or type only a part of it.";
      else tell(many(got.total, "card", "cards"));
      if (eager) { eager = false; hits.length ? enterName() : word.length < 2 && !find.value.trim() ? empty() : showAll(); }
    } catch (error) { if (now === call) { behind = false; oops(error); } }
  }, 120); });
  name.addEventListener("keydown", (e) => {
    if (behind && e.key === "Enter") { e.preventDefault(); eager = true; return; }
    if (e.key === "Enter" && list.hidden) { e.preventDefault(); return card || found?.total ? toCards() : hits.length ? enterName() : name.value.trim().length < 2 && !find.value.trim() ? empty() : showAll(); }
    if (list.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); mark((at + (e.key === "ArrowDown" ? 1 : at < 0 ? 0 : -1) + hits.length) % hits.length); }
    else if (e.key === "Enter") { e.preventDefault(); at < 0 ? enterName() : choice(hits[at]); }
    else if (e.key === "Escape") close();
  });
  name.addEventListener("blur", () => { eager = false; close(); });
  name.addEventListener("focus", () => name.select());

  const choice = (h) => { if (!h.guess) return h.every ? showAll() : take(h); name.value = h.guess; find.value = for_ = ""; name.dispatchEvent(new Event("input")); eager = true; };
  const exact = (w) => sets.find((s) => s.setcode === w.toLowerCase());
  /** "LTC 352" in words. */
  const inside = (text) => { const words = text.split(/\s+/), set = words.map(exact).find(Boolean); return !set ? /^\d+\w?$/.test(text) ? `with number ${text}` : `in “${text}”` : [`from ${set.setname}`, ...words.filter((w) => !exact(w)).map((w) => `number ${w}`)].join(", "); };
  /** Enter without choosing: one card goes straight to its versions, more of them are shown. */
  const enterName = () => {
    const whole = hits.filter((h) => h.exact), one = hits[0]?.guess || hits.length === 1 ? hits[0] : whole.length === 1 && !whole[0].extra ? whole[0] : real === 1 && !whole.length ? hits.find((h) => !h.extra) : null;
    return one ? choice(one) : showAll();
  };
  /** Every card with these words in its name, one picture each. With a set filled in, only cards from that set. */
  async function showAll(one) {
    const now = ++call, q = name.value.trim(), set = find.value.trim(); clearTimeout(wait); close(); behind = eager = false; for_ = set && "search";
    clear("Looking for your cards.");
    try {
      const got = await ask(`found?${new URLSearchParams({ q, set })}`); if (now !== call || mine !== page) return;
      wrong.textContent = ""; found = asked = { ...got, q, set, top: 0, at: 0 }; drawFound();
      if (!got.total) { if (small.matches) document.activeElement.blur(); return; }
      if (one === true && got.total === 1) return take(got.cards[0], 0);
      if (one === true || document.activeElement !== find) { picks.rest(0, true); if (small.matches) document.activeElement.blur(); }
    } catch (error) { oops(error); }
  }
  let watch = null;
  function drawFound() {
    const lines = view() === "list", item = (c, i) => { const cost = c.least == null ? "No price" : `${c.fits > 1 ? "from " : ""}${price(c.least)}`, what = looksOf(c) ?? many(c.fits, "version", "versions"), said = [what].flat(Infinity).map((w) => w?.textContent ?? w).filter(Boolean).join("");
      if (small.matches && !lines) return el("li", { class: "cd tile", role: "option", "data-i": i, tabIndex: -1, "aria-selected": "false", "aria-label": `${c.as ? `${c.as}, ` : ""}${c.name}, ${said}, ${cost}` }, onCard(picture(c.id, c.name, c.picture), null, c.least == null ? null : `${c.fits > 1 ? "from " : ""}${short(c.least)}`), el("p", { class: `st nm${/\S{16}/.test(c.name) ? " wide" : ""}` }, c.as || c.name), el("p", { class: "sp" }, c.as ? c.name : what));
      return el("li", { class: "cd", role: "option", "data-i": i, tabIndex: -1, "aria-selected": "false", "aria-label": `${c.as ? `${c.as}, ` : ""}${c.name}, ${said}, ${cost}` }, picture(c.id, c.name, c.picture), el("p", { class: "a" }, el("span", { class: "set nm", title: c.name }, c.as || c.name)), el("p", { class: "b" }, el("span", {}, c.as ? c.name : what), el("b", { class: c.least == null ? "no" : "" }, cost))); };
    old(false); sifted.hide(); info.textContent = START; over.hidden = false; toFound.hidden = true; title.textContent = found.q ? `Cards with “${found.q}”` : `Cards ${inside(found.set)}`;
    number.textContent = `${many(found.total, "card", "cards")}${found.q && found.set ? ` ${inside(found.set)}` : ""}.${found.guess?.length ? "" : found.total === 1 ? ` ${small.matches ? "Tap" : "Click"} it to see its versions.` : found.total ? ` ${small.matches ? "Tap" : "Click"} one to see its versions.` : found.q ? " Try another word, or look in all sets." : " Check the set and the number."}`; tell(number.textContent);
    allOf.hidden = !found.set || !found.q; allOf.textContent = "Look in all sets"; nothing(); zoom.hidden = true;
    const end = el("div", { class: "end" }), grid = el("ul", { class: `vs found ${lines ? "lines" : "grid"}`, role: "listbox", "aria-label": title.textContent }, found.cards.map(item)), here = found; let busy = false;
    box.replaceChildren(...(found.total ? [grid, end] : found.guess?.length ? [meant(found.guess, (n) => choice({ guess: n }))] : [])); picks.forget(); fit(); box.scrollTop = found.top;
    watch?.disconnect(); watch = new IntersectionObserver(async (seen) => {
      if (busy || !here.more || found !== here || !seen.some((x) => x.isIntersecting)) return;
      busy = true;
      try { const from = here.cards.length, got = await ask(`found?${new URLSearchParams({ q: here.q, set: here.set, from })}`); here.cards.push(...got.cards); here.more = got.more; if (grid.isConnected) { grid.append(...got.cards.map((c, i) => item(c, from + i))); watch.unobserve(end); watch.observe(end); } } catch (error) { oops(error); }
      busy = false;
    }, { root: getComputedStyle(box).overflowY === "auto" ? box : null, rootMargin: "1200px" }); watch.observe(end);
  }
  /** From the versions back to all the cards that were found, at the same place. */
  back = () => { if (!asked || found || !card) return; const keepSet = asked.set; ++call; name.value = asked.q; clear(START); find.value = keepSet; for_ = keepSet && "search"; found = asked; drawFound(); picks.rest(found.at, true); return true; };

  /** After Enter: to the cards, so the arrows work and a phone puts its keyboard away. With only one, straight to the button. */
  const toCards = () => small.matches ? document.activeElement.blur() : (fits.length === 1 ? hold.querySelector(".btn.p") : box.querySelector("[aria-selected=true]"))?.focus({ preventScroll: true });
  // On a phone the picked version comes up from the bottom. The cross, a swipe down and the back button all put it away.
  let up = false; const putAway = () => { pick = null; nothing(); picks.rest(Math.max(0, picks.at)); }, shut = () => { if (up) history.back(); else if (pick) putAway(); };
  swipeDown(hold, () => small.matches && shut());
  // Someone who starts typing a number there wants the version with that number.
  box.addEventListener("keydown", (e) => { if (card && /^[\p{L}\p{N}]$/u.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { find.focus(); find.select(); } });
  const empty = () => { wrong.textContent = name.value.trim() ? "Type at least two letters of the name." : "Type the name of a card first, or choose a set."; name.focus(); };
  async function take(h, i) {
    const now = ++call, from = found; clearTimeout(wait); close(); behind = eager = false;
    if (from) { from.top = box.scrollTop; from.at = i; history.pushState({}, ""); } else asked = null;
    clear(`Looking up ${h.name}.`); card = h; name.value = h.name;
    box.classList.add("calm"); setTimeout(() => box.classList.remove("calm"), 450); // the second click of a double click isn't for a version
    try { const got = await ask(`versions?${new URLSearchParams({ card: h.card })}`); if (now !== call || mine !== page) return; all = got; wrong.textContent = ""; draw(); toCards(); } catch (error) { oops(error); }
  }
  let soon; find.addEventListener("input", () => {
    if (all.length) { for_ = "version"; return draw(); }
    for_ = find.value.trim() && "search"; clearTimeout(soon); if (found) { if (found.q || find.value.trim()) soon = setTimeout(showAll, 300); else { asked = null; clear(START, true); } }
  });
  // The sets that fit what you type. The ones that have the card come first.
  let sets = [], setHits = [], setAt = -1, having = null; ask("sets").then((got) => { sets = got; if (mine === page && document.activeElement === find && find.value.trim()) showSets(); }, () => {});
  const closeSets = () => { setList.hidden = true; find.setAttribute("aria-expanded", "false"); find.removeAttribute("aria-activedescendant"); setAt = -1; };
  const markSet = (i) => { setAt = i; [...setList.children].forEach((li, n) => { li.setAttribute("aria-selected", String(n === i)); if (n === i) { find.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); } }); };
  const useSet = (s) => { find.value = `${s.setcode.toUpperCase()} `; closeSets(); find.focus(); if (all.length) { for_ = "version"; draw(); } else { for_ = "search"; showAll(); } };
  async function showSets() {
    const text = find.value.toLowerCase().trim(), q = name.value.trim(), words = text.split(/\s+/).filter(Boolean);
    if (words.length > 1 && exact(words[0]) || /^\d+$/.test(text) && !exact(text) || / $/.test(find.value) && exact(text)) return closeSets();
    if (!card && q.length > 1 && having?.q !== q) try { const of = await ask(`setsof?${new URLSearchParams({ q })}`); if (mine !== page || name.value.trim() !== q) return; having = { q, of: new Set(of) }; if (document.activeElement !== find) return; } catch {}
    const has = card ? new Set(all.map((v) => v.setcode)) : q.length > 1 && having?.q === q ? having.of : null;
    const rank = (s) => { const n = s.setname.toLowerCase(); return (has && !has.has(s.setcode) ? 10 : 0) + (s.setcode === text ? 0 : !text || s.setcode.startsWith(text) ? 1 : n.startsWith(text) ? 2 : ` ${n}`.includes(` ${text}`) ? 3 : 4); };
    setHits = sets.filter((s) => s.setcode.startsWith(text) || words.every((w) => s.setname.toLowerCase().includes(w))).map((s, i) => [rank(s), i, s]);
    if (text) for (const hit of setHits) if (setHits.some(([, , s]) => s !== hit[2] && hit[2].setname.startsWith(`${s.setname} `))) hit[0] += .5; // Foundations before Foundations Commander
    setHits = setHits.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 30).map(([, , s]) => s);
    if (card) setHits = setHits.filter((s) => has.has(s.setcode));
    setList.replaceChildren(...setHits.map((s, i) => el("li", { id: `s${i}`, role: "option", "aria-selected": "false", class: has && !has.has(s.setcode) ? "not" : "", onpointerdown(e) { e.preventDefault(); useSet(s); } }, el("div", { class: "setrow" }, setSign(s.setcode), el("div", {}, s.setname, has && !has.has(s.setcode) && el("small", {}, "No card with that name")))  , el("span", {}, `${s.setcode.toUpperCase()} · ${s.year}`))));
    setList.hidden = !setHits.length; find.setAttribute("aria-expanded", String(!!setHits.length)); setAt = -1; if (setHits.length) tell(many(setHits.length, "set", "sets"));
  }
  find.addEventListener("input", showSets); find.addEventListener("pointerdown", () => { if (setList.hidden) setTimeout(showSets); }); find.addEventListener("blur", closeSets);
  find.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (setList.hidden) showSets(); else markSet((setAt + (e.key === "ArrowDown" ? 1 : setAt < 0 ? 0 : -1) + setHits.length) % setHits.length); }
    else if (e.key === "Escape" && !setList.hidden) closeSets();
    else if (e.key === "Enter" && !setList.hidden) {
      const first = setHits[Math.max(0, setAt)], text = find.value.toLowerCase().trim();
      if (setAt >= 0 || text && (!card || !fits.length)) { e.preventDefault(); e.stopImmediatePropagation(); useSet(first); } else closeSets();
    }
  });
  find.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault(); if (all.length) return toCards();
    if (name.value.trim().length < 2 && !find.value.trim()) return empty();
    clearTimeout(soon); showAll(true);
  });
  function draw() {
    if (!card) return;
    const words = find.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const score = (v) => words.every((w) => v.setcode === w || v.number.toLowerCase() === w.replace(/^0+(?=\d)/, "")) ? 2 : words.every((w) => v.number.toLowerCase() === w.replace(/^0+(?=\d)/, "") || !exact(w) && (v.setcode.startsWith(w) || v.setname.toLowerCase().includes(w))) ? 1 : 0;
    old(false); sifted.set(all); sifted.box.hidden = all.length < 12;
    fits = words.length ? all.map((v) => [score(v), v]).filter(([s]) => s).sort((a, b) => b[0] - a[0]).map(([, v]) => v) : all;
    fits = sifted.sift([...fits]); const some = words.length || sifted.some;
    info.textContent = START; number.textContent = !some ? `${many(all.length, "version", "versions")}, ${sifted.old ? "oldest" : "newest"} first.${small.matches ? "" : " On newer cards the set and number are at the bottom left."}` : fits.length ? `${many(fits.length, "version fits", "versions fit")}.` : sifted.some ? "No version fits all of that." : "No version fits that. Try only the number, or only the set."; tell(number.textContent);
    // A phone has no room next to the cards, so there nothing is picked until you do. The only one that fits is.
    if (!fits.includes(pick)) { if (up) { up = false; history.back(); } pick = small.matches && fits.length > 1 ? null : fits[0] ?? null; }
    title.textContent = `Versions of ${card.name}`; over.hidden = false; zoom.hidden = false;
    toFound.hidden = (asked ?? others)?.total > 1 ? false : true; if (!asked && !toFound.hidden) toFound.replaceChildren(ico("back"), el("span", {}, `All ${many(others.total, "card", "cards")} with “${others.q}”`)); if (asked) toFound.replaceChildren(ico("back"), el("span", {}, `All ${many(asked.total, "card", "cards")} ${[asked.q && `with “${asked.q}”`, asked.set && inside(asked.set)].filter(Boolean).join(" ")}`));
    allOf.hidden = !some || fits.length === all.length; allOf.textContent = `See all ${many(all.length, "version", "versions")}`;
    const list = view() === "list";
    box.replaceChildren(el("ul", { class: `vs ${list ? "lines" : "grid"}`, role: "listbox", "aria-label": `Versions of ${card.name}` }, fits.map((v, i) => { const cost = price(v.eur ?? v.eur_foil), what = v.variant || "Normal";
      return el("li", { class: `cd ${small.matches && !list ? "tile" : ""}`, role: "option", "data-i": i, tabIndex: -1, "aria-selected": "false", "aria-label": `${v.setname}, ${place(v)}, ${what}, ${RARITY[v.rarity] ?? v.rarity}, ${v.released.slice(0, 4)}, ${cost}` }, small.matches && !list ? onCard(picture(v.id, v.name, v.picture), v.finishes.length === 1 && v.finishes[0] !== "nonfoil" && el("i", {}, "Foil"), short(v.eur ?? v.eur_foil)) : picture(v.id, v.name, v.picture),
        small.matches && !list ? [el("p", { class: "st" }, setSign(v.setcode, v.rarity), el("span", {}, v.setcode.toUpperCase()), el("small", {}, v.number)), el("p", { class: "sp" }, what === "Normal" ? v.released.slice(0, 4) : what)] :
        state.person.sets === "name" && !list // a long name needs the whole line
          ? [el("p", { class: "a" }, setOf(v)), el("p", { class: "b" }, el("span", { title: `${v.number} · ${what}` }, `${v.number} · ${what}`), el("b", {}, cost))]
          : [el("p", { class: "a" }, setOf(v), el("b", { class: cost === "No price" ? "no" : "" }, cost)), el("p", { class: "b" }, el("span", { title: `${v.number} · ${what}` }, `${v.number} · ${what}`), el("span", {}, v.released.slice(0, 4)))]); })));
    fit(); box.scrollTop = 0; picks.forget(); if (pick) picks.go(fits.indexOf(pick), false); else { nothing(); if (fits.length) picks.rest(0); }
  }
  const picks = pickable(box, { big: (i) => bigCard(fits, i), again() { if (!pick) return false; shut(); return true; }, count: () => found ? found.cards.length : fits.length, closed: () => !!found, pick(i) { if (found) return take(found.cards[i], i); const byHand = arguments[1], old = hold.querySelector(":scope>.card"), oldRect = motion.rectOf(old), first = small.matches && !up; pick = fits[i]; if (small.matches && !up && fits.length > 1) { up = true; layer(() => { if (!up) return; up = false; putAway(); }); } holding(); if (byHand) first ? motion.rise(hold) : motion.pick({ from: box.querySelector(`[data-i="${i}"] .card`), to: hold.querySelector(":scope>.card"), old, oldRect }); if (small.matches) box.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" }); }, open: (i) => found ? take(found.cards[i], i) : hold.querySelector(".btn.p").focus() });
  let buys = []; const readBuys = ask("purchases").then((b) => { buys = b.filter((u) => !u.done); if (usual.from.startsWith("p") && !buys.some((u) => `p${u.id}` === usual.from)) usual.from = ""; }, () => {});
  function holding() {
    const v = pick, count = el("input", { type: "number", min: 1, max: 999, value: 1, required: true, inputMode: "numeric" });
    const bump = (n) => () => { count.value = Math.min(999, Math.max(1, (Number(count.value) || 1) + n)); };
    const cost = el("span"), priced = () => { const eur = finish.value === "nonfoil" ? v.eur : finish.value === "foil" ? v.eur_foil : null; cost.textContent = eur == null ? " · No price" : ` · ${price(eur)}\u00a0each`; if (hold.contains(finish)) motion.foil(hold, finish.value !== "nonfoil", true); };
    const finish = choose(Object.fromEntries(Object.entries(FOIL).filter(([f]) => v.finishes.includes(f))), "nonfoil", priced), condition = choose(CONDITION, usual.condition), lang = choose(LANG, usual.lang);
    priced();
    const row = (label, input, more, kind = "") => { input.id = `f${++ids}`; return el("div", { class: `row ${kind}` }, el("label", { htmlFor: input.id }, label), more ?? input); };
    const about = line(v), other = about.querySelector(".called"); other ? other.before(cost) : about.append(cost);
    const words = el("b"), from = el("button", { class: "from", type: "button", "aria-haspopup": "dialog", async onclick() { const now = await fromWindow(buys, usual, added); buys = now.buys; fromNow(); } }, el("span", {}, "From"), words, ico("next"));
    const fromNow = () => { const u = buys.find((b) => `p${b.id}` === usual.from); words.textContent = [u ? u.name : FROM[usual.from], u?.paid != null ? typedMoney(u) : usual.paid && `${usual.paid} ${myMoney()} each`].filter(Boolean).join(" · ") || "Not set"; words.className = words.textContent === "Not set" ? "no" : ""; from.hidden = kept("from", "yes") !== "yes" && !usual.from; };
    fromNow(); readBuys.then(fromNow);
    tint(v); fill(el("div", { class: "upper" }, el("b", {}, place(v)), cost.cloneNode(true), fits.length > 1 && el("button", { type: "button", "aria-label": "Close", onclick: shut }, ico("close"))), pressable(picture(v.id, v.name, v.picture), v.name, () => bigCard(fits, fits.indexOf(v), null, hold.querySelector(":scope>.card"))), naming(v, about),
      form("Add to collection", [el("div", { class: "rows" }, row("Foil", finish), row("Condition", condition), row("Language", lang), row("How many", count, el("div", { class: "step" }, el("button", { type: "button", "aria-label": "One less", onclick: bump(-1) }, ico("minus")), count, el("button", { type: "button", "aria-label": "One more", onclick: bump(1) }, ico("plus"))), "many")), from], async () => {
        usual.condition = condition.value; usual.lang = lang.value;
        const got = await ask("cards", { printing: v.id, finish: finish.value, condition: condition.value, lang: lang.value, quantity: Number(count.value), paid: usual.paid, currency: myMoney(), ...fromBody(usual.from) });
        const art = hold.querySelector(":scope>.card"), seen = motion.rectOf(art); // where it flies from
        fresh.add(got.id); added.unshift({ ...v, ...got, printing: v.id, paidfor: usual.paid, money: myMoney() }); added.length = Math.min(added.length, 10); count.value = 1; usual.paid = ""; fromNow(); // the price was for that card, the rest stays
        const from = asked && !asked.q && (!small.matches || /\s\d/.test(asked.set)) && asked.set.split(/\s+/).find(exact);
        if (from) { tell(`Added ${got.added} ${got.name}`); justAdded(); motion.land(seen, art, just); name.value = ""; find.value = `${from.toUpperCase()} `; find.focus(); return showAll(); } // the next number from the same set
        (small.matches ? flash : tell)(`Added ${got.added} ${got.name}`); justAdded(); motion.land(seen, art, just); if (!small.matches) return name.focus();
        shut(); scrollTo(0, 0); // the versions are there again, for the next one
      }, "plus"), shop(v.market, v.name));
    motion.foil(hold, finish.value !== "nonfoil");
  }
  function justAdded() {
    just.hidden = !added.length;
    just.replaceChildren(...(added.length ? [el("h2", {}, "Just added"), el("ul", {}, added.slice(0, 3).map((a) => el("li", {}, picture(a.printing, "", a.picture), el("div", {}, el("b", {}, a.name), `${many(a.added, "copy", "copies")} · ${place(a)}`), el("button", { class: "link", type: "button", "aria-label": `Undo ${a.added} ${a.name}`, async onclick() {
      this.disabled = true;
      try { await ask("take", { id: a.id, quantity: a.added, bought: a.bought }); added.splice(added.indexOf(a), 1); if (!added.some((x) => x.id === a.id)) fresh.delete(a.id); tell(`${a.name} taken out again`); justAdded(); name.focus(); } catch (error) { oops(error); this.disabled = false; } } }, "Undo"))))] : []));
  }
  await readBuys; if (mine !== page) return; justAdded(); if (!document.activeElement?.matches("input, select")) name.focus();
}

// What you paid, and what you've won or lost
const PACKS = { booster: "Booster", box: "Box of boosters", case: "Case", deck: "Ready-made deck", pile: "A pile of cards, such as old ones" };
const FROM = { booster: "Booster", box: "Box of boosters", case: "Case", deck: "Ready-made deck", single: "Bought as a single", trade: "Trade", gift: "Gift", other: "Something else" };
const myMoney = () => state.rate?.[state.person.currency] ? state.person.currency : state.person.currency === "DKK" ? "DKK" : "EUR";
/** An amount the way it was typed, in the money it was paid in. A guess has a ~ in front. */
const typedMoney = ({ paid, currency, guess }) => (guess ? "~" : "") + new Intl.NumberFormat([currency, state.person.currency].includes("DKK") ? "da-DK" : undefined, { style: "currency", currency, ...(paid % 100 === 0 && { maximumFractionDigits: 0 }) }).format(paid / 100).replace("kr.", "kr");
const inEuros = (paid, currency) => currency === "EUR" ? paid / 100 : state.rate?.[currency] ? paid / 100 / state.rate[currency] : null;
const dayOf = (text) => new Date(text.length > 10 ? `${text.replace(" ", "T")}Z` : `${text}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
/** The amounts that say how much you have can be hidden, for when you show your phone to someone. The price of one card stays. */
const hidden = () => kept("hidden", "") === "yes", secret = (text) => hidden() ? "•••" : text;
const total = (eur, rough) => secret(price(eur, rough));
/** An arrow, plus or minus, and how much that is of what it cost. So you can also see it without the colors. */
function change(eur, was, rough) {
  const same = Math.abs(eur) < .005;
  const sign = eur > 0 ? "+" : "−", part = was > 0 && !same && new Intl.NumberFormat("da-DK", { maximumFractionDigits: Math.abs(eur / was) < .995 ? 1 : 0 }).format(Math.abs(eur / was) * 100);
  return el("b", { class: `ch-${same ? "even" : eur > 0 ? "won" : "lost"}` }, same ? "No change" : [el("span", { class: "nw" }, el("i", { class: "way", "aria-hidden": "true" }, eur > 0 ? "▲\u00a0" : "▼\u00a0"), secret(`${sign}${price(Math.abs(eur), rough)}`)), part && [" ", el("span", { class: "nw" }, `(${sign}${part}\u00a0%)`)]]);
}
/** The same under a small picture, without the name of the money: that is right above it. */
function gainOf(eur, was) {
  const up = eur > 0, part = was > 0 && Math.round(Math.abs(eur / was) * 100), worth = Math.abs(eur), text = price(worth).length > 9 ? priceParts(worth, true) : priceParts(worth);
  return el("b", { class: up ? "ch-won" : "ch-lost" }, el("i", { class: "way", "aria-hidden": "true" }, up ? "▲ " : "▼ "), secret(`${up ? "+" : "−"}${text.filter((p) => !["currency", "literal"].includes(p.type)).map((p) => p.value).join("")}`), part !== false && part < 1000 && ` (${part} %)`);
}
/** The whole collection: what you paid apart from the price of the day, so nobody takes that for money they spent. */
function counted(m) {
  const packs = m.purchases.filter((u) => u.cost != null), sum = (k) => packs.reduce((n, u) => n + u[k], 0);
  return { ...m, paid: { guess: m.guessed > 0 || packs.some((u) => u.guess), any: m.spentfor > 0 || packs.length > 0, was: m.spent + sum("cost"), now: m.spentnow + sum("now"), cards: m.spentfor + sum("cards") }, began: { any: m.beganfor > 0, was: m.began, now: m.begannow, cards: m.beganfor }, open: packs.filter((u) => !u.done).length };
}
/** In the big card: what you paid, or what it cost when you added it, and what that is now. */
function paidRows(c) {
  const row = (label, was, n, guess) => el("div", { class: "row paid" }, el("span", {}, label, n < c.quantity ? ` (${round.format(n)} of ${round.format(c.quantity)})` : n > 1 && ` for ${round.format(n)} copies`), el("span", {}, el("b", {}, guess && !hidden() ? "~" : "", total(was)), c.price != null && change(c.price * n - was, was)));
  return el("div", { class: "paids" }, c.quantity > 0 && [c.source in FROM && el("div", { class: "row kind" }, el("span", {}, "From"), el("b", {}, FROM[c.source])), c.spentfor > 0 && row("You paid", c.spent, c.spentfor, c.guessed), c.beganfor > 0 && row("Price back then", c.began, c.beganfor),
    c.packed > 0 && el("div", { class: "row paid" }, el("span", {}, "From", c.packed < c.quantity && ` (${round.format(c.packed)} of ${round.format(c.quantity)})`), el("a", { class: "link", href: "#money" }, c.pack))]);
}
/** What was typed before, to change it. */
const asTyped = (b) => b.paid == null ? "" : (b.guess ? "~" : "") + (b.paid / 100).toFixed(b.paid % 100 ? 2 : 0).replace(".", ",");
/** A price with a button that says it's a guess. That is a ~ in front, which you can also type yourself. */
function guessable(input) {
  const on = () => input.value.trim().startsWith("~"), b = el("button", { class: "btn guess", type: "button", title: "I don't know exactly, this is a guess", onclick() { input.value = on() ? input.value.trim().slice(1) : `~${input.value.trim()}`; draw(); input.focus(); } }, "~ Guess"), draw = () => b.setAttribute("aria-pressed", String(on()));
  input.addEventListener("input", draw); draw(); return el("div", { class: "with" }, input, b);
}
const priceField = (label, input) => { const f = field(label, input); f.append(guessable(input)); return f; };
const moneyBox = (value = "", hint = "Not filled in") => el("input", { inputMode: "decimal", maxLength: 13, autocomplete: "off", placeholder: hint, value });
/** Where a card is from. Your boxes and other purchases are in the same list. */
function fromBox(buys, value, onchange) {
  const s = el("select", { onchange });
  s.fill = (list, now) => { s.replaceChildren(el("option", { value: "" }, "Don't know"), ...Object.entries(FROM).map(([v, t]) => el("option", { value: v }, t)),
    el("optgroup", { label: "My purchases, one price for all of it" }, list.map((u) => el("option", { value: `p${u.id}` }, u.name)), el("option", { value: "new" }, "New purchase…"))); s.value = now; if (s.selectedIndex < 0) s.value = ""; };
  s.fill(buys, value); return s;
}
const hasOwnPrice = (from) => !/^(booster|box|case|deck|gift|p\d+|new)$/.test(from);
const fromBody = (from) => /^p\d+$/.test(from) ? { purchase: Number(from.slice(1)) } : { source: from };
/** A small window on top of the page. Gives back what work() gave, or nothing if you close it. */
function ontop(title, make) {
  return new Promise((done) => {
    let result, gone = false; const from = document.activeElement, end = () => { box.remove(); from?.isConnected && from.focus(); done(result); };
    const box = el("dialog", { class: "box ontop", "aria-label": title, onclose: () => gone || history.back() });
    box.append(el("div", { class: "hd" }, el("h2", {}, title), el("button", { class: "pal", type: "button", "aria-label": "Close", onclick: () => box.close() }, ico("close"))), make((r) => { result = r; box.close(); }));
    document.body.append(box); box.showModal(); motion.menu(box); layer(() => { gone = true; box.close(); end(); });
  });
}
/** Where the next cards are from, in a window of its own, so adding cards stays quick. Gives back the purchases you have now. */
async function fromWindow(buys, now, added) {
  let list = buys;
  await ontop("Where are these cards from?", (done) => {
    const body = el("div", {}), paid = moneyBox(now.paid), price = priceField(`What you paid for each card (${myMoney()})`, paid), name = `f${++ids}`; let from = now.from;
    price.append(el("p", { class: "hint" }, "Only for the next card you add. Leave it empty, and the card counts from today's price."));
    const before = added.reduce((n, a) => n + a.added, 0), also = el("input", { type: "checkbox", class: "tick" }), alsoRow = el("label", { class: "check also", hidden: !before }, also, before === 1 ? `Also for ${added[0].name}, which you just added` : `Also for the ${before} cards you just added`);
    const pick = (value, ...inside) => el("label", {}, el("input", { type: "radio", name, value, checked: value === from, onchange() { from = value; price.hidden = !hasOwnPrice(from); } }), el("span", {}, ...inside));
    const draw = () => { price.hidden = !hasOwnPrice(from); body.replaceChildren(
      el("fieldset", { class: "picks mine" }, el("legend", {}, "My purchases"), ...list.map((u) => pick(`p${u.id}`, el("b", {}, u.name), el("small", {}, [u.paid != null && typedMoney(u), many(u.cards, "card", "cards")].filter(Boolean).join(" · ")))),
        el("button", { class: "btn", type: "button", async onclick() { const made = await purchaseBox(); if (!made) return; try { list = (await ask("purchases")).filter((u) => !u.done); } catch {} from = `p${made}`; draw(); body.querySelector(":checked")?.focus(); } }, ico("plus"), "New purchase")),
      el("fieldset", { class: "picks" }, el("legend", {}, "Or only say where they're from"), pick("", "Don't know"), ...Object.entries(FROM).map(([v, text]) => pick(v, text))), price); };
    draw(); return form("Done", [body, alsoRow], async () => {
      // Each keeps the price it got when it was added.
      if (also.checked) for (const a of added) a.bought = (await ask("paid", { bought: a.bought, quantity: a.added, paid: hasOwnPrice(from) ? a.paidfor : "", currency: a.money, ...fromBody(from) })).bought;
      now.from = from; now.paid = price.hidden ? "" : paid.value.trim(); done(true); });
  });
  return { buys: list };
}
/** A list of our own under a field, with what fits what you type. The arrows, Enter and Escape work in it. */
function suggest(box, input, fits) {
  const list = el("ul", { id: `f${++ids}`, role: "listbox", "aria-label": "What fits", hidden: true }); let hits = [], at = -1;
  for (const [k, v] of Object.entries({ role: "combobox", "aria-expanded": "false", "aria-controls": list.id, "aria-autocomplete": "list" })) input.setAttribute(k, v);
  const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); at = -1; };
  const mark = (i) => { at = i; [...list.children].forEach((li, n) => { li.setAttribute("aria-selected", String(n === i)); if (n === i) { input.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); } }); };
  const use = (h) => { input.value = h.value; close(); };
  const open = () => { hits = fits(input.value); at = -1; list.replaceChildren(...hits.map((h, i) => el("li", { id: `${list.id}-${i}`, role: "option", "aria-selected": "false", onpointerdown(e) { e.preventDefault(); use(h); } }, h.show))); list.hidden = !hits.length; input.setAttribute("aria-expanded", String(!!hits.length)); };
  input.addEventListener("input", open); input.addEventListener("click", () => { if (list.hidden) open(); }); input.addEventListener("blur", close);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (list.hidden) open(); else mark((at + (e.key === "ArrowDown" ? 1 : at < 0 ? 0 : -1) + hits.length) % hits.length); }
    else if (e.key === "Enter" && !list.hidden && (at >= 0 || input.value.trim())) { e.preventDefault(); use(hits[Math.max(0, at)]); }
    else if (e.key === "Escape" && !list.hidden) { e.preventDefault(); e.stopPropagation(); close(); }
  });
  box.className = "names bare"; box.append(list); return box;
}
/** A day as day, month and year. A browser's own field can show the month first. */
function dayField(label, value) {
  const [y, m, d] = value.split("-").map(Number), month = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }), last = new Date().getFullYear(), two = (n) => String(n).padStart(2, "0");
  const one = (name, options, now) => { const s = choose(Object.fromEntries(options.map(([v, text]) => [`${v} `, text])), `${now} `); s.setAttribute("aria-label", `${label}, ${name}`); return s; }; // the space keeps them in order
  const upTo = (n, text) => Array.from({ length: n }, (_, i) => [i + 1, text(i + 1)]), days = one("day", upTo(31, String), d), months = one("month", upTo(12, (n) => month.format(new Date(Date.UTC(2000, n - 1, 1)))), m), years = one("year", Array.from({ length: Math.max(last, y) - 1992 }, (_, i) => [Math.max(last, y) - i, String(Math.max(last, y) - i)]), y);
  return { box: el("div", { role: "group", "aria-label": label }, el("span", { class: "label" }, label), el("div", { class: "dates" }, days, months, years)),
    get value() { const [dd, mm, yy] = [days, months, years].map((s) => Number(s.value)); if (dd > new Date(Date.UTC(yy, mm, 0)).getUTCDate()) throw new Error(`${months.selectedOptions[0].textContent} ${yy} doesn't have ${dd} days.`); return `${yy}-${two(mm)}-${two(dd)}`; } };
}
/** Makes a purchase, or changes one. Gives back its number. */
const purchaseBox = (u) => ontop(u ? "Change this purchase" : "New purchase", (done) => {
  const set = el("input", { maxLength: 80, autocomplete: "off", value: u?.setname ?? "", placeholder: "Such as Foundations" }); let all = [];
  ask("sets").then((got) => { all = got; if (document.activeElement === set && set.value) set.dispatchEvent(new Event("input")); }, () => {});
  const setField = suggest(field("Which set?", set), set, (text) => { const w = text.toLowerCase().trim(), at = (s) => { const n = s.setname.toLowerCase(); return s.setcode === w || n === w ? 0 : n.startsWith(w) ? 1 : ` ${n}`.includes(` ${w}`) ? 2 : n.includes(w) ? 3 : 9; }; return (w ? all.map((s) => [at(s), s]).filter(([n]) => n < 9).sort((a, b) => a[0] - b[0]).map(([, s]) => s) : all).slice(0, 20).map((s) => ({ value: s.setname, show: [el("div", { class: "setrow" }, setSign(s.setcode), el("div", {}, s.setname)), el("span", {}, s.year)] })); });
  const setNow = () => { const t = set.value.trim().toLowerCase(); if (!t) return ""; if (u?.setname?.toLowerCase() === t) return u.setcode; const s = all.find((s) => s.setname.toLowerCase() === t || s.setcode === t); if (!s) throw new Error("Choose the set from the list, or leave it empty."); return s.setcode; };
  const number = (value, max) => el("input", { type: "number", min: 0, max, inputMode: "numeric", value: value || "", placeholder: "Not filled in" }), shop = el("input", { maxLength: 60, autocomplete: "off", value: u?.shop ?? "" }), boosters = number(u?.boosters, 9999), others = number(u?.others, 99999);
  const now = new Date(), what = choose(PACKS, u?.kind ?? "box"), name = el("input", { required: true, maxLength: 60, value: u?.name ?? "", autocomplete: "off", placeholder: "Such as Foundations box" }), when = dayField("Bought on", u?.day ?? new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10));
  const money = u?.currency ?? myMoney(), paid = moneyBox(u ? asTyped(u) : "");
  const f = form(u ? "Save" : "Add this purchase", [field("What is it?", what), field("Name", name), el("div", { class: "pair buy" }, priceField(`Price with shipping (${money})`, paid), when.box, setField, field("Where did you buy it?", shop), field("Boosters in it", boosters), field("Cards you left out", others)),
    el("p", { class: "hint" }, "The cards you add to it don't get a price of their own. Deckbeard compares what they're all worth today with what you paid for all of it. Only the price, the name and the day count. The rest is for you.")],
    async () => done((await ask("purchases", { id: u?.id, kind: what.value, name: name.value, day: when.value, paid: paid.value, currency: money, done: !!u?.done, shop: shop.value, setcode: setNow(), boosters: boosters.value, opened: u?.opened, others: others.value })).id));
  return f;
});
/** Some copies that came in together: when, from where, and what they cost. */
function boughtRow(b, x, buys, again) {
  const box = el("li", {}), pack = b.pack && b.packpaid, was = b.paid != null ? inEuros(b.paid, b.currency) : b.worth, each = b.quantity > 1 ? " each" : "", blank = b.paid == null && !b.purchase;
  const edit = () => {
    const now = b.purchase ? `p${b.purchase}` : b.source ?? "", money = b.currency ?? myMoney(), paid = moneyBox(b.source === "gift" ? "" : asTyped(b)), count = b.quantity > 1 && el("input", { type: "number", min: 1, max: b.quantity, value: b.quantity, required: true });
    const from = fromBox(buys, now, async () => { if (from.value === "new") { const made = await purchaseBox(); if (made) buys.unshift((await ask("purchases")).find((u) => u.id === made)); from.fill(buys, made ? `p${made}` : now); } fits(); });
    const paidField = priceField(`You paid${each} (${money})`, paid), skip = el("input", { type: "checkbox", class: "tick", checked: !!b.skip }), skipRow = el("label", { class: "check wide" }, skip, "Don't count this in won or lost"), fits = () => { paidField.hidden = !hasOwnPrice(from.value); skipRow.hidden = /^(p|new)/.test(from.value); }; fits();
    const many = () => count ? Number(count.value) : 1;
    const whence = field("Where is it from?", from); whence.className = "whence"; const f = form("Save", [whence, paidField, count && field(`How many of the ${b.quantity}`, count), skipRow], async () => { await ask("paid", { bought: b.id, quantity: many(), paid: paidField.hidden ? "" : paid.value, currency: money, skip: skip.checked, ...fromBody(from.value) }); flash("Saved"); await again(); main.querySelector(".buys .btn")?.focus(); });
    f.lastChild.classList.add("wide"); return f;
  };
  const open = el("button", { class: "btn", type: "button", "aria-expanded": "false", "aria-label": `${blank ? "Fill in price" : "Change price"}, ${many(b.quantity, "copy", "copies")} from ${dayOf(b.added)}`, onclick() { const on = this.getAttribute("aria-expanded") !== "true"; this.setAttribute("aria-expanded", String(on)); box.querySelector("form")?.remove(); if (on) { box.append(edit()); box.querySelector("select").focus(); } } }, blank ? "Fill in price" : "Change price");
  box.append(el("div", { class: "when" }, el("b", {}, many(b.quantity, "copy", "copies")), el("span", {}, `${dayOf(b.added)}${b.source ? ` · ${FROM[b.source]}` : ""}`)),
    el("div", { class: "was" }, pack || b.purchase ? el("a", { class: "link", href: "#money" }, `From ${b.pack}`) : b.paid != null ? el("span", {}, b.paid === 0 ? "Free" : `You paid ${secret(typedMoney(b))}${each}`) : el("span", {}, b.worth != null ? `Price back then ${price(b.worth)}${each}` : "Price not known"),
      b.skip ? el("span", {}, "Not counted in won or lost") : !pack && was != null && x.price != null && el("span", { class: "sofar" }, change((x.price - was) * b.quantity, was * b.quantity), b.quantity > 1 && ` for ${many(b.quantity, "copy", "copies")}`)), open);
  return box;
}

/** The ring with what it's all worth, one piece for each color. Click a piece to see those cards. */
function overview(m, go, again) {
  const worth = m.colors.reduce((n, c) => n + c.worth, 0), cards = m.cards, NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), R = 54, around = 2 * Math.PI * R; let at = 0;
  svg.setAttribute("viewBox", "0 0 124 124"); svg.setAttribute("aria-hidden", "true"); // the same colors are buttons in the menu
  const pieces = m.colors.filter((c) => c.worth > 0), gap = pieces.length > 1 ? 2.5 : 0;
  for (const c of pieces.length ? pieces : [{ color: null, worth: 1 }]) {
    const long = c.worth / (worth || 1) * around, p = document.createElementNS(NS, "circle"), set = (o) => { for (const [k, v] of Object.entries(o)) p.setAttribute(k, v); };
    set({ cx: 62, cy: 62, r: R, class: `c-${c.color ?? "none"}`, "stroke-dasharray": `${Math.max(1, long - gap)} ${around}`, "stroke-dashoffset": -at, transform: "rotate(-90 62 62)" }); at += long;
    if (pieces.length) { const title = document.createElementNS(NS, "title"); title.textContent = `${COLORS[c.color] ?? "Unknown"}: ${total(c.worth, true)}`; p.append(title); p.addEventListener("click", () => go(c.color == null ? "" : String(c.color))); }
    svg.append(p);
  }
  const box = el("div", { class: "overview" });
  const eye = el("button", { class: "eye", type: "button", "aria-pressed": String(hidden()), "aria-label": "Hide the amounts", title: hidden() ? "Show the amounts" : "Hide the amounts", onclick() { keep("hidden", hidden() ? "" : "yes"); again ? again().then(() => main.querySelector(".eye")?.focus()) : show(); } }, ico(hidden() ? "eye-slash" : "eye"));
  const stat = (label, t) => t.any && el("div", {}, el("dt", {}, label), el("dd", {}, change(t.now - t.was, t.was, true)));
  box.append(el("div", { class: "ring" }, svg, el("div", {}, el("b", {}, total(worth, true)), el("span", {}, many(cards, "card", "cards")))),
    el("div", { class: "stats" }, el("dl", {}, stat("On what you paid", m.paid), stat("Since you added them", m.began), !m.paid.any && !m.began.any && el("div", {}, el("dt", {}, "Won or lost"), el("dd", {}, "Nothing to compare yet"))), !again && el("a", { class: "link", href: "#money" }, m.purchases.length ? `See all, and ${many(m.purchases.length, "purchase", "purchases")}` : "See more", ico("next"))), eye);
  return box;
}

async function moneyPage(mine) {
  const info = el("p"), wrong = el("p", { class: "wrong", role: "alert" }), body = el("div", { class: "scrolls money" });
  main.className = ""; main.replaceChildren(el("div", { class: "left" }, topOf("Won or lost", info), wrong, body));
  const draw = async () => {
    let m; try { m = counted(await ask("money")); } catch (error) { wrong.textContent = error.message; return; }
    if (mine !== page) return;
    info.textContent = `What your cards cost you, against what they're worth on Cardmarket today.${m.worn ? ` ${many(m.worn, "worn card is", "worn cards are")} counted as like new.` : ""}`;
    const tile = (title, t, began, words, note) => el("section", { class: "box tile" }, el("h2", {}, title), t.any ? [el("p", { class: "big" }, change(t.now - t.was, t.was)),
      el("dl", {}, el("div", {}, el("dt", {}, began ? "Price back then" : "You paid"), el("dd", {}, t.guess && !hidden() ? "~" : "", total(t.was))), el("div", {}, el("dt", {}, "Worth today"), el("dd", {}, total(t.now)))), el("p", { class: "hint" }, words)] : el("p", { class: "hint" }, note));
    const open = m.open ? ` You're still adding the cards of ${m.open === 1 ? "one purchase" : `${m.open} purchases`}, so this can look worse than it is.` : "";
    const save = (u, more) => ask("purchases", { ...u, paid: asTyped(u), currency: u.currency ?? myMoney(), done: !!u.done, ...more });
    const opened = (u) => {
      const step = (by) => async () => { try { await save(u, { opened: u.opened + by }); u.opened += by; fill(); } catch (error) { wrong.textContent = error.message; } };
      const box = el("div", { class: "opened" }), text = el("span"), bar = el("progress", { max: u.boosters, "aria-hidden": "true" }), less = el("button", { type: "button", "aria-label": `One booster of ${u.name} less`, onclick: step(-1) }, ico("minus")), more = el("button", { type: "button", "aria-label": `One booster of ${u.name} more`, onclick: step(1) }, ico("plus"));
      const fill = () => { bar.value = u.opened; text.textContent = `${round.format(u.opened)} of ${many(u.boosters, "booster", "boosters")} opened`; less.disabled = u.opened < 1; more.disabled = u.opened >= u.boosters; }; fill();
      box.append(bar, text, el("div", { class: "step" }, less, more)); return box;
    };
    const row = (u) => {
      const drop = sureButton("Delete", `Delete ${u.name}`, "Yes, delete it and keep the cards", async () => { await ask("purchases/remove", { id: u.id }); flash(`${u.name} is deleted`); await draw(); });
      return el("li", {}, el("div", { class: "what" }, el("h3", {}, u.name), el("p", { class: "ty" }, [PACKS[u.kind], u.setname, dayOf(u.day), u.shop].filter(Boolean).join(" · ")), el("p", { class: "ty" }, `${many(u.cards, "card", "cards")} added${u.others ? `, about ${round.format(u.others)} left out` : ""}${u.done ? "" : ". You're still adding its cards"}`)),
        el("div", { class: "nums" }, el("span", {}, el("small", {}, "You paid"), u.paid == null ? "Not filled in" : secret(typedMoney(u))), el("span", {}, el("small", {}, "Worth today"), total(u.now)), u.cost != null && el("span", {}, el("small", {}, "Won or lost"), change(u.now - u.cost, u.cost))),
        u.boosters > 0 && opened(u),
        el("div", { class: "acts" }, !u.done && el("button", { class: "btn p", type: "button", onclick() { usual.from = `p${u.id}`; location.hash = "#add"; } }, ico("plus"), "Add its cards"),
          el("button", { class: "btn", type: "button", onclick: async () => { await save(u, { done: !u.done }); await draw(); } }, u.done ? "Add more cards" : "All cards are added"),
          el("button", { class: "btn", type: "button", "aria-label": `Change ${u.name}`, onclick: async () => { if (await purchaseBox(u)) await draw(); } }, "Change"), drop));
    };
    body.replaceChildren(el("div", { class: "sums" },
      el("section", { class: "box" }, overview(m, (part) => { look.part = part; look.top = 0; if (keyOf(state.person.order.split(",")[0]) !== "color") { state.person.order = "color,name"; ask("order", { order: "color,name" }).catch(() => {}); } location.hash = "#cards"; }, draw)),
      tile("Won or lost on what you paid", m.paid, false, `${many(m.paid.cards, "card", "cards")}.${open}`, "Nothing here yet. Fill in what you paid when you add a card, or open a card you already have."),
      tile("Won or lost since you added them", m.began, true, `${many(m.began.cards, "card", "cards")} where you didn't fill in what you paid. They count from the Cardmarket price on the day you added them, so this isn't money you spent.`, "No cards here. This is for cards where you didn't fill in what you paid.")),
      m.rest > 0 && el("p", { class: "hint" }, `${many(m.rest, "card isn't", "cards aren't")} counted. There's no price to compare with, or you chose to leave them out.`) || "",
      el("div", { class: "packtop" }, el("h2", {}, "Boosters, boxes and decks"), el("button", { class: "btn", type: "button", onclick: async () => { if (await purchaseBox()) await draw(); } }, ico("plus"), "New purchase")),
      m.purchases.length ? el("ul", { class: "packs" }, m.purchases.map(row)) : el("section", { class: "box none-yet" }, el("i", { class: "ic i-cards", "aria-hidden": "true" }), el("div", {}, el("h3", {}, "Opened something?"), el("p", { class: "hint" }, "Make a purchase with one price for the whole box, booster or deck, and add its cards to it. Then you see if it was worth it. It also works for a pile of old cards, when you only know about what they cost together."))));
  };
  await draw();
}

// Settings: the look, prices, password, friends, space
// The groups under Settings, in the order of the menu. A new group only needs a line here, and it gets its own address: #me/<its id>.
const GROUPS = {
  general: { name: "General", icon: "settings", about: "Prices, how My cards looks, set names", quick: true, draw: generalGroup },
  theme: { name: "Theme", icon: "palette", about: "Colors, animations, and where the picked card shows", quick: true, draw: themeGroup },
  accounts: { name: "Accounts", icon: "people", get about() { return state.person.owner ? "Passwords, two-step login, and your friends' logins" : "Your password and two-step login"; }, draw: accountsGroup },
  server: { name: "Server", icon: "server", about: "Space used, and the version", owner: true, draw: serverGroup },
  news: { name: "What's new", icon: "new", about: "What changed in each version", draw: newsGroup },
  help: { name: "Help", icon: "help", about: "How things work, in plain words", draw: helpGroup },
  about: { name: "About", icon: "info", about: "Version, the PC program and the code", draw: aboutGroup },
};
const QUICK = "Saved as soon as you change something.";
const section = (title, ...inside) => el("section", { class: "box" }, title && el("h2", {}, title), ...inside);
/** One setting: its name and what it does on the left, and what you choose on the right. */
function setting(name, hint, input) {
  input.id = `f${++ids}`; input.setAttribute("aria-describedby", `${input.id}-h`);
  return el("div", { class: "one-set" }, el("div", {}, el("label", { htmlFor: input.id }, name), el("p", { class: "hint", id: `${input.id}-h` }, hint)), input);
}
/** The same, for something bigger than one field. */
const settings = (kind, name, hint, ...inside) => el("div", { class: `one-set ${kind}`, role: "group", "aria-label": name }, el("div", {}, el("b", {}, name), el("p", { class: "hint" }, hint)), ...inside);
// Saves one choice of this person straight away, and puts the old one back if that fails.
const saved = (path, select, after) => async () => { const me = state.person; try { me[path] = (await ask(path, { [path]: select().value }))[path]; flash("Saved"); after?.(); } catch (error) { select().value = me[path]; flash(error.message, true); } };
/** What is good to know: on the right of a wide screen, and under the boxes on a smaller one. */
function goodToKnow(box, ...texts) {
  const note = () => texts.map((t) => el("p", {}, t));
  if (wide.matches) { main.append(el("aside", { class: `pan note t-${state.person.panel}`, "aria-label": "Good to know" }, el("img", { class: "face", src: "face.jpg", alt: "" }), el("h2", {}, "Good to know"), note())); main.classList.add("haspan"); }
  else box.append(el("div", { class: "know" }, note()));
}
/** One of your cards on the right of a wide screen, so you see straight away what a choice does. */
async function example(mine, title) {
  const pan = el("aside", { class: `pan t-${state.person.panel}`, "aria-label": "An example" }); let c = look.card;
  const fill = () => (pan.dataset.glow = c?.glow ?? "", pan).replaceChildren(el("div", { class: "cap" }, title), ...(c ? [picture(c.printing, c.name, c.picture), el("h2", {}, el("span", {}, c.name), costOf(c.cost)),
    el("p", { class: "ty" }, setOf(c, `· ${c.number}${c.rarity ? ` · ${RARITY[c.rarity] ?? c.rarity}` : ""}`)), el("div", { class: "prc" }, bigPrice(c.price), el("span", {}, "Cardmarket price for one"))].filter(Boolean) : [el("div", { class: "nothing" }, "Once you have cards, you see one of them here.")]));
  if (!c) try { c = look.card = (await ask("cards")).rows[0] ?? null; } catch {}
  if (mine === page && wide.matches) { fill(); main.append(pan); main.classList.add("haspan"); }
  return { card: c, fill };
}
let wasThere = false; // the groups were already open under Settings
async function mePage(mine, id, more) {
  const mineToSee = Object.entries(GROUPS).filter(([, g]) => !g.owner || state.person.owner), found = mineToSee.find(([g]) => g === id), [now, group] = found ?? mineToSee[0];
  const rail = document.querySelector(".rail [data-jump]"); rail.hidden = false; main.className = "settings";
  rail.replaceChildren(el("ul", { class: "groups", "aria-label": "Groups of settings" }, mineToSee.map(([g, { name, icon }]) => el("li", {}, el("a", { href: `#me/${g}`, "aria-current": g === now && "page" }, ico(icon), el("span", {}, name))))));
  const mark = rail.querySelector("[aria-current]"); if (wasThere) motion.mark("group", mark); else { motion.mark("group", null); motion.open(rail.querySelector("ul")); motion.mark("group", mark); } wasThere = true;
  if (small.matches && !found) // a phone starts with the list of groups
    return main.replaceChildren(el("div", { class: "left" }, topOf("Settings", el("p", {}, "Pick what you want to change.")), el("nav", { class: "box list", "aria-label": "Groups of settings" }, mineToSee.map(([g, { name, icon, about }]) => el("a", { href: `#me/${g}` }, ico(icon), el("b", {}, name), " ", el("span", {}, about), ico("next")))), el("button", { class: "btn leave", type: "button", onclick: logOut }, ico("logout"), `Log out ${state.person.name}`)));
  document.title = `${group.name}, Settings, Deckbeard`; document.body.classList.toggle("bare", now === "about");
  const box = el("div", { class: "sets" });
  main.replaceChildren(el("div", { class: "left scrolls" }, el("div", { class: "backs small" }, wayBack("Settings", () => cameFrom === "#me" ? history.back() : location.hash = "#me")), el("header", { class: "head" }, el("div", { class: "cap" }, "Settings"), el("h1", {}, group.name), el("p", {}, `${group.about}.${group.quick ? ` ${QUICK}` : ""}`)), box));
  try { await group.draw(box, mine, more); } catch (error) { if (mine === page) box.append(el("p", { class: "wrong", role: "alert" }, error.message)); }
}
for (const size of [small, wide]) size.addEventListener("change", () => { if (main.classList.contains("settings") && !main.querySelector("input[type=password]:not(:placeholder-shown)")) show(); });
async function generalGroup(box, mine) {
  const me = state.person, names = new Intl.DisplayNames("en", { type: "currency" }); let seen;
  const money = choose(Object.fromEntries(Object.keys({ DKK: 1, ...state.rate }).sort().map((c) => [c, `${names.of(c)} (${c})`])), me.currency, saved("currency", () => money, () => seen?.fill()));
  const views = choose({ pictures: "Pictures", list: "List" }, kept("view", "pictures"), () => { keep("view", views.value); flash("Saved"); });
  const orders = choose({ ...ORDERS, ...(!(me.order in ORDERS) && { [me.order]: "Your own order" }) }, me.order, saved("order", () => orders, () => { look.part = null; look.top = 0; }));
  const size = Number(kept("size", "1")) || 1, near = size < .9 ? "0.75" : size > 1.15 ? "1.4" : "1", sizes = choose({ "0.75": "Smaller", 1: "Normal", "1.4": "Bigger" }, near, () => { keep("size", sizes.value); flash("Saved"); });
  const amounts = choose({ "": "Show it", yes: "Hide it" }, kept("hidden", ""), () => { keep("hidden", amounts.value); flash("Saved"); });
  const sets = choose({ code: "Short code, such as M19", name: "Full name, such as Core Set 2019" }, me.sets, saved("sets", () => sets, () => seen?.fill()));
  const line = choose({ yes: "Show it", no: "Hide it" }, kept("from", "yes"), () => { keep("from", line.value); if (line.value === "no") { usual.from = ""; usual.paid = ""; } flash("Saved"); });
  box.append(section(null, setting("Show prices in", "Prices come from Cardmarket in euros, and are changed with today's rate.", money), setting("My cards open as", "This device remembers it.", views), setting("Order of My cards", "You can make your own order on My cards.", orders), setting("Size of the cards", "You can also change it on the page with the cards. This device remembers it.", sizes), setting("What your cards are worth together", "Hide it when you show your screen to someone. The price of one card stays. This device remembers it.", amounts), setting("Show sets as", small.matches ? "The full name takes more room." : "Hold the mouse over a short code to see the full name.", sets), setting("Where new cards are from", "The line on Add cards for a booster, a box or a price. This device remembers it.", line)));
  box.append(section(null, cardList(mine)), ...programRows());
  seen = await example(mine, "This is how a card shows");
}
/** Only inside the PC program: its version, updates, betas and the server. It tells us its version, and does the rest itself. */
function programRows() {
  const version = window.deckbeardProgram;
  if (!version) return [];
  if (version === true) return [section("The PC program", settings("tops", "There is a newer one", "Choose Server and updates in the small menu at the top of the window, and then Check for updates. After that you find all of this here."))]; // before 0.1.2
  const betas = el("input", { type: "checkbox", class: "tick", checked: window.deckbeardBeta, onclick(e) { e.preventDefault(); askProgram("beta"); } });
  const flip = setting("Get beta versions", "They come out early, so you can help test what's new. They can have mistakes. This is only for the PC program.", betas); flip.classList.add("flip");
  const now = () => { if (betas.isConnected) betas.checked = window.deckbeardBeta; else removeEventListener("deckbeard-program", now); }; addEventListener("deckbeard-program", () => setTimeout(now));
  return [section("The PC program", settings("", bothVersions()[0], "It looks for a new version by itself, and tells you at the bottom of the window.", lookForUpdate()), flip,
    settings("", bothVersions()[1], `You are on ${location.host}. ${whoIsBehind()}`.trim(), el("button", { class: "btn", type: "button", onclick: () => askProgram("server") }, "Change server")))];
}
/** How old the list of all Magic cards is, and a button that gets the newest one. */
function cardList(mine) {
  const about = el("p", { class: "hint" }), said = el("p", { class: "said", role: "status" }), b = el("button", { class: "btn", type: "button", onclick: () => get() }, "Get the newest list");
  const row = settings("tops", "Magic cards and prices", "", b); row.querySelector(".hint").replaceWith(about); row.firstElementChild.append(said);
  const show = (now) => {
    const day = now.updated && new Date(`${now.updated.day}T12:00:00`).toLocaleDateString("en-GB", { dateStyle: "long" });
    about.textContent = `${now.updated ? `Last updated ${day} at ${now.updated.time}, with ${now.count.toLocaleString("en-GB")} cards.` : "The list isn't there yet."} Deckbeard looks for a newer one every day.`;
    b.setAttribute("aria-disabled", String(!!now.busy)); b.textContent = now.busy ? "One moment…" : "Get the newest list";
  };
  const wait = async (now, tell) => {
    while (now.busy) {
      said.textContent = now.busy === "getting" ? "Getting the newest list. This takes a minute or two, and you can go on meanwhile." : "Looking for a newer list…";
      await new Promise((r) => setTimeout(r, 1000)); if (mine !== page) return; now = await ask("list"); show(now); tell = true;
    }
    if (tell) said.textContent = { new: "You have the newest list now.", same: `You already have the newest list. Checked at ${now.looked}.`, failed: `${now.updated ? "The newest list couldn't be downloaded. The one you have still works." : "The list couldn't be downloaded."} Try again in ten minutes.` }[now.found] ?? "";
  };
  const go = async (now, tell) => { show(now); try { await wait(now, tell); } catch (error) { said.textContent = error.message; b.setAttribute("aria-disabled", "false"); b.textContent = "Get the newest list"; } };
  const get = async () => { if (b.getAttribute("aria-disabled") === "true") return; b.setAttribute("aria-disabled", "true"); try { await go(await ask("list", {}), true); } catch (error) { said.textContent = error.message; b.setAttribute("aria-disabled", "false"); } };
  ask("list").then((now) => go(now, false), (error) => { said.textContent = error.message; }); return row;
}
/** Movement on or off. This device remembers it. */
function moving() {
  const box = el("input", { type: "checkbox", class: "tick", "aria-label": "Animations", checked: kept("motion", "yes") === "yes", onchange() { keep("motion", box.checked ? "yes" : "no"); motion.want(box.checked); flash("Saved"); } });
  const row = setting("Animations", "A card glides to its place when you pick or add it, and foil cards catch the light. They are also off when your computer or phone is set to show less movement. This device remembers it.", box); row.classList.add("flip"); return row;
}
async function themeGroup(box, mine) {
  const sw = el("div", { class: "sw" }), draw = (c) => sw.replaceChildren(...colorChoices((input, id, text) => el("label", {}, input, el("span", { class: `ch t-${id}` }, c && picture(c.printing, "", c.picture)), text)));
  const place = (id, text, parts) => el("label", {}, el("input", { type: "radio", name: "place", value: id, checked: state.person.show === id, async onchange() {
    try { state.person.show = (await ask("show", { show: id })).show; flash("Saved"); } catch (error) { for (const r of lay.querySelectorAll("input")) r.checked = r.value === state.person.show; flash(error.message, true); } } }), el("span", { class: `ch dg ${id}`, "aria-hidden": "true" }, parts), text);
  const few = (n) => Array.from({ length: n }, () => el("i")), lay = el("div", { class: "lay" }, place("side", "On the right", [...few(8), el("i", { class: "hot" })]), place("row", "Under the row", [...few(5), el("i", { class: "hot" }), ...few(5)]));
  draw(look.card);
  box.append(section(null, settings("full", "Color behind the big card", "Card color follows the card you pick. You can also change it with the small palette in the corner of the big card.", sw), settings("places", "Show the picked card", "On the right of your cards, or in a wide strip under the row it's in.", lay), moving()));
  const had = look.card, { card } = await example(mine, "You see it here straight away"); if (card && !had && mine === page) draw(card);
}
/** For a friend who lost their phone. Asks once more, in the same place. */
function sureButton(text, label, sure, work) {
  const calm = () => { delete b.dataset.sure; b.textContent = text; b.setAttribute("aria-label", label); };
  const b = el("button", { class: "btn", type: "button", onblur: calm, async onclick() {
    if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = sure; b.setAttribute("aria-label", sure); return; }
    try { await work(b); } catch (error) { b.textContent = error.message; b.setAttribute("aria-label", error.message); }
  } });
  calm(); return b;
}
/** What the owner can do for a friend: a new password, and a lost phone. */
function helpFriend(p, done) {
  const given = el("div", { class: "given", role: "status" });
  return [sureButton("Reset password", `Reset password for ${p.name}`, `Yes, reset it for ${p.name}`, async (b) => {
    const { code } = await ask("people/reset", { id: p.id }); b.blur();
    given.replaceChildren(el("p", {}, `Send this code to ${p.name}. On the login page, they click "I forgot my password", type it, and choose a new password.`), el("div", { class: "key" }, el("code", {}, code), copyButton(code)), el("p", {}, "It works once, for 24 hours. You only see it now. Until they use it, the old password still works."));
  }), p.twostep && sureButton("Turn off 2FA", `Turn off 2FA for ${p.name}`, `Yes, turn it off for ${p.name}`, async () => { await ask("2fa/reset", { id: p.id }); flash(`Two-step login is off for ${p.name}`); await done(); }), given];
}
/** Your own two-step login: off, on, and everything you can do with it. Says how it is now. */
async function twoStep(box) {
  const now = await ask("2fa"), again = () => { state.person.twostep = !now.on; return twoStep(box); }, place = el("div", { class: "setup", hidden: true }), acts = el("div", { class: "acts" });
  // Only this one thing on the page meanwhile. A password manager then also knows which box you mean.
  const alone = (on) => { for (const e of box.parentElement?.children ?? []) e.classList.toggle("away", on && e !== box); }; alone(false);
  const open = (draw) => { alone(true); place.hidden = false; acts.replaceChildren(shut); draw(); }, shut = el("button", { class: "btn cancel", type: "button", onclick: () => twoStep(box) }, "Cancel");
  const code = digitBox(), pass = password("current-password");
  if (!now.on) acts.append(el("button", { class: "btn", type: "button", onclick: () => open(() => setUp(place, again)) }, "Turn it on"));
  else {
    acts.append(el("button", { class: "btn", type: "button", onclick: () => open(() => { const f = form("Make new codes", [field("Code from the app", code)], async () => { const { codes } = await ask("2fa/codes", { code: code.value }); backupCodes(place, codes, () => twoStep(box)); }); place.replaceChildren(f); code.focus(); }) }, "New backup codes"));
    if (!now.must) acts.append(el("button", { class: "btn", type: "button", onclick: () => open(() => { const f = form("Turn it off", [field("Your password", pass), field("Code from the app, or a backup code", Object.assign(code, { inputMode: "text", maxLength: 20, title: "" }))], async () => { await ask("2fa/off", { password: pass.value, code: code.value }); flash("Two-step login is off"); await again(); }); code.removeAttribute("pattern"); place.replaceChildren(f); pass.focus(); }) }, "Turn it off"));
  }
  const row = settings("", "Two-step login (2FA)", now.on ? `${many(now.left, "backup code", "backup codes")} left.${now.must ? " You have to use it here." : ""}` : "After your password you also type 6 digits from an app on your phone. Then a stolen password isn't enough to get in. Your other devices have to log in again after you turn it on.", acts);
  if (now.on) row.querySelector("b").append(el("em", { class: "on" }, "On"));
  box.replaceChildren(row, place); box.dispatchEvent(new CustomEvent("two", { detail: now }));
  return now;
}
/** Your own login, and for the owner also everyone else's. */
async function accountsGroup(box) {
  const me = state.person, old = password("current-password"), fresh = password("new-password"), done = el("p", { class: "said", role: "status" }); old.placeholder = fresh.placeholder = " ";
  const change = form("Use this password", [field("Old password", old), field("New password", fresh)], async () => { done.textContent = ""; await ask("password", { id: me.id, old: old.value, password: fresh.value }); change.reset(); done.textContent = "Your password is changed. Your other devices have to log in again."; });
  change.append(done); change.querySelector(".btn").classList.remove("p");
  const two = el("section", { class: "box" }), shown = twoStep(two);
  box.append(section(null, settings("tops", "Change my password", "At least 6 characters. Longer is safer, such as a short sentence.", change)), two);
  const notes = ["When you change your password or turn on two-step login, your other devices have to log in again.", "Forgot your password? Whoever runs the server can make a code for you, and you choose a new one.", "Everyone has their own cards. Nobody can see or change yours."];
  if (!me.owner) { goodToKnow(box, ...notes); return shown; }
  const people = el("ul"), name = nameBox(), pass = password("new-password"); Object.assign(name, { autocomplete: "off", name: "friend", id: `friend-${++ids}` }); pass.placeholder = " ";
  /** Who has to use two-step login, for each person. */
  const mustUse = (p) => {
    const mine = p.id === me.id, tick = el("input", { type: "checkbox", class: "tick", checked: p.must, disabled: mine && !p.twostep, async onchange() { try { await ask("2fa/must", { id: p.id, on: tick.checked }); flash("Saved"); if (mine) twoStep(two); else fillPeople(); } catch (error) { tick.checked = !tick.checked; flash(error.message, true); } } });
    return el("label", { class: "check musts" }, tick, mine ? "You must use two-step login" : `${p.name} must use two-step login`, !p.twostep && el("span", {}, mine ? "Turn on your own first" : p.must ? "Not set up yet. It's asked at the next visit" : ""));
  };
  const fillPeople = async () => people.replaceChildren(...(await ask("people")).map((p) => el("li", { class: "person" }, el("i", { "aria-hidden": "true" }, [...p.name][0].toUpperCase()), el("div", {}, el("b", {}, p.name), p.id === state.person.id && el("span", {}, "That's you")), el("em", {}, p.owner ? "Owner" : "Friend"), p.twostep ? el("em", { class: "on" }, "2FA is on") : false, !p.owner && helpFriend(p, fillPeople), mustUse(p))));
  const newMust = el("input", { type: "checkbox", class: "tick" });
  const friend = form("Add a friend", [el("div", { class: "pair" }, field("Their name", name), field("Their first password", pass)), el("p", { class: "hint" }, "At least 6 characters. They can change it after they log in."), el("label", { class: "check" }, newMust, "Must use two-step login")], async () => {
    const who = { name: name.value.trim(), password: pass.value, must: newMust.checked }; await ask("people", who); friend.reset(); newMust.checked = all.checked; await fillPeople(); tellFriend(who);
  }, "plus"), sent = el("div", { class: "given tosend", role: "status" });
  /** What to send to a new friend, ready to copy. */
  const tellFriend = (who) => {
    const home = /^(localhost|\[.*\]|[^.]+|(10|127|192\.168|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\..*|.*\.(local|lan|home|home\.arpa))$/.test(location.hostname), text = `Here is your login for Deckbeard, where you can keep track of your Magic cards.\n\nOpen: ${location.origin}\nName: ${who.name}\nPassword: ${who.password}\n\nYou can choose your own password under Settings, Accounts.`;
    sent.replaceChildren(el("h3", {}, `${who.name} can log in now. Send them this:`), el("pre", {}, text), el("div", { class: "acts" }, copyButton(text)), el("p", { class: "hint" }, home ? "This address only works in your own home. Does your friend live somewhere else? Then open Deckbeard from outside first, with the address you made for it, and send that one." : "You only see the password now."));
    sent.scrollIntoView({ block: "nearest" });
  };
  const all = el("input", { type: "checkbox", class: "tick", async onchange() {
    try { await ask("2fa/new", { on: all.checked }); newMust.checked = all.checked; flash("Saved"); } catch (error) { all.checked = !all.checked; wrong.textContent = error.message; } } }), wrong = el("p", { class: "wrong", role: "alert" });
  const rule = setting("New logins must use two-step login", "The switch a new friend starts with. You can change it for each person.", all), ready = (now) => { all.checked = newMust.checked = now.fresh; };
  two.addEventListener("two", (e) => { ready(e.detail); fillPeople().catch(() => {}); });
  rule.classList.add("flip"); ready(await shown);
  box.append(section("People", people, rule, wrong), section("Add a friend", friend, sent));
  goodToKnow(box, ...notes);
  await fillPeople();
}
async function serverGroup(box, mine) {
  const s = await ask("space"), size = (b) => b >= 1073741824 ? `${(b / 1073741824).toLocaleString("da-DK", { maximumFractionDigits: 2 })} GB` : `${round.format(Math.ceil(b / 1048576))} MB`;
  if (mine !== page) return;
  const parts = [["list", "List of all Magic cards", s.list], ["pics", `Card pictures (${round.format(s.count)})`, s.pictures], ["copies", "Backups", s.backups], ["rest", "Everything else", s.rest]];
  const bar = el("div", { class: "meter", role: "meter", "aria-label": "Space used", "aria-valuemin": "0", "aria-valuemax": String(s.limit), "aria-valuenow": String(s.all), "aria-valuetext": `${size(s.all)} of ${size(s.limit)}` }, parts.filter(([, , b]) => b > 0).map(([id, , b]) => { const u = el("i", { class: id }); u.style.setProperty("width", `${b / s.limit * 100}%`); return u; }));
  box.append(section("Space used", el("p", { class: "total" }, size(s.all), " ", el("small", {}, `of at most ${size(s.limit)} used`)), bar, el("ul", {}, parts.map(([id, text, b]) => el("li", { class: "row" }, el("span", {}, el("i", { class: `dot ${id}`, "aria-hidden": "true" }), text), el("b", {}, size(b)))))));
  const beta = /-beta/.test(state.version);
  box.append(section("Version", settings("full", `This server runs ${plainVersion(state.version)}, ${beta ? "a beta" : "the normal version"}`, beta
    ? "A beta comes out early, so you can help test what's new. To go back to the normal version on Unraid: click Deckbeard under Docker, choose Edit, change beta at the end of Repository to latest, and click Apply. Best to wait until the normal version is as new as your beta."
    : "On Unraid, a new version shows up under Docker. Want to help test? Put a second Deckbeard next to this one, only for betas, with its own cards. Then this one always keeps working.", el("p", {}, el("a", { class: "link", href: "#me/help/betas" }, "How betas work")))));
  goodToKnow(box, "Your own cards aren't in here. They are in your collection folder.", "This only counts what makes Deckbeard quick, such as card pictures you have looked at, and extra copies of your collection.");
}
/** The same links as on the login page, with a line about each. */
function aboutGroup(box) {
  const [load, wrong, help, made] = foot.querySelectorAll("a"), tile = (a, icon, text, away = true) => { const link = a.cloneNode(); link.append(ico(icon), el("b", {}, a.textContent), el("span", {}, text), away && ico("out") || ""); return link; };
  const ours = tile(help, "help", "How things work, in plain words", false); ours.href = "#me/help";
  box.append(el("section", { class: "box brand" }, el("img", { src: "wizard.webp", alt: "", width: 1000, height: 1223 }), el("div", {}, el("h2", {}, "Deckbeard"), el("p", {}, "All your Magic cards in one place."), mixed() ? [bothVersions().map((t) => el("span", { class: "tagged" }, t)), whoIsBehind() && el("div", { class: "note" }, el("p", {}, whoIsBehind()), whoIsBehind().startsWith("This program") && lookForUpdate())] : el("span", { class: "tagged" }, foot.querySelector("span").textContent))),
    el("nav", { class: "tiles", "aria-label": "About Deckbeard" }, !program && tile(load, "download", "For Windows 10 and 11", false), ours, tile(wrong, "tell", "A short form on GitHub, needs a free account"), tile(made, "github", "All the code is on GitHub, free and open")));
}

// What's new. Short here, and all of it on GitHub.
const fullLog = (version) => el("a", { class: "link", href: `https://github.com/gettic/deckbeard/releases/tag/v${version}`, target: "_blank", rel: "noopener noreferrer" }, "Read the full log on GitHub", ico("out"));
/** **Bold** words, and nothing else. */
const withBold = (text) => text.split(/\*\*(.+?)\*\*/).map((t, i) => i % 2 ? el("b", {}, t) : t);
const KINDS = [["new", "New"], ["better", "Better"], ["fixed", "Fixed"]], forHere = (t) => t.only !== (phone ? "pc" : "phone"), points = (list) => el("ul", { class: "news" }, list.map((t) => el("li", {}, withBold(t.text))));
const newsOf = (u) => KINDS.map(([k, name]) => [name, u[k].filter(forHere)]).filter(([, list]) => list.length).map(([name, list]) => [el("h3", {}, name), points(list)]);
/** The five best things of a version. An older version doesn't say which those are, so then it's the first five. */
const bestOf = (u) => { const all = KINDS.flatMap(([k]) => u[k]).filter(forHere), best = all.filter((t) => t.top).sort((a, b) => a.top - b.top); return (best.length ? best : all).slice(0, 5); };
/** Once after an update, for each person: the best of the newest version. The rest is under Settings. */
async function whatsNew(all) {
  ask("news", {}).catch(() => {});
  const u = all[0], more = await ontop(`What's new in ${plainVersion(u.version)}`, (done) => el("div", { class: "whatsnew" }, el("p", { class: "hint" }, u.line), points(bestOf(u)),
    el("div", { class: "acts" }, el("button", { class: "btn p", type: "button", onclick: () => done() }, "Close"), el("button", { class: "btn", type: "button", onclick: () => done(true) }, "See everything"))));
  if (more) location.hash = "#me/news";
}
async function newsGroup(box, mine) {
  const all = await ask("news"); if (mine !== page) return;
  box.classList.add("tall"); box.append(...all.map((u) => el("section", { class: "box whatsnew" }, el("h2", {}, plainVersion(u.version), " ", el("small", {}, dayOf(u.day))), el("p", { class: "hint" }, u.line), newsOf(u), el("p", {}, fullLog(u.version)))));
}

// Help. Everyday questions, in plain words. "owner" is only for who runs the server, and "door" is also there before you log in.
const HELP = [
  ["Your cards", [
    ["add", "How do I add a card?", "Press Add cards and type a part of the name. Pick the picture that looks like your card, and press Add to collection. Opened a booster? Type the set first, and then only the numbers."],
    ["version", "Which version do I have?", "Look at the bottom left of your card. Newer cards have a short set code and a number there, such as FDN 125. Older cards only have a small symbol on the right, under the picture. Did you pick the wrong one? Open the card and choose Wrong version?"],
    ["condition", "What do Near mint and Played mean?", "How worn a card is. Near mint looks new. Excellent and Good have small marks. Light played, Played and Poor are clearly worn. Deckbeard always shows the price of a card that's like new, so a worn one is worth less."],
    ["price", "Where do the prices come from?", "From Cardmarket, where people in Europe buy and sell cards. They change every day. It's about what one card is sold for, and not what a shop gives you for it."],
    ["paid", "How do I see what I've won or lost?", "Press Won or lost. It compares what you paid with what your cards are worth today. Say what you paid when you add a card, with the line that starts with From. Don't know it? Then the card counts from its price on the day you added it."],
    ["order", "How do I change the order?", "On My cards, press Order. On a phone it's the round button with the two arrows. With Make your own you choose up to three steps."],
  ]],
  ["Logging in", [
    ["forgot", "I forgot my password", "Ask the person who gave you your login for a code. On the login page, press I forgot my password, type the code, and choose a new password.", { door: true }],
    ["app", "I lost the phone with my 6 digits", "Use one of the backup codes you saved: press I don't have my phone when it asks for the digits. No codes either? The person who gave you your login can turn two-step login off for you.", { door: true }],
    ["where", "Which address do I need?", "The one from the person who gave you your login. Open it in your browser, and save it as a bookmark. On a phone, choose Add to home screen in the browser's menu, and Deckbeard gets its own icon.", { door: true }],
    ["safe", "Can others see my cards?", "No. Everyone has their own cards, and nobody can see or change yours on these pages. Whoever runs the server has the files it's all saved in."],
  ]],
  ["Running the server", [
    ["must", "Who has to use two-step login?", "You choose that for each person, under Settings, Accounts. Who has to use it sets it up at the next visit, and can't turn it off. Everyone else can still turn it on themselves.", { owner: true }],
    ["friend", "How do I let a friend in?", "Go to Settings, Accounts, and fill in a name and a first password under Add a friend. Then you get a message you can send them.", { owner: true }],
    ["backups", "Is there a backup?", "Yes, a copy of everyone's cards every day, in your collection folder and on the fast drive. To put one back on Unraid, open Deckbeard's Console and type: deckbeard use-backup", { owner: true }],
    ["update", "How do I update the server?", "On Unraid, go to Docker and press Check for updates, and then apply the update for Deckbeard. Your cards stay, and it makes a copy first.", { owner: true }],
    ["betas", "How do betas work?", "A beta comes out before the real version, so you can help test it, and it can have mistakes. The safe way is a second Deckbeard next to this one, only for betas, with its own cards. The guide on GitHub shows how, step by step. In the PC program, turn on Get beta versions under Settings, General.", { owner: true }],
  ]],
];
const GUIDE = "https://github.com/gettic/deckbeard/wiki";
function helpGroup(box, mine, open) {
  const inside = !!state.person && !state.trouble;
  for (const [title, list] of HELP) {
    const some = list.filter(([, , , o]) => inside ? !o?.owner || state.person.owner : o?.door); if (!some.length) continue;
    box.append(el("section", { class: "box asks" }, el("h2", {}, title), some.map(([id, q, a]) => el("details", { open: id === open }, el("summary", {}, q), el("p", {}, a)))));
  }
  const wrong = foot.querySelectorAll("a")[1].cloneNode(true); wrong.className = "btn"; wrong.append(ico("out"));
  if (inside) box.append(section("Not in here?", el("p", { class: "hint" }, "The whole guide, with pictures, and the form for when something is wrong are on GitHub. They open in your browser."), el("div", { class: "acts" }, el("a", { class: "btn", href: GUIDE, target: "_blank", rel: "noopener noreferrer" }, "The whole guide", ico("out")), wrong)));
  const at = box.querySelector("details[open]"); if (at) { at.scrollIntoView({ block: "center" }); at.firstChild.focus({ preventScroll: true }); }
}
/** Before you log in there is only help with that. */
function helpPage() { const box = el("div", { class: "asked" }); helpGroup(box); door("Help", box, wayBack("Back", () => { location.hash = "#cards"; })); }

let outside = null, back = null;
addEventListener("pointerdown", (e) => outside?.(e));
document.querySelector("[data-out]").addEventListener("click", logOut);
if (history.state?.layer) history.replaceState(null, ""); // after a reload nothing is open
addEventListener("popstate", wentBack);
// The mouse's own button for back. A browser does this by itself, the PC program doesn't always.
if (program) addEventListener("mouseup", (e) => { if (e.button === 3) { e.preventDefault(); history.back(); } });
// "Cards" in the menu always shows all your cards. Only the way back from a card goes to what you were looking at.
document.addEventListener("click", (e) => { if (e.target.closest("nav a[href='#cards'], .rail a[href='#cards']") && !e.ctrlKey && !e.metaKey && (look.part != null || look.q)) { Object.assign(look, { q: "", part: null, top: 0 }); if (location.hash === "#cards" || !location.hash) { e.preventDefault(); show(); } } });
function show() {
  if (mixed()) foot.querySelector("span").textContent = bothVersions().join(" · ");
  if (/-beta/.test(state.version)) document.documentElement.dataset.beta = ""; // so nobody mixes it up with the normal one
  const mine = ++page, [where, id, more] = location.hash.slice(1).split("/"), inside = !!state.person && !state.trouble;
  if (where !== "me") wasThere = false;
  outside = back = null; document.querySelector(".foot").inert = false; document.querySelector(".rail [data-jump]").replaceChildren();
  for (const e of document.querySelectorAll("[data-in]")) e.hidden = !inside;
  if (inside) { const own = document.querySelector("[data-name]"); own.title = `Your account, ${state.person.name}`; own.replaceChildren(el("span", {}, state.person.name)); }
  const now = ["add", "me", "card", "money"].includes(where) && (where !== "card" || id) ? where : "cards";
  for (const a of document.querySelectorAll(".rail a:not(.logo), .foot a")) a.hash === `#${now === "card" ? "cards" : now}` ? a.setAttribute("aria-current", now === "me" ? "true" : "page") : a.removeAttribute("aria-current");
  document.title = `${{ cards: "My cards", card: "One card", add: "Add cards", me: "Settings", money: "Won or lost" }[inside ? now : ""] ?? "Log in"}, Deckbeard`;
  if (!inside && where === "help") return helpPage();
  if (state.trouble) return troublePage(state.trouble);
  if (state.first) return firstPage();
  if (!state.person) return where === "forgot" ? forgotPage() : loginPage();
  if (state.person.must) { for (const e of document.querySelectorAll("[data-in]")) e.hidden = true; document.title = "Two-step login, Deckbeard"; return mustPage(); }
  typed = null; document.body.className = ""; foot.remove();
  motion.mark("menu", document.querySelector(".rail .to[aria-current]"));
  ({ cards: cardsPage, card: cardPage, add: addPage, me: mePage, money: moneyPage })[now](mine, id, more);
  if (state.news && now !== "add") { const news = state.news; state.news = null; setTimeout(() => { if (mine === page) whatsNew(news); else state.news ??= news; }, 400); }
}
/** A window that gets narrow or wide, or a tablet you turn, gets the other look right away. What you typed on Add cards stays. Settings does this itself. */
let turning = 0;
function turned() {
  clearTimeout(turning); if (!state.person || state.person.must || main.classList.contains("settings")) return;
  turning = setTimeout(() => {
    if (document.querySelector("dialog[open]") || document.activeElement?.matches("input:not([type=search]), textarea") && !main.classList.contains("adding")) return turned(); // first finish what you're doing
    if (layers.length) { history.go(-layers.length); return turned(); } // the big card at the bottom of a phone
    const was = main.classList.contains("adding") && [...main.querySelectorAll(".names input")].map((i) => i.value); show();
    if (was && was.some((v) => v.trim())) { const [name, set] = main.querySelectorAll(".names input"); name.value = was[0]; set.value = was[1]; name.dispatchEvent(new Event("input", { bubbles: true })); name.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); }
  }, 250);
}
small.addEventListener("change", turned);
let cameFrom = ""; // the page before this one
addEventListener("hashchange", (e) => { if (location.hash === "#main") return; cameFrom = new URL(e.oldURL).hash || "#cards"; scrollTo(0, 0); show(); if (!main.contains(document.activeElement)) main.focus({ preventScroll: true }); });
// Cards, pictures and links stay in the page: you can't drag them out like a file, and a file you drop here doesn't open instead of Deckbeard.
addEventListener("dragstart", (e) => { if (e.target.closest?.("img, a")) e.preventDefault(); });
for (const kind of ["dragover", "drop"]) addEventListener(kind, (e) => { if (e.target.matches?.("input, textarea")) return; e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = "none"; });
if (program) {
  // A program has no menu with "Save page as", and no page to print. Copy and paste stay, and so do making everything bigger and going back.
  addEventListener("contextmenu", (e) => { if (!e.target.closest?.("input, textarea, code") && !String(getSelection())) e.preventDefault(); });
  addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase(), ctrl = e.ctrlKey && !e.altKey;
    if (ctrl && key === "f" || key === "f3") { e.preventDefault(); const find = [...document.querySelectorAll("dialog[open] input[type=search], main input[type=search]")].find((i) => i.checkVisibility()); find?.focus(); find?.select(); }
    else if (key === "f5" || ctrl && key === "r") { e.preventDefault(); if (!e.repeat && !layers.length && !document.activeElement?.matches("input, textarea")) show(); } // the newest cards, without an empty page in between
    else if (key === "f7" || ctrl && ["p", "s", "u", "j", "g", "h", "o"].includes(key)) e.preventDefault();
  }, true);
}
/** The PC program couldn't open a link in your browser. Then you can do it yourself. */
addEventListener("deckbeard-link", (e) => { const to = String(e.detail); if (/^https?:/.test(to)) ontop("Your browser didn't open", (done) => el("div", { class: "no-link" }, el("p", {}, "Copy this address, and paste it in your browser:"), el("div", { class: "key" }, el("code", {}, to), copyButton(to)), el("button", { class: "btn p", type: "button", onclick: () => done() }, "Close"))); });
document.querySelector(".skip").addEventListener("click", (e) => { e.preventDefault(); main.focus(); });
async function start() {
  try { state = await ask("state"); seen = state.changes ?? 0; note = state.out ?? ""; show(); } catch (error) { door("Can't reach the server", el("p", {}, error.message), el("button", { class: "btn p", onclick: start }, "Try again")); }
}
/** Something can change on another device while this page is open: the first login is made, you're logged out, you add a card there, or the server gets a new version. */
async function lookAgain() {
  const was = state, door = (s) => s.trouble ? "trouble" : s.first ? `first ${s.code}` : s.person ? `in ${s.person.id} ${s.person.must}` : "login";
  let now; try { now = await ask("state?look"); } catch { return; } finally { checked = Date.now(); document.body.classList.remove("unsure"); }
  if (state !== was || !was.version && !was.trouble) return; // you did something in the meantime
  // Never while you're typing or have something open. Then it waits until you're done.
  const busy = look.open || layers.length || document.querySelector("dialog[open], .pan.full, main [aria-expanded=true]") || document.activeElement?.matches("input, textarea, select") && document.activeElement.value;
  if (now.version && was.version && now.version !== was.version) { if (!busy) location.reload(); return; }
  if (door(now) !== door(was)) {
    note = was.first && !now.first && !now.person ? "The first login has just been made, so this is now the normal login page. Log in with that name and password." : was.person && !now.person && !now.first ? now.out ?? OUT : "";
    state = now; seen = now.changes ?? 0; behind = false; return show();
  }
  if (now.changes > seen) behind = true;
  if (!behind || busy || !now.person) return;
  const showing = location.hash.slice(1).split("/")[0] || "cards"; state = now; seen = now.changes; behind = false;
  if (["cards", "card", "money"].includes(showing)) show();
}
// It also looks while the page is behind something else, so you don't come back to cards of someone who was logged out.
let checked = Date.now(); setInterval(lookAgain, 15000);
/** Was the page asleep for longer, such as on a phone? Then the cards wait for the answer, but never long. */
function comeBack() {
  if (document.hidden) return;
  if (state.person && Date.now() - checked > 60000) { document.body.classList.add("unsure"); setTimeout(() => document.body.classList.remove("unsure"), 1500); }
  lookAgain();
}
document.addEventListener("visibilitychange", comeBack); addEventListener("focus", comeBack);

motion.want(kept("motion", "yes") === "yes");
start();
