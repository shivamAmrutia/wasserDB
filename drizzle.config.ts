import { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_URL && !(process.env.NODE_ENV === 'test' && process.env.TEST_DATABASE_URL)) {
  throw new Error("DATABASE_URL or TEST_DATABASE_URL must be set; ensure the database is provisioned");
}

const dbUrl = process.env.NODE_ENV === 'test' ? process.env.TEST_DATABASE_URL! : process.env.DATABASE_URL!;

console.log("** ./drizzle.config.ts **");
console.log("Using database URL:", process.env.DATABASE_URL);
console.log("Using test database URL:", process.env.TEST_DATABASE_URL);
console.log("NODE_ENV:", process.env.NODE_ENV);

// THIS MIGHT BE THE ISSUE WITH SSL CONNECTION ON THE SERVER
export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: dbUrl,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : false,
  },
});
