import 'dotenv/config'
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function testConnection() {
  try {
    const client = await pool.connect();
    const res = await client.query("SELECT 1 as test");
    console.log("DB connection successful:", res.rows);
    client.release();
    process.exit(0);
  } catch (err) {
    console.error("DB connection failed:", err);
    process.exit(1);
  }
}

testConnection();
