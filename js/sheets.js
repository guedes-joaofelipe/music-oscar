const CATEGORIES_SHEET = "Categories";
const TEXT_CATEGORY_NAMES = new Set(["Melhor Faixa", "Faixa Mais Fraca"]);

function parseGvizResponse(text) {
  const match = text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\);?\s*$/);
  if (!match) throw new Error("Invalid gviz response");
  const data = JSON.parse(match[1]);
  if (data.status !== "ok") throw new Error(data.errors?.[0]?.message || "Sheet query failed");
  return data.table;
}

function cellValue(cell) {
  if (!cell || cell.v === undefined || cell.v === null) return null;
  return cell.v;
}

async function fetchSheetTable(spreadsheetId, sheetName) {
  const url = new URL(`https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq`);
  url.searchParams.set("tqx", "out:json");
  url.searchParams.set("headers", "1");
  url.searchParams.set("sheet", sheetName);
  const response = await fetch(url.toString());
  if (!response.ok) throw new Error(`Failed to fetch sheet: ${sheetName}`);
  const text = await response.text();
  return parseGvizResponse(text);
}

/** List root-level .html tab names from a Google Sheets zip export (no JSZip). */
function listSheetNamesFromZip(arrayBuffer) {
  const view = new DataView(arrayBuffer);
  const len = arrayBuffer.byteLength;
  let eocd = -1;
  for (let i = len - 22; i >= 0 && i >= len - 65557; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Invalid zip archive from sheet export");

  const cdOffset = view.getUint32(eocd + 16, true);
  const names = [];
  let p = cdOffset;

  while (p < eocd) {
    if (view.getUint32(p, true) !== 0x02014b50) break;
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const nameBytes = new Uint8Array(arrayBuffer, p + 46, nameLen);
    const name = new TextDecoder().decode(nameBytes);
    if (
      name.endsWith(".html") &&
      !name.includes("/") &&
      name !== "Categories.html"
    ) {
      names.push(name.replace(/\.html$/, ""));
    }
    p += 46 + nameLen + extraLen + commentLen;
  }

  if (!names.length) throw new Error("No artist sheets found in spreadsheet export");
  return names.sort((a, b) => a.localeCompare(b));
}

async function discoverSheetNames(spreadsheetId) {
  const exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=zip`;
  const response = await fetch(exportUrl);
  if (!response.ok) throw new Error(`Failed to discover sheet tabs (${response.status})`);
  const buffer = await response.arrayBuffer();
  return listSheetNamesFromZip(buffer);
}

async function loadAllSheetData(spreadsheetId) {
  const categoriesTable = await fetchSheetTable(spreadsheetId, CATEGORIES_SHEET);
  const artistSheetNames = await discoverSheetNames(spreadsheetId);
  const artistTables = {};
  for (const name of artistSheetNames) {
    artistTables[name] = await fetchSheetTable(spreadsheetId, name);
  }
  return { categoriesTable, artistSheetNames, artistTables };
}

window.SheetsAPI = {
  CATEGORIES_SHEET,
  TEXT_CATEGORY_NAMES,
  cellValue,
  fetchSheetTable,
  discoverSheetNames,
  loadAllSheetData,
  parseGvizResponse,
  listSheetNamesFromZip,
};
