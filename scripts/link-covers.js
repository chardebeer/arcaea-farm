// scripts/link-covers.js
// Usage:
//   node scripts/link-covers.js --covers "/path/to/local/covers" [--commit] [--overrides overrides.json]
// Notes:
//   - Without --commit it runs a dry-run and prints what it would change.
//   - It updates songs.cover_filename with the matched basename (e.g. "7thsense.jpg").
//   - Overrides file format:
//       { "Exact Song Name": "filename.jpg", "Another Song": "other.webp", "byId:123": "special.png" }

import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

// Load environment variables from .env.local
dotenv.config({ path: '.env.local' });

const args = process.argv.slice(2);
const getArg = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : null;
};
const hasFlag = (flag) => args.includes(flag);

const coversDir = getArg("--covers") || getArg("-c");
const commit = hasFlag("--commit");
const overridesPath = getArg("--overrides") || "overrides.json";

// DB env vars (remote)
const { DB_HOST, DB_PORT = "3306", DB_NAME, DB_USER, DB_PASS } = process.env;

if (!coversDir) {
  console.error("Missing --covers /path/to/local/covers");
  process.exit(1);
}
if (!DB_HOST || !DB_NAME || !DB_USER) {
  console.error("Set DB_HOST, DB_NAME, DB_USER, DB_PASS in your .env.local (or shell)");
  process.exit(1);
}
if (!fs.existsSync(coversDir)) {
  console.error("Covers directory not found:", coversDir);
  process.exit(1);
}

// ---------- helpers ----------
const deburr = (s) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
const stripBrackets = (s) => s.replace(/[\(\[\{].*?[\)\]\}]/g, " ");
const norm = (s) => deburr(s.toLowerCase())
  .replace(/&/g, " and ")
  .replace(/[’'`]/g, "")
  .replace(/\bver\.?\b|\bversion\b|\bfeat\.?\b|\bft\.?\b|\bedit\b|\bremix\b/gi, "")
  .replace(/\s+/g, " ")
  .trim();

const ordinals = (s) => s.replace(/\b(\d+)(st|nd|rd|th)\b/g, "$1");
const baseTokens = (s) => ordinals(stripBrackets(norm(s)))
  .replace(/[^a-z0-9+]+/g, " ")
  .trim()
  .split(/\s+/)
  .filter(Boolean);

function candidates(songName) {
  const t = baseTokens(songName);
  if (!t.length) return [];
  const join = (arr) => [arr.join(""), arr.join("-"), arr.join("_")];

  // Expand '+' token to ["plus",""] choices
  const plusMap = t.map(tok => tok === "+" ? ["plus", ""] : [tok]);
  const expand = (lists, acc = [[]]) => {
    for (const opts of lists) {
      const next = [];
      for (const a of acc) for (const o of opts) next.push([...a, o].filter(Boolean));
      acc = next;
    }
    return acc;
  };

  const all = expand(plusMap).filter(x => x.length);
  const out = new Set();
  for (const arr of all) join(arr).forEach(v => out.add(v));
  return [...out];
}

function indexFiles(dir) {
  const files = fs.readdirSync(dir).filter(f => /\.(jpe?g|png|webp)$/i.test(f));
  const idx = new Map(); // key -> Set(filenames)
  const push = (k, f) => {
    if (!k) return;
    const set = idx.get(k) || new Set();
    set.add(f);
    idx.set(k, set);
  };
  for (const f of files) {
    const base = path.parse(f).name.toLowerCase();
    const simple = base.replace(/[^a-z0-9]+/g, "");
    push(base, f);
    push(base.replace(/-/g, "_"), f);
    push(base.replace(/_/g, "-"), f);
    push(simple, f);
  }
  return { files, idx };
}

function pickBest(songCands, fileIdx) {
  for (const c of songCands) {
    if (fileIdx.idx.has(c)) return [...fileIdx.idx.get(c)][0];
    const u = c.replace(/-/g, "_");
    if (fileIdx.idx.has(u)) return [...fileIdx.idx.get(u)][0];
    const h = c.replace(/_/g, "-");
    if (fileIdx.idx.has(h)) return [...fileIdx.idx.get(h)][0];
    const s = c.replace(/[^a-z0-9]+/g, "");
    if (fileIdx.idx.has(s)) return [...fileIdx.idx.get(s)][0];
  }
  return null;
}

function loadOverrides(p) {
  try {
    const raw = fs.readFileSync(p, "utf8");
    const json = JSON.parse(raw);
    return json || {};
  } catch {
    return {};
  }
}

// ---------- main ----------
(async () => {
  const conn = await mysql.createConnection({
    host: DB_HOST, port: Number(DB_PORT), user: DB_USER, password: DB_PASS, database: DB_NAME
  });

  const [songs] = await conn.execute(`SELECT id, name, cover_filename FROM songs ORDER BY id ASC`);
  const fileIdx = indexFiles(coversDir);
  const overrides = loadOverrides(overridesPath);

  const updates = [];
  const unresolved = [];

  for (const row of songs) {
    // byId override takes precedence: "byId:<id>": "file.ext"
    const idKey = `byId:${row.id}`;
    if (overrides[idKey]) {
      updates.push({ id: row.id, file: overrides[idKey] });
      continue;
    }
    // by exact name override
    if (overrides[row.name]) {
      updates.push({ id: row.id, file: overrides[row.name] });
      continue;
    }
    // auto-match
    const cands = candidates(row.name);
    const match = pickBest(cands, fileIdx);
    if (match) {
      // match already includes the full filename with extension
      updates.push({ id: row.id, file: match });
    } else {
      unresolved.push({ id: row.id, name: row.name });
    }
  }

  // Show summary
  console.log(`Covers in folder: ${fileIdx.files.length}`);
  console.log(`Matched: ${updates.length}`);
  console.log(`Unresolved: ${unresolved.length}`);

  if (!commit) {
    console.log("\nDry run (no DB changes). Example updates:");
    console.log(updates.slice(0, 20));
    if (unresolved.length) {
      const csv = "id,name\n" + unresolved.map(u => `${u.id},"${u.name.replace(/"/g, '""')}"`).join("\n");
      fs.writeFileSync("unresolved_songs.csv", csv, "utf8");
      console.log("Wrote unresolved_songs.csv. Add entries to overrides.json, e.g.:");
      console.log('{ "byId:123": "7thsense.jpg", "Exact Song Name": "99_glooms.jpg" }');
    }
    await conn.end();
    process.exit(0);
  }

  if (updates.length) {
    // Single CASE update for speed and atomicity
    const ids = updates.map(u => u.id);
    const placeholders = updates.map(u => `WHEN ${u.id} THEN ?`).join(" ");
    const sql = `
      UPDATE songs
      SET cover_filename = CASE id
        ${placeholders}
      END
      WHERE id IN (${ids.join(",")})
    `;
    await conn.query(sql, updates.map(u => u.file));
    console.log(`Updated ${updates.length} rows in songs.cover_filename`);
  }

  if (unresolved.length) {
    const csv = "id,name\n" + unresolved.map(u => `${u.id},"${u.name.replace(/"/g, '""')}"`).join("\n");
    fs.writeFileSync("unresolved_songs.csv", csv, "utf8");
    console.log(`Unresolved ${unresolved.length} → unresolved_songs.csv`);
    console.log(`Add entries to ${overridesPath} and re-run with --commit`);
  }

  await conn.end();
})();
