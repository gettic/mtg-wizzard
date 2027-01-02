import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newestNews, newsFor, unseen } from "../app/news.js";

test("what's new: once after an update, and friends don't hear what only the owner can use", () => {
  const friend = { owner: false, news: "0.1.1" }, owner = { ...friend, owner: true }, all = newsFor("9.9.9", friend);
  assert.equal(newestNews("9.9.9"), all[0].version); assert.ok(newsFor("9.9.9", owner)[0].new.length > all[0].new.length);
  assert.ok(all.every((u) => !u.version.includes("-") && !("tech" in u) && [...u.new, ...u.better, ...u.fixed].every((t) => typeof t.text === "string" && t.only !== "owner")));
  assert.deepEqual(unseen("9.9.9", friend).map((u) => u.version), all.slice(0, all.findIndex((u) => u.version === "0.1.1")).map((u) => u.version));
  assert.equal(unseen("9.9.9", { ...friend, news: all[0].version }), undefined); assert.equal(unseen("9.9.9", { ...friend, news: null }).length, 1);
  // the newest version has five best things for everyone: the owner or a friend, on a PC or on a phone
  for (const [who, other] of [[friend, "pc"], [owner, "pc"], [friend, "phone"], [owner, "phone"]]) { const u = newsFor("9.9.9", who)[0]; assert.ok([...u.new, ...u.better, ...u.fixed].filter((t) => t.top && t.only !== other).length >= 5); }
  const config = JSON.parse(readFileSync(new URL("../../desktop/src-tauri/tauri.conf.json", import.meta.url), "utf8")).version;
  assert.ok(newsFor("0.0.0-beta", owner).some((u) => u.version === config || u.version === config.split("-")[0]) , `Write what's new in ${config}`);
});
