import "dotenv/config";
import fetch from "node-fetch";

const SLACK_API_TOKEN = process.env.SLACK_API_TOKEN;

async function testSlackInvite(email: string, fullName: string) {
  if (!SLACK_API_TOKEN) {
    console.error("SLACK_API_TOKEN not set in .env");
    process.exit(1);
  }
  if (!email) {
    console.error("Please provide an email as the first argument.");
    process.exit(1);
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
  if (data.ok) {
    console.log("Slack invite sent successfully to:", email);
  } else {
    console.error("Failed to invite to Slack:", data.error);
    process.exit(1);
  }
}

// Usage: npx tsx server/services/testSlackInvite.ts test@example.com "Test User"
const [,, email, ...nameParts] = process.argv;
const fullName = nameParts.join(" ") || "Test User";
testSlackInvite(email, fullName);
