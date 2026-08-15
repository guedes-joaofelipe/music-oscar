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

async function discoverSheetNames(spreadsheetId) {
  const exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=zip`;
  const response = await fetch(exportUrl);
  if (!response.ok) throw new Error("Failed to discover sheet tabs");
  const zip = await JSZip.loadAsync(await response.arrayBuffer());
  const names = [];
  zip.forEach((relativePath, file) => {
    if (!file.dir && relativePath.endsWith(".html") && relativePath !== "Categories.html") {
      names.push(relativePath.replace(/\.html$/, ""));
    }
  });
  return names.sort((a, b) => a.localeCompare(b));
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
};
