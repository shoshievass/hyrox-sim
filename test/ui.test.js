"use strict";
// Integration tests that drive the real page through its buttons and inputs.
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, setUpWorkout, tick } = require("./helpers");

const stationTitle = (t, i) => t.d.querySelectorAll(".round")[i - 1].querySelectorAll(".title")[1].textContent;
const finishWorkout = (t) => { t.click('[data-act="start"]'); t.click('[data-act="askFinish"]'); t.click('[data-act="finish"]'); };

test("nothing in the page loads from another site", () => {
  const t = load();
  const external = [...t.d.querySelectorAll("[src],[href]")]
    .map((e) => e.getAttribute("src") || e.getAttribute("href"))
    .filter((u) => /^(https?:)?\/\//.test(u));
  assert.deepEqual(external, []);
  t.close();
});

test("the wizard builds an 8-round plan from the chosen equipment", () => {
  const t = load();
  setUpWorkout(t);
  assert.equal(t.d.querySelectorAll(".round").length, 8);
  assert.equal(stationTitle(t, 8), "50 dumbbell thrusters, 4 kg");
  t.close();
});

test("equipment groups have All and None shortcuts", () => {
  const t = load();
  t.click('[data-act="new"]');
  t.click('[data-act="groupAll"][data-g="2"]');
  assert.equal(t.$('[data-equip="legpress"]').checked, true);
  assert.equal(t.$('[data-equip="cable"]').checked, true);
  t.click('[data-act="groupNone"][data-g="2"]');
  assert.equal(t.$('[data-equip="legpress"]').checked, false);
  t.close();
});

test("flagging shoulders swaps out overhead wall-ball substitutes", () => {
  const t = load();
  setUpWorkout(t, { avoid: ["shoulder"] });
  assert.doesNotMatch(stationTitle(t, 8), /thruster|wall ball|press/);
  t.close();
});

test("the ‹ › buttons cycle through options and wrap around", () => {
  const t = load();
  setUpWorkout(t);
  const first = stationTitle(t, 2);
  const count = +t.$('[data-key="s2"]').parentElement.querySelector("span").textContent.split("/")[1];
  for (let i = 0; i < count; i++) t.click('[data-act="swap"][data-key="s2"][data-dir="1"]');
  assert.equal(stationTitle(t, 2), first);
  t.click('[data-act="swap"][data-key="s2"][data-dir="-1"]');
  assert.notEqual(stationTitle(t, 2), first);
  t.close();
});

test("Mix it up shows a Shuffle button that changes the stations", () => {
  const t = load();
  setUpWorkout(t, { mode: "mix", equip: ["treadmill", "bike", "db", "kb", "barbell", "cable", "legpress", "box", "bands"] });
  const before = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => stationTitle(t, i)).join("|");
  let changed = false;
  for (let i = 0; i < 5 && !changed; i++) {
    t.click('[data-act="shuffle"]');
    changed = [1, 2, 3, 4, 5, 6, 7, 8].map((j) => stationTitle(t, j)).join("|") !== before;
  }
  assert.ok(changed);
  t.close();
});

test("Closest to race has no Shuffle button", () => {
  const t = load();
  setUpWorkout(t);
  assert.equal(t.d.querySelector('[data-act="shuffle"]'), null);
  t.close();
});

test("going back and forward keeps swaps unless equipment, injuries or mode change", () => {
  const t = load();
  setUpWorkout(t);
  t.click('[data-act="swap"][data-key="s2"][data-dir="1"]');
  t.click('[data-act="swap"][data-key="s2"][data-dir="1"]'); // to goblet squats, which a knee flag demotes
  const swapped = stationTitle(t, 2);
  t.click('[data-act="next"][data-to="format"]');
  t.select("#div", "mp");
  t.click('[data-act="next"][data-to="plan"]');
  assert.equal(stationTitle(t, 2), swapped, "division change keeps picks");
  t.click('[data-act="next"][data-to="format"]');
  t.click('[data-act="next"][data-to="avoid"]');
  t.check('[data-avoid="knee"]');
  t.click('[data-act="next"][data-to="format"]');
  t.click('[data-act="next"][data-to="plan"]');
  assert.notEqual(stationTitle(t, 2), swapped, "new injury rebuilds the plan");
  t.close();
});

test("the plan screen has a way home", () => {
  const t = load();
  setUpWorkout(t);
  t.click('[data-act="toHome"]');
  assert.ok(t.d.querySelector('[data-act="resume"]'));
  t.close();
});

test("ticking items logs splits; unticking clears them", async () => {
  const t = load();
  setUpWorkout(t);
  t.click('[data-act="start"]');
  t.click('[data-act="clock"]');
  await tick(1100);
  t.check('[data-check="r1"]');
  assert.match(t.$("#sp-r1").textContent, /^0:0[1-9]$/);
  t.check('[data-check="r1"]', false);
  assert.equal(t.$("#sp-r1").textContent, "");
  t.close();
});

