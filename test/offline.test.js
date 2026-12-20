"use strict";
// Static checks on the files that make the app installable and usable offline.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { SRC } = require("./helpers");

const read = (f) => fs.readFileSync(path.join(SRC, f), "utf8");

test("the manifest is valid and its icons exist", () => {
  const man = JSON.parse(read("manifest.webmanifest"));
  assert.equal(man.display, "standalone");
  assert.equal(man.start_url, "./");
  for (const icon of man.icons) assert.ok(fs.existsSync(path.join(SRC, icon.src)), icon.src);
});

test("the service worker caches every file the app needs", () => {
  const sw = read("sw.js");
  const list = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/,\s*]/, "]"));
  for (const f of list.filter((x) => x !== "./")) assert.ok(fs.existsSync(path.join(SRC, f)), f);
  const html = read("index.html");
  for (const ref of [...html.matchAll(/(?:href|src)="([^"#]+)"/g)].map((m) => m[1])) {
    assert.ok(list.includes("./" + ref), "not cached: " + ref);
  }
});

test("the service worker has a version name to bump on updates", () => {
  assert.match(read("sw.js"), /const CACHE = "hyrox-sim-v\d+";/);
});

test("index.html sets up the iPhone home-screen app", () => {
  const html = read("index.html");
  assert.match(html, /rel="apple-touch-icon"/);
  assert.match(html, /apple-mobile-web-app-capable/);
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /serviceWorker\.register\("sw\.js"\)/);
});

test("nothing references Claude or a remote server", () => {
  const all = ["index.html", "sw.js", "manifest.webmanifest"].map(read).join("\n");
  assert.doesNotMatch(all, /claude\.use|claude\.ai|anthropic|fonts\.googleapis|cdn\./i);
});
