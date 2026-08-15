/**
 * Downloads album cover art into data/images/<artist>/<album>.jpg
 * Run from repo root: node scripts/fetch-covers.mjs
 */
import { readFileSync, mkdirSync, writeFileSync, existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const USER_AGENT = "OscarMusic/1.0 (music-oscar-dashboard)";

function loadBrowserModule(relPath) {
  global.window = global.window || {};
  eval(readFileSync(join(ROOT, relPath), "utf8"));
}

function readConfig() {
  const text = readFileSync(join(ROOT, "config.yaml"), "utf8");
  const match = text.match(/google_sheet_link:\s*(.+)/);
  if (!match) throw new Error("google_sheet_link not found in config.yaml");
  const url = match[1].trim().replace(/^["']|["']$/g, "").split("#")[0].trim();
  const idMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) throw new Error("Invalid Google Sheet URL in config.yaml");
  return idMatch[1];
}

function slugPath(value) {
  return encodeURIComponent(value.replace(/\//g, "-"));
}

function localCoverFile(artistSheetName, albumRawName) {
  return join(
    ROOT,
    "data/images",
    slugPath(artistSheetName),
    `${slugPath(albumRawName)}.jpg`
  );
}

function artistDisplayForSearch(sheetName) {
  return sheetName.replace(/^Artist:\s*/i, "").trim();
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function albumSearchQueries(artist, albumName, albumRawName) {
  const queries = [
    `release:"${albumName}" AND artist:"${artist}"`,
    albumRawName ? `release:"${albumRawName}" AND artist:"${artist}"` : null,
    `release:"${albumName}"`,
  ];

  const shortName = albumName.split(/[!]/)[0].trim();
  if (shortName && shortName !== albumName) {
    queries.push(`release:"${shortName}" AND artist:"${artist}"`);
  }

  if (/trio/i.test(albumName)) {
    queries.push(`release:"Try!" AND artist:"John Mayer Trio"`);
    queries.push(`release:"Try!" AND artist:"${artist}"`);
  }

  return queries.filter(Boolean);
}

async function fetchMusicBrainzCoverUrl(artistSheetName, albumName, albumRawName) {
  const artist = artistDisplayForSearch(artistSheetName);
  const queries = albumSearchQueries(artist, albumName, albumRawName);

  for (const query of queries) {
    const url = `https://musicbrainz.org/ws/2/release/?query=${encodeURIComponent(query)}&fmt=json`;
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (!response.ok) continue;

    const data = await response.json();
    for (const release of data.releases?.slice(0, 8) || []) {
      if (!release?.id) continue;
      const coverUrl = `https://coverartarchive.org/release/${release.id}/front-500`;
      const bytes = await downloadImage(coverUrl);
      if (bytes) return { coverUrl, bytes };

      const groupId = release["release-group"]?.id;
      if (groupId) {
        const groupUrl = `https://coverartarchive.org/release-group/${groupId}/front-500`;
        const groupBytes = await downloadImage(groupUrl);
        if (groupBytes) return { coverUrl: groupUrl, bytes: groupBytes };
      }
    }
    await sleep(1100);
  }
  return null;
}

async function downloadImage(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    redirect: "follow",
  });
  if (!response.ok) return null;
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 4) return null;
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
  if (!isJpeg && !isPng) return null;
  return bytes;
}

async function main() {
  const force = process.argv.includes("--force");

  loadBrowserModule("src/js/sheets.js");
  loadBrowserModule("src/js/parser.js");

  const spreadsheetId = readConfig();
  console.log(`Spreadsheet: ${spreadsheetId}`);

  const { categoriesTable, artistSheetNames, artistTables } =
    await window.SheetsAPI.loadAllSheetData(spreadsheetId);
  const warnings = [];
  const { artists } = window.Parser.parseAllData(
    categoriesTable,
    artistSheetNames,
    artistTables,
    warnings
  );

  let saved = 0;
  let skipped = 0;
  let failed = 0;

  for (const [sheetName, artist] of Object.entries(artists)) {
    for (const album of artist.albums) {
      const dest = localCoverFile(sheetName, album.rawName);
      if (!force && existsSync(dest)) {
        console.log(`skip (exists): ${sheetName} / ${album.rawName}`);
        skipped++;
        continue;
      }

      await sleep(1100);
      const result = await fetchMusicBrainzCoverUrl(sheetName, album.name, album.rawName);
      if (!result) {
        console.warn(`no cover URL: ${sheetName} / ${album.rawName}`);
        failed++;
        continue;
      }

      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, result.bytes);
      console.log(`saved: ${dest}`);
      saved++;
    }
  }

  console.log(`Done. saved=${saved} skipped=${skipped} failed=${failed}`);
  if (warnings.length) {
    console.log(`Parser warnings: ${warnings.length}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
