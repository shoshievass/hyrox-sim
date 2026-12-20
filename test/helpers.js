"use strict";
// Shared helpers: load the app in jsdom with the test hook enabled.
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");

const SRC = path.join(__dirname, "..", "src");
const HTML = fs.readFileSync(path.join(SRC, "index.html"), "utf8");

/**
 * Load the app.
 * @param {object} [opts]
 * @param {object} [opts.localStorage]  key -> string, seeded before the script runs
 * @param {number[]} [opts.random]      fixed sequence for Math.random (cycles)
 */
function load(opts = {}) {
  const dom = new JSDOM(HTML, {
    runScripts: "dangerously",
    pretendToBeVisual: true,
    url: "https://example.test/hyrox/",
    virtualConsole: new VirtualConsole(),
    beforeParse(w) {
      w.__HYROX_TEST__ = {};
      w.scrollTo = () => {};
      w.HTMLElement.prototype.scrollIntoView = () => {};
      for (const [k, v] of Object.entries(opts.localStorage || {})) w.localStorage.setItem(k, v);
      if (opts.random) { let i = 0; w.Math.random = () => opts.random[i++ % opts.random.length]; }
    },
  });
  const w = dom.window, d = w.document;
  const $ = (sel) => {
    const el = d.querySelector(sel);
    if (!el) throw new Error("Element not found: " + sel);
    return el;
  };
  return {
    w, d, $,
    api: w.__HYROX_TEST__.api,
    click: (sel) => $(sel).click(),
    check: (sel, on = true) => { const e = $(sel); e.checked = on; e.dispatchEvent(new w.Event("change", { bubbles: true })); },
    type: (sel, val) => { const e = $(sel); e.value = val; e.dispatchEvent(new w.Event("input", { bubbles: true })); },
    select: (sel, val) => { const e = $(sel); e.value = val; e.dispatchEvent(new w.Event("change", { bubbles: true })); },
    storage: () => ({ ...w.localStorage }),
    close: () => w.close(),
  };
}

/** Walk the wizard: name and save a gym, flag areas, choose a mode, build the plan. */
function setUpWorkout(t, { gym = "Stanford gym", equip = ["treadmill", "bike", "db", "barbell"], avoid = [], mode = "close" } = {}) {
  t.click('[data-act="new"]');
  t.type("#gymName", gym);
  equip.forEach((k) => t.check(`[data-equip="${k}"]`));
  t.click('[data-act="saveGym"]');
  t.click('[data-act="next"][data-to="avoid"]');
  avoid.forEach((k) => t.check(`[data-avoid="${k}"]`));
  t.click('[data-act="next"][data-to="format"]');
  t.check(`[data-mode="${mode}"]`);
  t.click('[data-act="next"][data-to="plan"]');
}

const plain = (o) => JSON.parse(JSON.stringify(o)); // values from the page's realm -> plain Node values
const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

module.exports = { load, setUpWorkout, plain, tick, SRC };
