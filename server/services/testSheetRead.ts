import "dotenv/config";
import { google } from "googleapis";
import { fetchSheetData } from "./googleWorkspace";

async function main() {
  const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON!;
  const spreadsheetId = process.env.GOOGLE_SHEET_ID!;
  let sheetName = process.env.GOOGLE_SHEET_TAB;

  if (!serviceAccountJson || !spreadsheetId) {
    console.error("Missing GOOGLE_SERVICE_ACCOUNT_JSON or GOOGLE_SHEET_ID in .env");
    process.exit(1);
  }

  // List all available sheet/tab names
  const key = JSON.parse(serviceAccountJson);
  const jwt = new google.auth.JWT({
    email: key.client_email,
    key: key.private_key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"]
  });
  const sheetsApi = google.sheets({ version: "v4", auth: jwt });
  const meta = await sheetsApi.spreadsheets.get({ spreadsheetId });
  const sheetNames = meta.data.sheets?.map((s) => s.properties?.title).filter(Boolean) as string[];

  console.log("Available sheet/tab names in this spreadsheet:");
  for (const name of sheetNames) {
    console.log("-", name);
  }

  if (!sheetName) {
    sheetName = sheetNames[0];
    console.log(`No GOOGLE_SHEET_TAB set, defaulting to first tab: ${sheetName}`);
  }

  const range = `${sheetName}!A1:Z20`;
  const rows = await fetchSheetData(serviceAccountJson, spreadsheetId, range);
  if (!rows || rows.length === 0) {
    console.log("No data found in the sheet.");
    return;
  }

  console.log(`First ${rows.length} rows from ${sheetName}:`);
  for (const row of rows) {
    console.log(row);
  }
}

main().catch((err) => {
  console.error("Sheet read test failed:", err);
  process.exit(1);
});
