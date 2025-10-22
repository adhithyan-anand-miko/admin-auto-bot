import "dotenv/config";
import { google } from "googleapis";

export async function sendGmailNotification({
  to = "adhithyan.pa@scaler.com",
  subject,
  text,
}: {
  to?: string;
  subject: string;
  text: string;
}) {
  const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON!;
  const adminAccount = process.env.GOOGLE_ADMIN_ACCOUNT!;

  if (!serviceAccountJson || !adminAccount) {
    throw new Error("Missing GOOGLE_SERVICE_ACCOUNT_JSON or GOOGLE_ADMIN_ACCOUNT in .env");
  }

  const key = JSON.parse(serviceAccountJson);
  const jwt = new google.auth.JWT({
    email: key.client_email,
    key: key.private_key,
    scopes: ["https://www.googleapis.com/auth/gmail.send"],
    subject: adminAccount // domain-wide delegation
  });

  const gmail = google.gmail({ version: "v1", auth: jwt });

  // Build the raw email
  const message = [
    `To: ${to}`,
    `From: ${adminAccount}`,
    `Subject: ${subject}`,
    "",
    text
  ].join("\n");

  const encodedMessage = Buffer.from(message)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  await gmail.users.messages.send({
    userId: "me",
    requestBody: {
      raw: encodedMessage
    }
  });
  console.log(`Notification email sent to ${to}`);
}
