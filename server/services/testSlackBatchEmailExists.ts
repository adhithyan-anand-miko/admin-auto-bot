import "dotenv/config";
import fetch from "node-fetch";
import fs from "fs";

const SLACK_API_TOKEN = process.env.SLACK_API_TOKEN;

async function getAllSlackUsers(): Promise<any[]> {
  if (!SLACK_API_TOKEN) {
    console.error("SLACK_API_TOKEN not set in .env");
    process.exit(1);
  }
  let users: any[] = [];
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
    users = users.concat(data.members);
    cursor = data.response_metadata?.next_cursor;
  } while (cursor);
  return users;
}

function readEmailsFromFile(filePath: string): string[] {
  const content = fs.readFileSync(filePath, "utf-8");
  return content.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}

async function main() {
  // Usage: npx tsx server/services/testSlackBatchEmailExists.ts email1@example.com ... OR --file emails.txt
  const args = process.argv.slice(2);
  let emails: string[] = [];
  if (args[0] === "--file" && args[1]) {
    emails = readEmailsFromFile(args[1]);
  } else {
    emails = args;
  }
  if (emails.length === 0) {
    console.error("Usage: npx tsx server/services/testSlackBatchEmailExists.ts email1@example.com ... OR --file emails.txt");
    process.exit(1);
  }

  const users = await getAllSlackUsers();
  const emailSet = new Set(users.map(u => u.profile?.email?.toLowerCase()).filter(Boolean));

  for (const email of emails) {
    if (emailSet.has(email.toLowerCase())) {
      console.log(`Email ${email} exists in Slack workspace.`);
    } else {
      console.log(`Email ${email} does NOT exist in Slack workspace.`);
    }
  }
}

main().catch((err) => {
  console.error("Batch Slack email existence check failed:", err);
  process.exit(1);
});
