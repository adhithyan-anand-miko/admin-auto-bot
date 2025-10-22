
import "dotenv/config";
import fetch from "node-fetch";

const SLACK_API_TOKEN = process.env.SLACK_API_TOKEN;

async function emailExists(email: string): Promise<boolean> {
  if (!SLACK_API_TOKEN) {
    console.error("SLACK_API_TOKEN not set in .env");
    process.exit(1);
  }
  let cursor: string | undefined = undefined;
  do {
    const url = new URL("https://slack.com/api/users.list");
    if (cursor) url.searchParams.set("cursor", cursor);
    url.searchParams.set("limit", "200");
    const response = await fetch(url.toString(), {
      headers: { "Authorization": `Bearer ${SLACK_API_TOKEN}` }
    });
    const data: any = await response.json();
    if (!data.ok) {
      console.error("Slack API error:", data.error);
      process.exit(1);
    }
    for (const user of data.members) {
      if (user.profile && user.profile.email && user.profile.email.toLowerCase() === email.toLowerCase()) {
        return true;
      }
    }
    cursor = data.response_metadata?.next_cursor;
  } while (cursor);
  return false;
}

// Usage: npx tsx server/services/testSlackEmailExists.ts test@example.com
const [,, email] = process.argv;
if (!email) {
  console.error("Usage: npx tsx server/services/testSlackEmailExists.ts test@example.com");
  process.exit(1);
}
emailExists(email).then(exists => {
  if (exists) {
    console.log(`Email ${email} exists in Slack workspace.`);
  } else {
    console.log(`Email ${email} does NOT exist in Slack workspace.`);
  }
});
