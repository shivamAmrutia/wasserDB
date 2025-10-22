import "dotenv/config";
import request from "supertest";
import express from "express";
import session from "express-session";
import { registerRoutes } from "../routes";
import { setupAuth } from "../auth";
import { describe, expect, it, beforeAll, afterAll } from '@jest/globals';
import { db, closePool } from "../db";
import { admin } from "../../shared/schema";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";
import { initializeDatabase } from "../init-db";
import { Server } from "http";

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'supersecretesession123';

let app: express.Express;
let server: Server;
let authenticatedAgent: ReturnType<typeof request.agent>;

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

// Function to clear all tables except admin
async function clearTestTables() {
  // Delete in correct order to handle foreign key constraints
  await db.delete(admin);
}

async function createAdminUser() {
  const hashedPassword = await hashPassword("admin");
  await db.insert(admin).values({
    username: "admin",
    password: hashedPassword
  });
}

beforeAll(async () => {
  console.log("Starting test setup...");
  
  // Initialize database with tables
  await initializeDatabase();
  console.log("Database initialized with tables");
  
  // Clear all test tables before running tests
  await clearTestTables();
  console.log("Test tables cleared");
  
  // Create admin user
  await createAdminUser();
  console.log("Admin user created");

  app = express();
  app.use(express.json());
  app.use(session({
    secret: process.env.SESSION_SECRET as string,
    resave: false,
    saveUninitialized: false
  }));
  
  setupAuth(app);
  server = await registerRoutes(app);
  
  // Start the server listening on a test port
  await new Promise<void>(resolve => {
    server.listen(0, () => {
      console.log("Test server started on random port");
      resolve();
    });
  });
  
  console.log("App and routes set up");

  // Create an authenticated agent for all tests
  authenticatedAgent = request.agent(server);
  const login = await authenticatedAgent
    .post("/api/login")
    .send({ username: "admin", password: "admin" });
  
  if (login.statusCode !== 200) {
    throw new Error("Failed to authenticate for tests");
  }
  console.log("Test setup complete");
});

afterAll(async () => {
  // Create a new authenticated agent for the reset
  const resetAgent = request.agent(server);
  await resetAgent
    .post("/api/login")
    .send({ username: "admin", password: "newAdminPassword" });

  // Reset password back to "admin"
  await resetAgent
    .post("/api/change-password")
    .send({
      currentPassword: "newAdminPassword",
      newPassword: "admin"
    });

  // Clear all test tables after tests


  await clearTestTables();
  
  // Close the database connection pool
  await closePool();

  // Close the server
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });
});

describe("Authentication", () => {
  // Set timeout for all tests in this describe block
  // jest.setTimeout(30000); // 30 seconds

  it("should reject unauthenticated access to protected route", async () => {
    const res = await request(server).get("/api/products");
    expect(res.statusCode).toBe(401);
  });

  it("should successfully login in testing environment", async () => {
    const localAuthenticatedAgent = request.agent(server);
    const login = await localAuthenticatedAgent
      .post("/api/login")
      .send({ username: "admin", password: "admin" });
    expect(login.statusCode).toBe(200);
  }, 10000); // 10 second timeout

  it("should successfully access protected route", async () => {
    const res = await authenticatedAgent
      .get("/api/products")
      .query({ limit: 10, offset: 0 });
    
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('totalCount');
    expect(Array.isArray(res.body.data)).toBe(true);
  }, 10000); // 10 second timeout

  it("should successfully login in test environment and access protected route", async () => {
    const localAuthenticatedAgent = request.agent(server);
    const login = await localAuthenticatedAgent
      .post("/api/login")
      .send({ username: "admin", password: "admin" });
    expect(login.statusCode).toBe(200);

    // Add a small delay to ensure session is properly set
    await new Promise(resolve => setTimeout(resolve, 100));

    const res = await localAuthenticatedAgent
      .get("/api/products")
      .query({ limit: 10, offset: 0 });
    
    expect(res.statusCode).toBe(200);
  }, 10000); // 10 second timeout

  it("should be able to get current user info when authenticated", async () => {
    const res = await authenticatedAgent.get("/api/user");
    expect(res.statusCode).toBe(200);
    expect(res.body.username).toBe("admin");
  });

  it("should not be able to get current user info when unauthenticated", async () => {
    const res = await request(server).get("/api/user");
    expect(res.statusCode).toBe(401);
  });

  it("should not login with wrong credentials", async () => {
    const res = await request(server)
      .post("/api/login")
      .send({ username: "wrong", password: "wrong" });

    expect(res.statusCode).toBe(401);
  });

  it("should not be able to change password when unauthenticated", async () => {
    const res = await request(server)
      .post("/api/change-password")
      .send({
        currentPassword: "wrong",
        newPassword: "newpass123"
      });
    expect(res.statusCode).toBe(401);
  });

  it("should not be able to change password with wrong current password", async () => {
    const res = await authenticatedAgent
      .post("/api/change-password")
      .send({
        currentPassword: "wrong",
        newPassword: "newpass123"
      });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Current password is incorrect");
  });

  it("should be able to change password with correct current password", async () => {
    const res = await authenticatedAgent
      .post("/api/change-password")
      .send({
        currentPassword: "admin", // default password from init-db
        newPassword: "newAdminPassword"
      });
    expect(res.statusCode).toBe(200);
  });

  it("should be able to login with new password", async () => {
    const res = await request(server)
      .post("/api/login")
      .send({ username: "admin", password: "newAdminPassword" });
    expect(res.statusCode).toBe(200);
  });

  it("should logout and deny further access", async () => {
    const agent = request.agent(server);

    await agent
      .post("/api/login")
      .send({ username: "admin", password: "admin" });

    const logout = await agent.post("/api/logout");
    expect(logout.statusCode).toBe(200);

    const res = await agent.get("/api/products");
    expect(res.statusCode).toBe(401);
  });
});