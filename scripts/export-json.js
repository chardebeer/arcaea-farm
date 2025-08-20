import fs from "fs"
import path from "path"
import mysql from "mysql2/promise"
import dotenv from "dotenv"

// Load environment variables from .env.local
dotenv.config({ path: '.env.local' })

const {
  DB_HOST, DB_PORT = "3306", DB_NAME, DB_USER, DB_PASS,
  COVERS_PUBLIC_URL = ""   // e.g. https://yourdomain.tld/covers
} = process.env

const outDir = path.join(process.cwd(), "public", "data")
const outFile = path.join(outDir, "charts.json")

async function run() {
  if (!DB_HOST || !DB_NAME || !DB_USER) {
    throw new Error("Set DB_HOST, DB_NAME, DB_USER, DB_PASS, COVERS_PUBLIC_URL in .env.local")
  }
  const conn = await mysql.createConnection({
    host: DB_HOST, port: Number(DB_PORT), user: DB_USER, password: DB_PASS, database: DB_NAME
  })

  const [rows] = await conn.execute(`
    SELECT
      c.id,
      s.name AS song,
      s.cover_filename,
      c.level_label,
      c.cc,
      c.tier_label,
      c.farm_points,
      GROUP_CONCAT(DISTINCT p.name ORDER BY p.name SEPARATOR ', ') AS packs
    FROM charts c
    JOIN songs s ON s.id = c.song_id
    LEFT JOIN song_packs sp ON sp.song_id = s.id
    LEFT JOIN packs p ON p.id = sp.pack_id
    GROUP BY c.id, s.name, s.cover_filename, c.level_label, c.cc, c.tier_label, c.farm_points
    ORDER BY s.name, c.cc DESC
  `)
  await conn.end()

  const items = rows.map(r => ({
    id: r.id,
    song: r.song,
    level: r.level_label,
    cc: Number(r.cc),
    grade: r.tier_label,
    farm: r.farm_points == null ? null : Number(r.farm_points),
    packs: r.packs ? r.packs.split(", ") : [],
    cover_filename: r.cover_filename,
    cover_url: r.cover_filename && COVERS_PUBLIC_URL
      ? `${COVERS_PUBLIC_URL.replace(/\/+$/,"")}/${r.cover_filename}`
      : null
  }))

  // Debug logging
  console.log(`Environment variables:`)
  console.log(`  COVERS_PUBLIC_URL: ${COVERS_PUBLIC_URL}`)
  console.log(`  DB_HOST: ${DB_HOST}`)
  console.log(`  DB_NAME: ${DB_NAME}`)
  
  console.log(`\nSample data:`)
  console.log(`  Total rows: ${rows.length}`)
  if (rows.length > 0) {
    console.log(`  First row cover_filename: ${rows[0].cover_filename}`)
    console.log(`  First row cover_url: ${items[0].cover_url}`)
  }
  
  const coversWithFiles = rows.filter(r => r.cover_filename).length
  const coversWithUrls = items.filter(i => i.cover_url).length
  console.log(`  Rows with cover_filename: ${coversWithFiles}`)
  console.log(`  Items with cover_url: ${coversWithUrls}`)

  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(outFile, JSON.stringify({ items }, null, 2), "utf8")
  console.log(`Wrote ${items.length} charts → ${outFile}`)
}

run().catch(err => { console.error(err); process.exit(1) })
