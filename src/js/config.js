async function loadConfig() {
  if (window.location.protocol === "file:") {
    throw new Error(
      "Open this site through a local server (run: make serve) — file:// URLs cannot load config or sheet data."
    );
  }
  const configUrl = new URL("config.yaml", window.location.href);
  const response = await fetch(configUrl);
  if (!response.ok) throw new Error(`Failed to load config.yaml (${response.status})`);
  const text = await response.text();
  const match = text.match(/google_sheet_link:\s*(.+)/);
  if (!match) throw new Error("google_sheet_link not found in config.yaml");
  const url = match[1].trim().replace(/^["']|["']$/g, "").split("#")[0].trim();
  const idMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) throw new Error("Invalid Google Sheet URL in config.yaml");
  return { spreadsheetId: idMatch[1], url };
}

window.loadConfig = loadConfig;
