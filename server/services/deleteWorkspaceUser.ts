import "dotenv/config";
import { google } from "googleapis";

async function main() {
  const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON!;
  const adminAccount = process.env.GOOGLE_ADMIN_ACCOUNT!;
  const transferTo = "adhithyan.pa@scaler.com";
  const [,, userEmail] = process.argv;

  if (!serviceAccountJson || !adminAccount) {
    console.error("Missing GOOGLE_SERVICE_ACCOUNT_JSON or GOOGLE_ADMIN_ACCOUNT in .env");
    process.exit(1);
  }
  if (!userEmail) {
    console.error("Usage: npx tsx server/services/deleteWorkspaceUser.ts user.to.delete@yourdomain.com");
    process.exit(1);
  }

  const key = JSON.parse(serviceAccountJson);
  const jwt = new google.auth.JWT({
    email: key.client_email,
    key: key.private_key,
    scopes: [
      "https://www.googleapis.com/auth/admin.directory.user",
      "https://www.googleapis.com/auth/drive"
    ],
    subject: adminAccount // domain-wide delegation
  });

  const admin = google.admin({ version: "directory_v1", auth: jwt });

  try {
    const res = await admin.users.delete({
      userKey: userEmail,
      requestBody: {
        // Not used in delete, but for transfer, use the query param below
      },
      transferOwnership: true,
      transferUserId: transferTo
    } as any); // as any to allow extra params
    console.log(`User ${userEmail} deleted and Drive data transferred to ${transferTo}.`);
    console.log(res.data);
  } catch (err: any) {
    console.error("Failed to delete user or transfer data:", err.message || err);
  }
}

main().catch((err) => {
  console.error("Workspace user deletion test failed:", err);
  process.exit(1);
});
