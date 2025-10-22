import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@shared/schema";

console.log("db.ts: Starting database configuration...");
console.log("db.ts: NODE_ENV =", process.env.NODE_ENV);

const dbUrl =
  process.env.NODE_ENV === "test"
    ? process.env.TEST_DATABASE_URL
    : process.env.DATABASE_URL;

console.log("db.ts: Using database URL:", dbUrl ? "URL exists" : "No URL found");

if (!dbUrl) {
  throw new Error("DATABASE_URL or TEST_DATABASE_URL is not set");
}

// For Heroku Postgres, we need SSL with rejectUnauthorized: false
// In development, we may not need SSL
const poolConfig: pg.PoolConfig = {
  connectionString: dbUrl,
};

// Add SSL configuration for production environments like Heroku
if (process.env.NODE_ENV === 'production') {
  console.log("db.ts: Configuring SSL for production");
  poolConfig.ssl = {
    rejectUnauthorized: false
  };
}

console.log("db.ts: Creating database pool...");
const pool = new pg.Pool(poolConfig);

console.log("db.ts: Initializing Drizzle with schema...");
export const db = drizzle(pool, { schema });

// Function to close the database connection pool
export async function closePool() {
  console.log("db.ts: Closing database pool...");
  await pool.end();
}