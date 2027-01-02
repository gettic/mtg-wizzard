// What's new, from the one place where it's written: server/app/news.json. It stops when a version has no notes.
// node .github/notes.mjs line|release <version>, or node .github/notes.mjs wiki
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const near = (f) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), "utf8");
const all = JSON.parse(near("../server/app/news.json")), [what, version] = process.argv.slice(2);
const KINDS = [["new", "New"], ["better", "Better"], ["fixed", "Fixed"], ["tech", "Technical"]];
const called = (v) => v.replace(/-beta\.(\d+)$/, " beta $1");
const list = (u, title) => KINDS.filter(([k]) => u[k]?.length).map(([k, name]) => `${title(name)}\n\n${u[k].map((t) => `- ${t.text ?? t}${t.only === "owner" ? " *(for who runs the server)*" : ""}`).join("\n")}\n`).join("\n");
for (const u of all) if (!u.line || !u.day || !KINDS.some(([k]) => u[k]?.length)) throw new Error(`The notes of ${u.version} aren't finished`);
const day = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });
// "wiki 0.1.1" leaves out what's newer than that, for when it isn't out yet.
if (what === "wiki") console.log(`What changed in each version of Deckbeard, the newest first.\n\n${all.slice(version ? all.findIndex((u) => u.version === version) : 0).filter((u) => !u.version.includes("-")).map((u) => `## ${u.version}\n\n*${day(u.day)}.* ${u.line}\n\n${list({ ...u, tech: [] }, (n) => `**${n}**`)}\n[Read the full log](https://github.com/gettic/deckbeard/releases/tag/v${u.version})\n`).join("\n")}`.trimEnd());
else {
  // A beta without notes of its own gets those of the version it's for.
  const u = all.find((x) => x.version === version) ?? all.find((x) => x.version === version.split("-")[0]);
  if (!u) throw new Error(`Write what's new in ${version} first, in server/app/news.json`);
  console.log(what === "line" ? u.line : `${version.includes("-") ? "**This is a beta, to help us test.** It can have mistakes. Do you just want to use Deckbeard? Then take the newest normal version.\n\n" : ""}${u.line}\n\n${list(u, (n) => `## ${n}`)}\n${near("release-notes.md").replaceAll("@VERSION@", version).replaceAll("@CALLED@", called(version))}`);
}
