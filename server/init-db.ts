import pg from "pg";
import * as schema from "@shared/schema";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";

// Make sure we have a DATABASE_URL
const dbUrl = process.env.NODE_ENV === "test" 
  ? process.env.TEST_DATABASE_URL 
  : process.env.DATABASE_URL;

if (!dbUrl) {
  throw new Error("DATABASE_URL or TEST_DATABASE_URL is not set");
}

export async function initializeDatabase() {
  console.log("Initializing database...");
  
  // Configure PostgreSQL connection with SSL only for production
  const poolConfig: pg.PoolConfig = {
    connectionString: dbUrl,
    // Only use SSL in production environment
    ...(process.env.NODE_ENV === "production" && {
      ssl: {
        rejectUnauthorized: false
      }
    })
  };

  const pool = new pg.Pool(poolConfig);
  const db = drizzle(pool, { schema });

  try {
    // Create all tables defined in the schema
    console.log("Creating tables...");
    
    // Define the SQL for creating tables
    const createTablesSQL = `
      -- Create tables if they don't exist
      CREATE TABLE IF NOT EXISTS admin (
        id SERIAL PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        otp_password TEXT
      );

      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL,
        brand TEXT NOT NULL,
        model TEXT NOT NULL,
        is_deleted BOOLEAN NOT NULL DEFAULT FALSE
      );

      CREATE TABLE IF NOT EXISTS staff (
        id SERIAL PRIMARY KEY,
        netid TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        number TEXT NOT NULL,
        date_of_joining TIMESTAMP NOT NULL,
        location TEXT NOT NULL,
        office_number TEXT NOT NULL,
        is_deleted BOOLEAN NOT NULL DEFAULT FALSE
      );

      CREATE TABLE IF NOT EXISTS assets (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id),
        identification_number TEXT NOT NULL UNIQUE,
        description TEXT,
        purchase_date TIMESTAMP NOT NULL,
        status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'checkedout', 'retired', 'lost', 'damaged', 'in_repair', 'broken')),
        location TEXT NOT NULL CHECK (location IN ('MANHATTAN', 'BROOKLYN')),
        assigned_to_id INTEGER REFERENCES staff(id),
        status_change_date TIMESTAMP NOT NULL,
        is_deleted BOOLEAN NOT NULL DEFAULT FALSE
      );

      CREATE TABLE IF NOT EXISTS asset_history (
        id SERIAL PRIMARY KEY,
        asset_id INTEGER NOT NULL REFERENCES assets(id),
        staff_id INTEGER NOT NULL REFERENCES staff(id),
        assigned_at TIMESTAMP NOT NULL,
        returned_at TIMESTAMP,
        notes TEXT
      );

      CREATE TABLE IF NOT EXISTS activity_logs (
        id SERIAL PRIMARY KEY,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id INTEGER,
        timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        description TEXT
      );
    `;

    // Execute the SQL
    await pool.query(createTablesSQL);
    
    // Check if admin user exists, create if not
    const adminCheck = await pool.query("SELECT * FROM admin WHERE username = 'admin'");
    if (adminCheck.rows.length === 0) {
      console.log("Creating default admin user...");
      await pool.query(
        "INSERT INTO admin (username, password) VALUES ($1, $2)",
        ['admin', '48aefe87bf572e74f24f9cfadb18fbe28c640a5017ab025dea77671322dc1c2f.ae55c1cb525dd4d16ea71ef9b58625c4']
      );
    }

    console.log("Database initialization complete!");
  } catch (error) {
    console.error("Error initializing database:", error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Only run initialization if this file is executed directly
if (require.main === module) {
  initializeDatabase().catch(error => {
    console.error("Database initialization failed:", error);
    process.exit(1);
  });
}