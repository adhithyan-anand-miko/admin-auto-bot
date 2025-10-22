import "dotenv/config";
import { google } from "googleapis";

async function main() {
  const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON!;
  if (!serviceAccountJson) {
    console.error("Missing GOOGLE_SERVICE_ACCOUNT_JSON in .env");
    process.exit(1);
  }

  const key = JSON.parse(serviceAccountJson);
  const jwt = new google.auth.JWT({
    email: key.client_email,
    key: key.private_key,
    scopes: [
      "https://www.googleapis.com/auth/admin.directory.customer.readonly",
      "https://www.googleapis.com/auth/apps.licensing"
    ],
    subject: process.env.GOOGLE_ADMIN_ACCOUNT // domain-wide delegation
  });

  // The Licensing API does not have a direct skus.list method in the Node.js client.
  // Instead, you can use the REST endpoint directly.
  const productId = "Google-Workspace";
  const url = `https://licensing.googleapis.com/apps/licensing/v1/product/${productId}/skus`;

  const res = await jwt.request({ url });
  const data = res.data as any;
  if (!data.items || data.items.length === 0) {
    console.log("No SKUs found for product:", productId);
    return;
  }
  console.log(`Available SKUs for productId "${productId}":`);
  for (const sku of data.items) {
    console.log(`- skuId: ${sku.skuId}, skuName: ${sku.skuName}, skuDescription: ${sku.skuDescription}`);
  }
}

main().catch((err) => {
  console.error("SKU listing failed:", err);
  process.exit(1);
});
