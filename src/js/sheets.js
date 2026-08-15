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

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((c) => c.length > 0)) rows.push(row);
  }

  return rows;
}

function parseCsvCell(raw) {
  const s = String(raw).trim();
  if (!s) return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const num = Number(s);
    if (Number.isFinite(num)) return num;
  }
  return s;
}

function matrixToTable(matrix) {
  if (!matrix.length) throw new Error("Empty sheet data");

  const headers = matrix[0].map((h) => String(h).trim());
  const cols = headers.map((label) => ({ label }));

  const rows = matrix.slice(1).map((cells) => ({
    c: cells.map((raw) => {
      const v = parseCsvCell(raw);
      return v === null ? null : { v };
    }),
  }));

  return { cols, rows };
}

function csvToTable(csvText) {
  const matrix = parseCsv(csvText);
  return matrixToTable(matrix);
}

async function inflateRawDeflate(compressed) {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("This browser cannot decompress spreadsheet data (DecompressionStream missing).");
  }
  const ds = new DecompressionStream("deflate-raw");
  const stream = new Blob([compressed]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function readZipArchive(arrayBuffer) {
  const buffer = new Uint8Array(arrayBuffer);
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const len = buffer.byteLength;
  let eocd = -1;

  for (let i = len - 22; i >= 0 && i >= len - 65557; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Invalid zip archive from sheet export");

  const cdOffset = view.getUint32(eocd + 16, true);
  const files = new Map();
  let p = cdOffset;

  while (p < eocd) {
    if (view.getUint32(p, true) !== 0x02014b50) break;

    const compMethod = view.getUint16(p + 10, true);
    const compSize = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const localOffset = view.getUint32(p + 42, true);
    const name = new TextDecoder().decode(buffer.subarray(p + 46, p + 46 + nameLen));

    const lhNameLen = view.getUint16(localOffset + 26, true);
    const lhExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + lhNameLen + lhExtraLen;
    const comp = buffer.subarray(dataStart, dataStart + compSize);

    let raw;
    if (compMethod === 0) {
      raw = comp;
    } else if (compMethod === 8) {
      raw = await inflateRawDeflate(comp);
    } else {
      throw new Error(`Unsupported zip compression method ${compMethod} for ${name}`);
    }

    files.set(name, raw);
    p += 46 + nameLen + extraLen + commentLen;
  }

  return files;
}

function colRefToIndex(col) {
  let n = 0;
  for (let i = 0; i < col.length; i++) {
    n = n * 26 + (col.charCodeAt(i) - 64);
  }
  return n - 1;
}

function parseCellRef(ref) {
  const match = String(ref).match(/^([A-Z]+)(\d+)$/);
  if (!match) throw new Error(`Invalid cell reference: ${ref}`);
  return { col: colRefToIndex(match[1]), row: parseInt(match[2], 10) - 1 };
}

function parseSharedStringsXml(text) {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  const strings = [];
  const items = doc.getElementsByTagName("si");

  for (const si of items) {
    const parts = si.getElementsByTagName("t");
    let value = "";
    for (const part of parts) {
      value += part.textContent || "";
    }
    strings.push(value);
  }

  return strings;
}

function sheetCellValue(cellEl, sharedStrings) {
  const type = cellEl.getAttribute("t");
  const valueEl = cellEl.getElementsByTagName("v")[0];
  if (!valueEl) return null;

  const raw = valueEl.textContent || "";
  if (type === "s") {
    const idx = parseInt(raw, 10);
    return sharedStrings[idx] ?? null;
  }
  if (type === "b") return raw === "1";
  if (/^-?\d+(\.\d+)?$/.test(raw)) {
    const num = Number(raw);
    if (Number.isFinite(num)) return num;
  }
  return raw;
}

function parseSheetXml(text, sharedStrings) {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  const rowEls = doc.getElementsByTagName("row");
  let maxRow = 0;
  let maxCol = 0;
  const sparse = new Map();

  for (const rowEl of rowEls) {
    const rowNum = parseInt(rowEl.getAttribute("r") || "0", 10) - 1;
    if (rowNum < 0) continue;
    maxRow = Math.max(maxRow, rowNum);

    const cells = rowEl.getElementsByTagName("c");
    for (const cellEl of cells) {
      const ref = cellEl.getAttribute("r");
      if (!ref) continue;

      const { col, row } = parseCellRef(ref);
      maxRow = Math.max(maxRow, row);
      maxCol = Math.max(maxCol, col);

      const value = sheetCellValue(cellEl, sharedStrings);
      if (value !== null && value !== "") {
        sparse.set(`${row},${col}`, value);
      }
    }
  }

  const matrix = [];
  for (let r = 0; r <= maxRow; r++) {
    const row = [];
    for (let c = 0; c <= maxCol; c++) {
      row.push(sparse.get(`${r},${c}`) ?? "");
    }
    matrix.push(row);
  }

  return matrix;
}

function parseWorkbookSheetPaths(workbookXml, relsXml) {
  const workbookDoc = new DOMParser().parseFromString(workbookXml, "application/xml");
  const relsDoc = new DOMParser().parseFromString(relsXml, "application/xml");

  const relMap = new Map();
  const rels = relsDoc.getElementsByTagName("Relationship");
  for (const rel of rels) {
    const id = rel.getAttribute("Id") || rel.getAttribute("id");
    const target = rel.getAttribute("Target") || rel.getAttribute("target");
    if (id && target) relMap.set(id, target);
  }

  const sheets = workbookDoc.getElementsByTagName("sheet");
  const paths = new Map();

  for (const sheet of sheets) {
    const name = sheet.getAttribute("name");
    const relId =
      sheet.getAttributeNS(
        "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
        "id"
      ) || sheet.getAttribute("r:id");
    const target = relMap.get(relId);
    if (!name || !target) continue;
    paths.set(name, target.replace(/^\//, ""));
  }

  return paths;
}

async function parseWorkbookXlsx(arrayBuffer) {
  const files = await readZipArchive(arrayBuffer);

  const workbookPath = "xl/workbook.xml";
  const relsPath = "xl/_rels/workbook.xml.rels";
  const sharedStringsPath = "xl/sharedStrings.xml";

  if (!files.has(workbookPath) || !files.has(relsPath)) {
    throw new Error("Invalid spreadsheet export (missing workbook metadata).");
  }

  const workbookXml = new TextDecoder().decode(files.get(workbookPath));
  const relsXml = new TextDecoder().decode(files.get(relsPath));
  const sharedStrings = files.has(sharedStringsPath)
    ? parseSharedStringsXml(new TextDecoder().decode(files.get(sharedStringsPath)))
    : [];

  const sheetPaths = parseWorkbookSheetPaths(workbookXml, relsXml);
  const tables = {};

  for (const [sheetName, sheetPath] of sheetPaths) {
    const normalizedPath = sheetPath.startsWith("xl/") ? sheetPath : `xl/${sheetPath}`;
    if (!files.has(normalizedPath)) continue;

    const sheetXml = new TextDecoder().decode(files.get(normalizedPath));
    const matrix = parseSheetXml(sheetXml, sharedStrings);
    tables[sheetName] = matrixToTable(matrix);
  }

  return { sheetNames: [...sheetPaths.keys()].sort((a, b) => a.localeCompare(b)), tables };
}

async function fetchWorkbookXlsx(spreadsheetId) {
  const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=xlsx`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch spreadsheet export (${response.status})`);
  return await response.arrayBuffer();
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

async function fetchArtistSheetTable(spreadsheetId, sheetName) {
  const url = new URL(`https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq`);
  url.searchParams.set("tqx", "out:csv");
  url.searchParams.set("sheet", sheetName);
  const response = await fetch(url.toString());
  if (!response.ok) throw new Error(`Failed to fetch sheet: ${sheetName}`);
  const text = await response.text();
  return csvToTable(text);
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
  const workbookBuffer = await fetchWorkbookXlsx(spreadsheetId);
  const { sheetNames, tables } = await parseWorkbookXlsx(workbookBuffer);

  const categoriesTable = tables[CATEGORIES_SHEET];
  if (!categoriesTable) {
    throw new Error(`Missing "${CATEGORIES_SHEET}" sheet in spreadsheet export.`);
  }

  const artistSheetNames = sheetNames.filter((name) => name !== CATEGORIES_SHEET);
  const artistTables = {};
  for (const name of artistSheetNames) {
    if (tables[name]) artistTables[name] = tables[name];
  }

  return { categoriesTable, artistSheetNames, artistTables };
}

window.SheetsAPI = {
  CATEGORIES_SHEET,
  TEXT_CATEGORY_NAMES,
  cellValue,
  fetchSheetTable,
  fetchArtistSheetTable,
  discoverSheetNames,
  loadAllSheetData,
  parseGvizResponse,
  csvToTable,
  matrixToTable,
  listSheetNamesFromZip,
  fetchWorkbookXlsx,
  parseWorkbookXlsx,
};
