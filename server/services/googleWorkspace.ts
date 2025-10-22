// Google Workspace Admin SDK integration
import { google } from "googleapis";

// Create admin directory client using service account with domain-wide delegation
export function getAdminDirectoryClient(
  serviceAccountJson: string,
  subject: string
) {
  try {
    const key = JSON.parse(serviceAccountJson);
    const jwt = new google.auth.JWT({
      email: key.client_email,
      key: key.private_key,
      scopes: ["https://www.googleapis.com/auth/admin.directory.user"],
      subject: subject
    });
    return google.admin({ version: "directory_v1", auth: jwt });
  } catch (error) {
    console.error("Failed to create Google Workspace admin client:", error);
    throw new Error("Failed to initialize Google Workspace client");
  }
}

// Create a new Google Workspace user
export async function createUser(
  adminClient: any,
  userPayload: {
    primaryEmail: string;
    name: {
      givenName: string;
      familyName: string;
    };
    password: string;
    orgUnitPath?: string;
  }
) {
  try {
    const response = await adminClient.users.insert({
      requestBody: userPayload,
    });
    return response.data;
  } catch (error: any) {
    console.error("Failed to create Google Workspace user:", error);
    throw new Error(
      error.message || "Failed to create Google Workspace user"
    );
  }
}

// Suspend a Google Workspace user
export async function suspendUser(adminClient: any, userKey: string) {
  try {
    const response = await adminClient.users.update({
      userKey,
      requestBody: { suspended: true },
    });
    return response.data;
  } catch (error: any) {
    console.error("Failed to suspend Google Workspace user:", error);
    throw new Error(error.message || "Failed to suspend user");
  }
}

// Reactivate a Google Workspace user
export async function reactivateUser(adminClient: any, userKey: string) {
  try {
    const response = await adminClient.users.update({
      userKey,
      requestBody: { suspended: false },
    });
    return response.data;
  } catch (error: any) {
    console.error("Failed to reactivate Google Workspace user:", error);
    throw new Error(error.message || "Failed to reactivate user");
  }
}

// Check if email exists in Google Workspace
export async function checkEmailExists(
  adminClient: any,
  email: string
): Promise<boolean> {
  try {
    await adminClient.users.get({ userKey: email });
    return true;
  } catch (error: any) {
    if (error.code === 404) {
      return false;
    }
    throw error;
  }
}

export async function generateUniqueEmail(
  adminClient: any,
  baseEmail: string,
  maxAttempts: number = 10
): Promise<string> {
  const [localPart, domain] = baseEmail.split("@");

  // Try base email first
  const exists = await checkEmailExists(adminClient, baseEmail);
  if (!exists) {
    return baseEmail;
  }

  // Try with numeric suffixes
  for (let i = 1; i <= maxAttempts; i++) {
    const candidateEmail = `${localPart}${i}@${domain}`;
    const exists = await checkEmailExists(adminClient, candidateEmail);
    if (!exists) {
      return candidateEmail;
    }
  }

  throw new Error(
    `Failed to generate unique email after ${maxAttempts} attempts`
  );
}

// Google Sheets API: Fetch data from a spreadsheet
export async function fetchSheetData(
  serviceAccountJson: string,
  spreadsheetId: string,
  range: string
): Promise<any[][]> {
  try {
    const key = JSON.parse(serviceAccountJson);
    const jwt = new google.auth.JWT({
      email: key.client_email,
      key: key.private_key,
      scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"]
    });
    const sheets = google.sheets({ version: "v4", auth: jwt });
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range,
    });
    return response.data.values || [];
  } catch (error) {
    console.error("Failed to fetch data from Google Sheets:", error);
    throw new Error("Failed to fetch data from Google Sheets");
  }
}
