import "dotenv/config";
import { google } from "googleapis";

async function main() {
  const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON!;
  const spreadsheetId = process.env.GOOGLE_SHEET_ID!;
  const sheetName = process.env.GOOGLE_SHEET_TAB || "Sheet1";
  const cell = process.env.GOOGLE_SHEET_CELL || "B2";
  const value = process.env.GOOGLE_SHEET_TEST_VALUE || "Test Value";

  if (!serviceAccountJson || !spreadsheetId) {
    console.error("Missing GOOGLE_SERVICE_ACCOUNT_JSON or GOOGLE_SHEET_ID in .env");
    process.exit(1);
  }

  const key = JSON.parse(serviceAccountJson);
  const jwt = new google.auth.JWT({
    email: key.client_email,
    key: key.private_key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"]
  });
  const sheets = google.sheets({ version: "v4", auth: jwt });

  const range = `${sheetName}!${cell}`;
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range,
    valueInputOption: "RAW",
    requestBody: { values: [[value]] }
  });

  console.log(`Wrote "${value}" to ${range} in spreadsheet ${spreadsheetId}`);
}

main().catch((err) => {
  console.error("Sheet write test failed:", err);
  process.exit(1);
});
