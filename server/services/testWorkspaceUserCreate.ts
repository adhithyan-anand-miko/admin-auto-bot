import "dotenv/config";
import { getAdminDirectoryClient, createUser } from "./googleWorkspace";

async function main() {
  const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON!;
  const adminAccount = process.env.GOOGLE_ADMIN_ACCOUNT!;
  const testEmail = process.env.TEST_WORKSPACE_EMAIL || "testuser.autobot@scaler.com";
  const givenName = process.env.TEST_WORKSPACE_GIVEN_NAME || "Test";
  const familyName = process.env.TEST_WORKSPACE_FAMILY_NAME || "Autobot";
  const password = process.env.TEST_WORKSPACE_PASSWORD || Math.random().toString(36).slice(-10) + "A1!";

  if (!serviceAccountJson || !adminAccount) {
    console.error("Missing GOOGLE_SERVICE_ACCOUNT_JSON or GOOGLE_ADMIN_ACCOUNT in .env");
    process.exit(1);
  }

  const adminClient = getAdminDirectoryClient(serviceAccountJson, adminAccount);

  try {
    const user = await createUser(adminClient, {
      primaryEmail: testEmail,
      name: { givenName, familyName },
      password,
      changePasswordAtNextLogin: true
    });
    console.log("User created successfully:", user);

    // Send Gmail notification
    const { sendGmailNotification } = await import("./gmailNotify");
    await sendGmailNotification({
      subject: "Workspace User Created",
      text: `User created: ${testEmail}\nName: ${givenName} ${familyName}\nTime: ${new Date().toISOString()}`
    });
  } catch (err: any) {
    console.error("Failed to create Google Workspace user:", err.message || err);
  }
}

main().catch((err) => {
  console.error("Workspace user creation test failed:", err);
  process.exit(1);
});
