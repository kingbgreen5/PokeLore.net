import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const routeFile = path.join(
  rootDir,
  "public",
  "data",
  "locations",
  "johto-route-29.json"
);

const BULBAPEDIA_TOTALS = [
  ["Morning grass", 100],
  ["Day grass", 100],
  ["Night grass", 100],
  ["Headbutt Group A", 100],
  ["Headbutt Group B", 100],
  ["Hoenn Sound", 40],
  ["Sinnoh Sound", 40]
];

function isHeartGoldWalk(row) {
  return row.method === "walk";
}

function hasCondition(row, condition) {
  return row.conditions.includes(condition);
}

function total(rows, predicate) {
  return rows
    .filter(predicate)
    .reduce((sum, row) => sum + row.chance, 0);
}

const route = JSON.parse(
  await fs.readFile(routeFile, "utf8")
);
const rows = route.areas.flatMap(area =>
  area.pokemonEncounters.flatMap(entry =>
    entry.versions
      .filter(version => version.version === "heartgold")
      .flatMap(version =>
        version.encounters.map(encounter => ({
          ...encounter,
          pokemon: entry.pokemon.name
        }))
      )
  )
);
const walkRows = rows.filter(isHeartGoldWalk);
const headbuttRows = rows.filter(
  row => row.method === "headbutt"
);

const sourceTotals = new Map([
  ["Morning grass", total(walkRows, row =>
    (hasCondition(row, "time-morning") ||
      row.conditions.length === 0) &&
    !hasCondition(row, "radio-hoenn") &&
    !hasCondition(row, "radio-sinnoh")
  )],
  ["Day grass", total(walkRows, row =>
    (hasCondition(row, "time-day") ||
      row.conditions.length === 0) &&
    !hasCondition(row, "radio-hoenn") &&
    !hasCondition(row, "radio-sinnoh")
  )],
  ["Night grass", total(walkRows, row =>
    hasCondition(row, "time-night") ||
    row.conditions.length === 0
  )],
  ["Headbutt Group A", total(headbuttRows, row =>
    hasCondition(row, "headbutt-tree-common")
  )],
  ["Headbutt Group B", total(headbuttRows, row =>
    hasCondition(row, "headbutt-tree-rare")
  )],
  ["Hoenn Sound", total(walkRows, row =>
    hasCondition(row, "radio-hoenn")
  )],
  ["Sinnoh Sound", total(walkRows, row =>
    hasCondition(row, "radio-sinnoh")
  )]
]);

console.table(
  BULBAPEDIA_TOTALS.map(([group, expected]) => {
    const actual = sourceTotals.get(group) ?? 0;

    return {
      group,
      sourceTotal: `${actual}%`,
      bulbapediaTotal: `${expected}%`,
      difference: `${actual - expected}%`
    };
  })
);
