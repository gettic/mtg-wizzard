// What's new in each version. The texts are in news.json, and the release, the wiki and the PC program use the same ones.
// A point is a text, or { text, top, only }: top is its place among the five best, and only says who it's for (owner, pc or phone).
// Here it's the short version. What's under "tech" is only on GitHub, with everything else.
import { readFileSync } from "node:fs";

const ALL = JSON.parse(readFileSync(new URL("news.json", import.meta.url), "utf8"));
/** Every version this server knows, the newest first. A normal version doesn't tell about its betas, and a friend doesn't hear what only the owner can use. */
export function newsFor(version, person) {
  const mine = (list = []) => list.map((t) => t.text ? t : { text: t }).filter((t) => t.only !== "owner" || person.owner);
  return ALL.filter((u) => version.includes("-beta") || !u.version.includes("-")).map(({ tech, ...u }) => ({ ...u, new: mine(u.new), better: mine(u.better), fixed: mine(u.fixed) }));
}
/** What someone hasn't seen yet. Somebody from before this existed only gets the newest. */
export function unseen(version, person) {
  const all = newsFor(version, person), at = all.findIndex((u) => u.version === person.news);
  return at === 0 ? undefined : all.slice(0, at < 0 ? 1 : at);
}
/** Someone who is new here has nothing to catch up on. */
export const newestNews = (version) => newsFor(version, {})[0].version;
