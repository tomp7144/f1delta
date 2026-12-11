#!/usr/bin/env node
// derive-infographics.mjs — computes the data behind each homepage infographic.
// Reads data/f1db/ only. Pure, no network, idempotent.
// Writes data/infographics/<slug>.json. The list of published infographics
// (titles, dates, order) lives in data/infographics/index.json and is edited by hand.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const f1db = (name) => JSON.parse(fs.readFileSync(path.join(root, "data/f1db", `f1db-${name}.json`), "utf8"));
const outDir = path.join(root, "data/infographics");
fs.mkdirSync(outDir, { recursive: true });
const write = (slug, obj) => {
  fs.writeFileSync(path.join(outDir, `${slug}.json`), JSON.stringify(obj, null, 2) + "\n");
  console.log(`infographics/${slug}.json`);
};

// ── 1. Rule changes vs dynasties ──────────────────────────────────────────
// Editorial: the major regulation resets. Year = first season under the new rules.
// Edit this list to change the eras; everything else is computed from F1DB.
const RULE_CHANGES = [
  { year: 1950, change: "World Championship begins" },
  { year: 1954, change: "2.5-litre engines" },
  { year: 1961, change: "1.5-litre engines" },
  { year: 1966, change: "3-litre engines" },
  { year: 1983, change: "Flat floors, ground effect banned" },
  { year: 1989, change: "Turbos banned, 3.5-litre engines" },
  { year: 1995, change: "3-litre engines" },
  { year: 1998, change: "Narrow cars, grooved tyres" },
  { year: 2006, change: "2.4-litre V8s" },
  { year: 2009, change: "Aero overhaul, slicks, KERS" },
  { year: 2014, change: "V6 turbo-hybrids" },
  { year: 2017, change: "Wider, faster cars" },
  { year: 2022, change: "Ground-effect cars return" },
  { year: 2026, change: "New hybrid engines, active aero" },
];
const DYNASTY_MIN = 3; // same team winning the drivers' title this many years running

{
  const drivers = new Map(f1db("drivers").map((d) => [d.id, d]));
  const constructors = new Map(f1db("constructors").map((c) => [c.id, c]));
  const indy = new Set(f1db("races").filter((r) => r.grandPrixId === "indianapolis").map((r) => r.id));
  const results = f1db("races-race-results").filter((r) => !indy.has(r.raceId));
  const champs = f1db("seasons-driver-standings").filter((s) => s.positionDisplayOrder === 1 && s.championshipWon);

  // Champion's team = the team they won the most races with that year (then most starts).
  const seasons = champs.map(({ year, driverId }) => {
    const mine = results.filter((r) => r.year === year && r.driverId === driverId);
    const tally = new Map();
    for (const r of mine) {
      const t = tally.get(r.constructorId) ?? { wins: 0, starts: 0 };
      t.starts++;
      if (r.positionNumber === 1) t.wins++;
      tally.set(r.constructorId, t);
    }
    const [teamId] = [...tally.entries()].sort((a, b) => b[1].wins - a[1].wins || b[1].starts - a[1].starts)[0];
    const d = drivers.get(driverId);
    return {
      year, driverId, driver: d.name, code: d.abbreviation ?? d.lastName.slice(0, 3).toUpperCase(),
      teamId, team: constructors.get(teamId)?.name ?? teamId,
    };
  }).sort((a, b) => a.year - b.year);

  // Runs of the same team, then tag each season with its run length.
  let i = 0;
  while (i < seasons.length) {
    let j = i;
    while (j + 1 < seasons.length && seasons[j + 1].teamId === seasons[i].teamId && seasons[j + 1].year === seasons[j].year + 1) j++;
    for (let k = i; k <= j; k++) { seasons[k].run = j - i + 1; seasons[k].runStart = seasons[i].year; }
    i = j + 1;
  }

  const lastYear = seasons.at(-1).year;
  const eras = RULE_CHANGES.map((rc, idx) => {
    const end = (RULE_CHANGES[idx + 1]?.year ?? lastYear + 1) - 1;
    const ss = seasons.filter((s) => s.year >= rc.year && s.year <= end);
    // Longest same-team streak that began in this era (it may run on past the era's end)
    const starts = seasons.filter((s) => s.year >= rc.year && s.year <= end && s.runStart === s.year);
    const top = [...starts].sort((a, b) => b.run - a.run || a.year - b.year)[0];
    const best = top
      ? { teamId: top.teamId, team: top.team, length: top.run, from: top.year, to: top.year + top.run - 1 }
      : { teamId: null, team: null, length: 0, from: null, to: null };
    const before = seasons.find((s) => s.year === rc.year - 1);
    const first = ss[0];
    return {
      from: rc.year, to: end, change: rc.change, seasons: ss.length,
      champTeams: [...new Set(ss.map((s) => s.team))],
      longestRun: best,
      dynasty: best.length >= DYNASTY_MIN,
      firstYear: first ? { team: first.team, driver: first.driver } : null,
      reigningKeptIt: before && first ? before.teamId === first.teamId : null,
      complete: end < lastYear,
    };
  });

  // Headline numbers (eras that have finished only; the newest era is still running)
  const done = eras.filter((e) => e.complete && e.from > 1950);
  const resets = eras.filter((e) => e.from > 1950 && e.reigningKeptIt !== null);
  write("rule-changes-dynasties", {
    slug: "rule-changes-dynasties",
    dynastyMin: DYNASTY_MIN,
    firstYear: seasons[0].year,
    lastYear,
    seasons,
    eras,
    summary: {
      finishedEras: done.length,
      erasWithDynasty: done.filter((e) => e.dynasty).length,
      resets: resets.length,
      resetsWonByReigningTeam: resets.filter((e) => e.reigningKeptIt).length,
      longest: [...seasons].sort((a, b) => b.run - a.run)[0],
    },
  });
}
