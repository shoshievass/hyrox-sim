"use strict";
// Unit tests for the pure planning, scaling, mixing, backup and Strava logic.
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, plain } = require("./helpers");

const app = load();
const A = app.api;
test.after(() => app.close());

const ALL_EQUIP = A.EQUIP.map((e) => e[0]);
const SLOTS = () => [A.RUN, ...A.STATIONS];
const setup = (over = {}) => {
  A.S.setup = { gymId: null, gymName: "", equip: [], avoid: [], notes: "", div: "wo", vol: "h", mode: "close", ...over };
};

test("n() rounds to a whole number with a floor of 1", () => {
  assert.equal(A.n(12.5), 13);
  assert.equal(A.n(0.2), 1);
});

test("m() rounds distances to the nearest 5 m with a floor of 5", () => {
  assert.equal(A.m(12.5), 15);
  assert.equal(A.m(250), 250);
  assert.equal(A.m(1), 5);
});

test("mins() and fmt() format times", () => {
  assert.equal(A.mins(1.25), "1:15");
  assert.equal(A.fmt(61000), "1:01");
  assert.equal(A.fmt(3723000), "1:02:03");
});

test("has() needs every group, and any one item within a group", () => {
  assert.equal(A.has(["airbike", "slamball"], [["bike", "airbike"], ["slamball"]]), true);
  assert.equal(A.has(["bike"], [["bike", "airbike"], ["slamball"]]), false);
  assert.equal(A.has([], []), true);
});

test("every requirement names a known piece of equipment", () => {
  for (const opts of SLOTS()) for (const o of opts) for (const g of o.req) for (const k of g) {
    assert.ok(ALL_EQUIP.includes(k), `${o.id} requires unknown "${k}"`);
  }
});

test("every tag names a known area to avoid", () => {
  const areas = A.AVOID.map((a) => a[0]);
  for (const opts of SLOTS()) for (const o of opts) for (const t of o.tags) assert.ok(areas.includes(t), `${o.id}: ${t}`);
});

test("every slot has a no-equipment fallback and a real race option", () => {
  for (const opts of SLOTS()) {
    assert.ok(opts.some((o) => o.req.length === 0), "fallback missing in " + opts[0].id);
    assert.ok(opts.some((o) => o.real), "real option missing in " + opts[0].id);
  }
});

test("the library is large enough for variety: at least 10 options per station", () => {
  A.STATIONS.forEach((opts, i) => assert.ok(opts.length >= 10, `${A.RACE[i]} has ${opts.length}`));
  const total = A.STATIONS.reduce((s, o) => s + o.length, 0);
  assert.ok(total >= 90, "total station options: " + total);
});

test("every piece of equipment is used by at least one option", () => {
  const used = new Set();
  for (const opts of SLOTS()) for (const o of opts) for (const g of o.req) g.forEach((k) => used.add(k));
  for (const k of ALL_EQUIP) assert.ok(used.has(k), "unused equipment: " + k);
});

test("option ids are unique within each slot", () => {
  for (const opts of SLOTS()) assert.equal(new Set(opts.map((o) => o.id)).size, opts.length);
});

test("every option renders clean text for every volume and division", () => {
  for (const v of Object.keys(A.VOL)) for (const dv of Object.keys(A.LOADS)) {
    const f = A.VOL[v].f, L = A.LOADS[dv];
    for (const opts of SLOTS()) for (const o of opts) for (const s of [o.t(f, L), o.d(f, L)]) {
      assert.ok(s && s.length > 3, `${o.id} empty`);
      assert.doesNotMatch(s, /undefined|NaN|null|\[object/, `${o.id}: ${s}`);
    }
  }
});

test("real stations at full volume match the race standards", () => {
  const L = A.LOADS.wo, real = (i) => A.STATIONS[i].find((o) => o.real).t(1, L);
  assert.match(A.RUN[0].t(1, L), /^1000 m/);
  assert.match(real(0), /^1000 m SkiErg/);
  assert.match(real(1), /^50 m sled push/);
  assert.match(real(2), /^50 m sled pull/);
  assert.match(real(3), /^80 m burpee broad jumps/);
  assert.match(real(4), /^1000 m row/);
  assert.match(real(5), /^200 m farmers carry/);
  assert.match(real(6), /^100 m sandbag lunges/);
  assert.match(real(7), /^100 wall balls/);
});

test("volume scales reps and distances linearly", () => {
  const wb = A.STATIONS[7].find((o) => o.id === "wb");
  assert.match(wb.t(0.25, A.LOADS.wo), /^25 wall balls/);
  assert.match(wb.t(0.5, A.LOADS.wo), /^50 wall balls/);
  assert.match(wb.t(1, A.LOADS.wo), /^100 wall balls/);
});

test("Open vs Pro changes loads only, never reps or distances", () => {
  const strip = (s) => s.replace(/\d+ × \d+ kg|\d+ kg|\d\.\d+ m/g, "LOAD");
  for (const opts of SLOTS()) for (const o of opts) {
    assert.equal(strip(o.t(1, A.LOADS.wo)), strip(o.t(1, A.LOADS.wp)), o.id);
    assert.equal(strip(o.t(1, A.LOADS.mo)), strip(o.t(1, A.LOADS.mp)), o.id);
  }
});

test("ranked() keeps only allowed options and puts flagged ones last", () => {
  setup({ equip: ALL_EQUIP, avoid: ["shoulder"] });
  const r = A.ranked(A.STATIONS[7]);
  const first = r.findIndex((o) => o.tags.includes("shoulder"));
  assert.ok(first > 0);
  assert.ok(r.slice(first).every((o) => o.tags.includes("shoulder")));
  setup({ equip: ["db"] });
  assert.ok(!A.ranked(A.STATIONS[7]).some((o) => o.id === "wb"));
});

test("closest-to-race mode picks the real station when the gym has everything", () => {
  setup({ equip: ALL_EQUIP });
  A.buildPlan();
  for (let i = 1; i <= 8; i++) assert.ok(A.findOpt("s" + i, A.S.plan.pick["s" + i]).real, "station " + i);
});

test("closest-to-race mode reproduces the earlier no-sled setup", () => {
  setup({ equip: ["treadmill", "bike", "db", "barbell"] });
  A.buildPlan();
  // No open floor lane, so plate pushes and carries drop out.
  assert.equal(A.S.plan.pick.s2, "squat");
  assert.equal(A.S.plan.pick.s6, "shrug");
  assert.equal(A.S.plan.pick.s8, "thruster");
});

test("a regular medicine ball unlocks squat-to-press for wall balls", () => {
  setup({ equip: ["medball"] });
  assert.equal(A.ranked(A.STATIONS[7])[0].id, "mbpress");
});

test("machines appear as options when ticked (cable, leg press, leg extension)", () => {
  setup({ equip: ["cable", "legpress", "legext"] });
  const ids = A.STATIONS.flatMap((s) => A.ranked(s).map((o) => o.id));
  for (const id of ["cablerope", "legpress", "legext", "pullthrough", "pallof"]) assert.ok(ids.includes(id), id);
});

test("mix mode never repeats a movement within one plan when it can avoid it", () => {
  setup({ equip: ALL_EQUIP, mode: "mix" });
  for (let run = 0; run < 50; run++) {
    A.buildPlan();
    const picks = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => A.S.plan.pick["s" + i]);
    assert.equal(new Set(picks).size, 8, picks.join(","));
  }
});

