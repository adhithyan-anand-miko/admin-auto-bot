import "dotenv/config";
import fetch from "node-fetch";
import cron from "node-cron";
import { pool } from "../db";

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

async function insertSlackUser(user: any) {
  const profile = user.profile || {};
  await pool.query(
    `INSERT INTO slack_cache (
      slack_user_id, team_id, name, real_name, display_name, email, is_admin, is_owner, is_primary_owner,
      is_restricted, is_ultra_restricted, is_bot, deleted, updated, image_24, image_48, image_192, title, phone, last_updated
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, NOW()
    )`,
    [
      user.id,
      user.team_id,
      user.name,
      profile.real_name,
      profile.display_name,
      profile.email,
      user.is_admin,
      user.is_owner,
      user.is_primary_owner,
      user.is_restricted,
      user.is_ultra_restricted,
      user.is_bot,
      user.deleted,
      user.updated,
      profile.image_24,
      profile.image_48,
      profile.image_192,
      profile.title,
      profile.phone
    ]
  );
}

async function updateSlackUserListCache() {
  console.log(`[${new Date().toISOString()}] Truncating slack_cache table...`);
  await pool.query("TRUNCATE TABLE slack_cache;");
  console.log(`[${new Date().toISOString()}] Fetching Slack user list...`);
  const users = await getAllSlackUsers();
  if (!users.length) {
    console.warn(`[${new Date().toISOString()}] No users fetched from Slack. Skipping cache update.`);
    return;
  }
  console.log(`[${new Date().toISOString()}] Truncating slack_cache table...`);
  await pool.query("TRUNCATE TABLE slack_cache;");
  for (const user of users) {
    await insertSlackUser(user);
  }
  console.log(`[${new Date().toISOString()}] Slack user list cache updated (${users.length} users).`);
}

// Schedule the job to run every 30 minutes
cron.schedule("*/30 * * * *", () => {
  updateSlackUserListCache().catch(err => {
    console.error("Slack user list cache update failed:", err);
  });
});

// Run immediately on script start
updateSlackUserListCache().catch(err => {
  console.error("Slack user list cache update failed:", err);
});