test("finishing saves the workout with its picks and shows Strava text", async () => {
  const t = load();
  setUpWorkout(t);
  t.click('[data-act="start"]');
  t.click('[data-act="clock"]');
  await tick(50);
  t.check('[data-check="r1"]');
  t.click('[data-act="askFinish"]');
  assert.match(t.$("#finishBox").textContent, /20 items unchecked/); // 3 warm-up + 16 race + 2 cooldown
  t.click('[data-act="finish"]');
  assert.match(t.$(".strava").value, /^HYROX simulation, half sim\nGym: Stanford gym/);
  const w = t.api.Store.list("workout")[0];
  assert.equal(w.picks.s8, "thruster");
  t.click('[data-act="toHome"]');
  assert.equal(t.d.querySelectorAll(".wk").length, 1);
  t.close();
});

test("saved gyms, injuries, mode and workouts survive a reload", () => {
  const t1 = load();
  setUpWorkout(t1, { avoid: ["knee"], mode: "mix" });
  finishWorkout(t1);
  t1.click('[data-act="toHome"]');
  const saved = t1.storage();
  t1.close();

  const t2 = load({ localStorage: saved });
  assert.equal(t2.d.querySelectorAll(".wk").length, 1);
  t2.click('[data-act="new"]');
  assert.equal(t2.$("#gymName").value, "Stanford gym");
  t2.click('[data-act="next"][data-to="avoid"]');
  assert.equal(t2.$('[data-avoid="knee"]').checked, true);
  t2.click('[data-act="next"][data-to="format"]');
  assert.equal(t2.$('[data-mode="mix"]').checked, true);
  t2.close();
});

test("an in-progress workout can be resumed after a reload", () => {
  const t1 = load();
  setUpWorkout(t1);
  t1.click('[data-act="start"]');
  t1.check('[data-check="w1"]');
  const saved = t1.storage();
  t1.close();
  const t2 = load({ localStorage: saved });
  t2.click('[data-act="resume"]');
  assert.equal(t2.$('[data-check="w1"]').checked, true);
  t2.close();
});

test("delete and discard ask for confirmation first", () => {
  const t = load();
  setUpWorkout(t);
  t.click('[data-act="toHome"]');
  t.click('[data-act="ask"][data-c="discard"]');
  t.click('[data-act="cancel"]');
  assert.ok(t.d.querySelector('[data-act="resume"]'));
  t.click('[data-act="ask"][data-c="discard"]');
  t.click('[data-act="discard"]');
  assert.ok(t.d.querySelector('[data-act="new"]'));
  t.click('[data-act="ask"][data-c^="g:"]');
  t.click('[data-act="delG"]');
  assert.match(t.d.body.textContent, /Gyms you save/);
  t.close();
});

test("export then import restores everything on a fresh phone", async () => {
  const t1 = load();
  setUpWorkout(t1);
  finishWorkout(t1);
  t1.click('[data-act="toHome"]');
  const json = t1.api.backupJSON();
  t1.close();

  const t2 = load();
  assert.equal(t2.d.querySelectorAll(".wk").length, 0);
  t2.api.importText(json);
  assert.match(t2.$(".confirm").textContent, /Import 1 workouts and 1 gyms plus your settings/);
  t2.click('[data-act="doImport"]');
  assert.equal(t2.d.querySelectorAll(".wk").length, 1);
  assert.match(t2.d.body.textContent, /Stanford gym/);
  t2.close();
});

test("importing a bad file shows an error and changes nothing", () => {
  const t = load();
  t.api.importText("{\"app\":\"something-else\"}");
  assert.match(t.$("#bkMsg").textContent, /isn’t a HYROX Sim backup/);
  assert.equal(t.d.querySelector('[data-act="doImport"]'), null);
  t.close();
});

test("export uses the share sheet when the phone supports sharing files", async () => {
  const t = load();
  let shared = null;
  t.w.navigator.canShare = () => true;
  t.w.navigator.share = async (data) => { shared = data; };
  t.click('[data-act="export"]');
  await tick();
  assert.equal(shared.files[0].name.startsWith("hyrox-sim-backup-"), true);
  assert.match(t.d.body.textContent, /Last backup: (?!never)/);
  t.close();
});

test("the home screen nudges for a backup once workouts exist", () => {
  const t = load();
  setUpWorkout(t);
  finishWorkout(t);
  t.click('[data-act="toHome"]');
  assert.ok(t.d.querySelector(".card .warn"), "backup warning shown");
  t.close();
});

test("the Copy button writes the Strava text to the clipboard", async () => {
  const t = load();
  setUpWorkout(t);
  finishWorkout(t);
  let copied = null;
  Object.defineProperty(t.w.navigator, "clipboard", { value: { writeText: async (s) => { copied = s; } }, configurable: true });
  t.click('[data-act="copy"]');
  await tick();
  assert.equal(copied, t.$(".strava").value);
  t.close();
});
