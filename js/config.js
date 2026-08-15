async function loadConfig() {
  const response = await fetch("config.yaml");
  if (!response.ok) throw new Error("Failed to load config.yaml");
  const text = await response.text();
  const match = text.match(/google_sheet_link:\s*(.+)/);
  if (!match) throw new Error("google_sheet_link not found in config.yaml");
  const url = match[1].trim().replace(/^["']|["']$/g, "");
  const idMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) throw new Error("Invalid Google Sheet URL in config.yaml");
  return { spreadsheetId: idMatch[1], url };
}
