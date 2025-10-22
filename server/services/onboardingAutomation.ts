import { fetchSheetData } from "./googleWorkspace";
import { createUser, getAdminDirectoryClient } from "./googleWorkspace";
import { google } from "googleapis";
import dayjs from "dayjs";

// Utility to update a cell in Google Sheets
async function updateSheetCell(serviceAccountJson: string, spreadsheetId: string, range: string, value: string) {
  const key = JSON.parse(serviceAccountJson);
  const jwt = new google.auth.JWT({
    email: key.client_email,
    key: key.private_key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"]
  });
  const sheets = google.sheets({ version: "v4", auth: jwt });
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range,
    valueInputOption: "RAW",
    requestBody: { values: [[value]] }
  });
}

// Main onboarding automation function
export async function runOnboardingAutomation({
  serviceAccountJson,
  spreadsheetId,
  sheetRange,
  adminAccount,
}: {
  serviceAccountJson: string;
  spreadsheetId: string;
  sheetRange: string;
  adminAccount: string;
}) {
  // 1. List all subsheets (tabs) in the spreadsheet
  const key = JSON.parse(serviceAccountJson);
  const jwt = new google.auth.JWT({
    email: key.client_email,
    key: key.private_key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"]
  });
  const sheetsApi = google.sheets({ version: "v4", auth: jwt });
  const meta = await sheetsApi.spreadsheets.get({ spreadsheetId });
  const sheetNames = meta.data.sheets?.map((s) => s.properties?.title).filter(Boolean) as string[];

  for (const sheetName of sheetNames) {
    const range = `${sheetName}!A1:Z1000`;
    const rows = await fetchSheetData(serviceAccountJson, spreadsheetId, range);
    if (!rows || rows.length < 2) continue; // No data

    const header = rows[0].map((h: string) => h.trim());
    const dataRows = rows.slice(1);

    // Find column indices
    const idx = (col: string) => header.findIndex((h: string) => h.toLowerCase() === col.toLowerCase());

    const fullNameIdx = idx("Full Name");
    const personalEmailIdx = idx("Personal Email ID");
    const dojIdx = idx("Date of joining");
    const officialEmailIdx = idx("Official Email ID");

    // Process each candidate
    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i];
      const fullName = row[fullNameIdx]?.trim();
      const personalEmail = row[personalEmailIdx]?.trim();
      const doj = row[dojIdx]?.trim();
      const officialEmail = row[officialEmailIdx]?.trim();

      // Skip if required fields are missing
      if (!fullName || !personalEmail || !doj) continue;

      // Only process if official email is blank and DOJ is within 3 days
      if (officialEmail) continue;
      const dojDate = dayjs(doj, ["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"]);
      if (!dojDate.isValid()) continue;
      const daysUntilDOJ = dojDate.diff(dayjs(), "day");
      if (daysUntilDOJ < 0 || daysUntilDOJ > 3) continue;

      // 4. Create Google Workspace account
      const [givenName, ...rest] = fullName.split(" ");
      const familyName = rest.join(" ") || givenName;
      const adminClient = getAdminDirectoryClient(serviceAccountJson, adminAccount);
      const newUser = await createUser(adminClient, {
        primaryEmail: "", // You may want to generate this based on your org's convention
        name: { givenName, familyName },
        password: Math.random().toString(36).slice(-10) + "A1!", // Random password
      });

      // 5. Update the sheet with the new official email
      const cell = String.fromCharCode(65 + officialEmailIdx) + (i + 2); // e.g., "J2"
      await updateSheetCell(serviceAccountJson, spreadsheetId, `${sheetName}!${cell}`, newUser.primaryEmail);

      // 6. Slack and Snipe-IT integration
      await inviteToSlack(newUser.primaryEmail, fullName);

      // Snipe-IT integration (placeholder)
      // await createSnipeITAccount(newUser.primaryEmail, fullName);
    }
  }
}

// Snipe-IT account creation placeholder
export async function createSnipeITAccount(email: string, fullName: string) {
  // TODO: Implement Snipe-IT API integration here
  // Use Snipe-IT API token and endpoint from .env
  // Example: POST /api/v1/users with { username: email, name: fullName, ... }
  console.log(`Snipe-IT account creation for ${email} (${fullName}) would be triggered here.`);
}

// Slack invite function (using Slack Web API)
import fetch from "node-fetch";
const SLACK_API_TOKEN = process.env.SLACK_API_TOKEN;

export async function inviteToSlack(email: string, fullName: string) {
  if (!SLACK_API_TOKEN) {
    console.warn("SLACK_API_TOKEN not set, skipping Slack invite.");
    return;
  }
  const response = await fetch("https://slack.com/api/users.admin.invite", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${SLACK_API_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      email,
      real_name: fullName,
      resend: true
    })
  });
  const data: any = await response.json();
  if (!data.ok) {
    console.error("Failed to invite to Slack:", data.error);
    throw new Error("Failed to invite to Slack: " + data.error);
  }
  return data;
}
