import "dotenv/config";
import { google } from "googleapis";

async function main() {
  const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON!;
  const customerId = process.env.GOOGLE_CUSTOMER_ID || "my_customer";
  const adminEmail = process.env.GOOGLE_ADMIN_ACCOUNT;

  if (!serviceAccountJson || !adminEmail) {
    console.error("❌ Missing required env vars (.env needs GOOGLE_SERVICE_ACCOUNT_JSON and GOOGLE_ADMIN_ACCOUNT)");
    process.exit(1);
  }

  const key = JSON.parse(serviceAccountJson);

  // JWT auth with domain-wide delegation
  const jwt = new google.auth.JWT({
    email: key.client_email,
    key: key.private_key,
    scopes: ["https://www.googleapis.com/auth/apps.licensing"],
    subject: adminEmail,
  });

  const licensing = google.licensing({ version: "v1", auth: jwt });

  // ✅ Product ID for modern Google Workspace subscriptions
  const productId = "Google-Workspace";

  // ✅ SKUs that exist in your org
  const skus = [
    { name: "Google Workspace Frontline Starter", skuId: "1010020032" },
    { name: "Google Workspace Enterprise Starter", skuId: "1010020033" },
    { name: "Google Workspace Business Starter", skuId: "1010020027" },
  ];

  console.log(`\n🔍 Checking license assignments for customer: ${customerId}\n`);

  for (const { name, skuId } of skus) {
    try {
      const res = await licensing.licenseAssignments.listForProductAndSku({
        productId,
        skuId,
        customerId,
        maxResults: 500,
      });

      const items = res.data.items || [];
      console.log(`📦 ${name}: ${items.length} assigned`);
      items.forEach((i) => console.log(`   👤 ${i.userId}`));
    } catch (err: any) {
      if (err.code === 404) {
        console.warn(`⚠️  ${name}: SKU not found for this customer (may not be active).`);
      } else {
        console.error(`❌ ${name} failed: ${err.message}`);
      }
    }
  }

  console.log("\n✅ Done.\n");
}

main().catch((err) => {
  console.error("💥 Fatal error:", err.message);
  process.exit(1);
});
