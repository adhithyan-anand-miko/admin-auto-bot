import { runOnboardingAutomation } from "./onboardingAutomation";
import "dotenv/config";

async function main() {
  const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON!;
  const spreadsheetId = process.env.GOOGLE_SHEET_ID!;
  const sheetRange = process.env.GOOGLE_SHEET_RANGE || "Sheet1!A1:Z1000";
  const adminAccount = process.env.GOOGLE_ADMIN_ACCOUNT!;

  if (!serviceAccountJson || !spreadsheetId || !adminAccount) {
    console.error("Missing required environment variables.");
    process.exit(1);
  }

  await runOnboardingAutomation({
    serviceAccountJson,
    spreadsheetId,
    sheetRange,
    adminAccount,
  });

  console.log("Onboarding automation run complete.");
}

main().catch((err) => {
  console.error("Onboarding automation failed:", err);
  process.exit(1);
});