test("mix mode respects flagged areas when clean options exist", () => {
  setup({ equip: ALL_EQUIP, mode: "mix", avoid: ["knee", "shoulder"] });
  for (let run = 0; run < 50; run++) {
    A.buildPlan();
    for (let i = 1; i <= 8; i++) {
      const o = A.findOpt("s" + i, A.S.plan.pick["s" + i]);
      const clean = A.ranked(A.STATIONS[i - 1]).some((x) => !A.hits(x, ["knee", "shoulder"]).length);
      if (clean) assert.equal(A.hits(o, ["knee", "shoulder"]).length, 0, o.id);
    }
  }
});

test("mix mode produces variety across plans", () => {
  setup({ equip: ALL_EQUIP, mode: "mix" });
  const seen = new Set();
  for (let run = 0; run < 40; run++) { A.buildPlan(); seen.add(A.S.plan.pick.s2); }
  assert.ok(seen.size >= 5, "only " + seen.size + " different sled-push subs");
});

test("mixPick avoids last workout's pick for the slot", () => {
  setup({ equip: ["bike", "rower", "skierg"], mode: "mix" });
  for (let run = 0; run < 30; run++) assert.notEqual(A.mixPick("s1", [], { s1: "ski" }), "ski");
});

test("mixPick falls back gracefully when only one option exists", () => {
  setup({ equip: [], mode: "mix", avoid: ["jump", "wrist"] });
  assert.equal(A.mixPick("s1", ["march"], { s1: "march" }), "march");
});

test("runs stay runs in mix mode", () => {
  setup({ equip: ALL_EQUIP, mode: "mix" });
  A.buildPlan();
  for (let i = 1; i <= 8; i++) assert.equal(A.S.plan.pick["r" + i], "tread");
});

test("durations() turns cumulative splits into per-item times", () => {
  assert.deepEqual(plain(A.durations({ r1: 100, w1: 40, s1: 250 })), { w1: 40, r1: 60, s1: 150 });
});

test("raceMs() sums completed items only", () => {
  assert.equal(A.raceMs({ items: [{ ms: 1000 }, { ms: null }, { ms: 500 }] }), 1500);
});

test("stravaText() is plain and factual", () => {
  const txt = A.stravaText({
    vol: "h", div: "wo", gymName: "Stanford gym", sessionMs: 3_000_000,
    items: [{ label: "Run 1", title: "500 m treadmill run", ms: 161000 },
            { label: "Station 1 (SkiErg sub)", title: "Bike 2:00 hard", ms: null }],
  });
  assert.match(txt, /^HYROX simulation, half sim\nGym: Stanford gym\nRace time: 2:41/);
  assert.match(txt, /Station 1 \(SkiErg sub\): Bike 2:00 hard – not completed/);
  assert.doesNotMatch(txt, /!|no problem|crushed|great|💪/i);
});

test("parseBackup() accepts a valid backup and counts its contents", () => {
  const p = A.parseBackup(JSON.stringify({ app: "hyrox-sim", version: 1, items: {
    "w-1": { type: "workout", date: "2026-12-01T10:00:00Z", items: [] },
    "gym-1": { type: "gym", name: "Tampa gym", equipment: ["rower"] },
    profile: { type: "profile", avoid: [] },
  } }));
  assert.deepEqual(plain(p.counts), { workout: 1, gym: 1, profile: 1 });
});

test("parseBackup() rejects other files and drops malformed entries", () => {
  assert.ok(A.parseBackup("not json").error);
  assert.ok(A.parseBackup(JSON.stringify({ app: "other", items: {} })).error);
  const p = A.parseBackup(JSON.stringify({ app: "hyrox-sim", items: {
    "w-1": { type: "workout" },                                  // missing fields
    "bad id!": { type: "gym", name: "x", equipment: [] },        // unsafe key
    "gym-2": { type: "gym", name: "Ok", equipment: [] },
  } }));
  assert.deepEqual(Object.keys(p.items), ["gym-2"]);
});
