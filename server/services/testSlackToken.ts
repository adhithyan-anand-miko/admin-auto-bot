import "dotenv/config";
import fetch from "node-fetch";

const SLACK_API_TOKEN = process.env.SLACK_API_TOKEN;

async function testSlackToken() {
  if (!SLACK_API_TOKEN) {
    console.error("SLACK_API_TOKEN not set in .env");
    process.exit(1);
  }
  const response = await fetch("https://slack.com/api/auth.test", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${SLACK_API_TOKEN}`,
      "Content-Type": "application/x-www-form-urlencoded"
    }
  });
  const data = await response.json();
  if (data.ok) {
    console.log("Slack API token is valid. Connected as:", data.user);
  } else {
    console.error("Slack API token is invalid:", data.error);
    process.exit(1);
  }
}

testSlackToken();
