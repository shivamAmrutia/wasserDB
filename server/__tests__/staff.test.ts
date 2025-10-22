import "dotenv/config";
import request from "supertest";
import express from "express";
import session from "express-session";
import { registerRoutes } from "../routes";
import { setupAuth } from "../auth";
import { describe, expect, it, beforeAll, afterAll } from '@jest/globals';
import { db, closePool } from "../db";
import { staff, admin } from "../../shared/schema";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test_secret';

let app: express.Express;
let authenticatedAgent: ReturnType<typeof request.agent>;

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

// Function to clear all tables except admin
async function clearTestTables() {
  await db.delete(staff);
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
  // Clear all test tables before running tests
  await clearTestTables();
  
  // Create admin user
  await createAdminUser();

  app = express();
  app.use(express.json());
  app.use(session({
    secret: process.env.SESSION_SECRET as string,
    resave: false,
    saveUninitialized: false
  }));
  setupAuth(app);
  await registerRoutes(app);

  // Create an authenticated agent for all tests
  authenticatedAgent = request.agent(app);
  const login = await authenticatedAgent
    .post("/api/login")
    .send({ username: "admin", password: "admin" });
  
  if (login.statusCode !== 200) {
    throw new Error("Failed to authenticate for tests");
  }
});

afterAll(async () => {
  await clearTestTables();
  await closePool();
});

describe("GET /api/staff", () => {
  it("should get all staff when authenticated", async () => {
    const res = await authenticatedAgent.get("/api/staff");
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('totalCount');
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("should search staff when query parameter is provided", async () => {
    const res = await authenticatedAgent.get("/api/staff?q=test");
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('totalCount');
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("should reject unauthenticated access", async () => {
    const res = await request(app).get("/api/staff");
    expect(res.statusCode).toBe(401);
  });
});

describe("POST /api/staff", () => {
  it("should create new staff member when authenticated", async () => {
    const newStaff = {
      netid: "test123",
      name: "Test Staff",
      number: "1234567890",
      dateOfJoining: "01-01-2024",
      location: "MANHATTAN",
      officeNumber: "101"
    };

    const res = await authenticatedAgent
      .post("/api/staff")
      .send(newStaff);

    expect(res.statusCode).toBe(201);
    expect(res.body.name).toBe(newStaff.name);
    expect(res.body.netid).toBe(newStaff.netid);
  });

  it("should reject invalid staff data", async () => {
    const invalidStaff = {
      name: "", // Invalid empty name
      netid: "" // Invalid empty netid
    };

    const res = await authenticatedAgent
      .post("/api/staff")
      .send(invalidStaff);

    expect(res.statusCode).toBe(400);
  });

  it("should reject unauthenticated creation", async () => {
    const res = await request(app)
      .post("/api/staff")
      .send({
        name: "Test Staff",
        netid: "test123"
      });

    expect(res.statusCode).toBe(401);
  });
});

describe("GET /api/staff/:id", () => {
  let testStaffId: number;

  beforeAll(async () => {
    // Create a test staff member to use in these tests
    const createRes = await authenticatedAgent
      .post("/api/staff")
      .send({
        netid: "test456",
        name: "Test Staff Member",
        number: "9876543210",
        dateOfJoining: "01-01-2024",
        location: "MANHATTAN",
        officeNumber: "102"
      });
    
    if (createRes.statusCode === 201) {
      testStaffId = createRes.body.id;
    } else {
      const errorMessage = createRes.body?.message || "Unknown error";
      throw new Error(`Failed to create test staff: ${errorMessage} (Status: ${createRes.statusCode})`);
    }
  });

  it("should get staff member by id when authenticated", async () => {
    const res = await authenticatedAgent.get(`/api/staff/${testStaffId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.id).toBe(testStaffId);
  });

  it("should return 404 for non-existent staff member", async () => {
    const res = await authenticatedAgent.get("/api/staff/99999");
    expect(res.statusCode).toBe(404);
  });

  it("should reject unauthenticated access", async () => {
    const res = await request(app).get(`/api/staff/${testStaffId}`);
    expect(res.statusCode).toBe(401);
  });
});

describe("PATCH /api/staff/:id", () => {
  let testStaffId: number;

  beforeAll(async () => {
    // Create a test staff member to update
    const createRes = await authenticatedAgent
      .post("/api/staff")
      .send({
        netid: "test789",
        name: "Update Test Staff",
        number: "5555555555",
        dateOfJoining: "01-01-2024",
        location: "MANHATTAN",
        officeNumber: "103"
      });
    
    if (createRes.statusCode === 201) {
      testStaffId = createRes.body.id;
    } else {
      throw new Error("Failed to create test staff for update");
    }
  });

  it("should update staff member when authenticated", async () => {
    const updates = {
      name: "Updated Staff Name",
      officeNumber: "104"
    };

    const res = await authenticatedAgent
      .patch(`/api/staff/${testStaffId}`)
      .send(updates);

    expect(res.statusCode).toBe(200);
    expect(res.body.name).toBe(updates.name);
    expect(res.body.officeNumber).toBe(updates.officeNumber);
  });

  it("should return 404 when updating non-existent staff member", async () => {
    const res = await authenticatedAgent
      .patch("/api/staff/99999")
      .send({ name: "Updated Name" });

    expect(res.statusCode).toBe(404);
  });

  it("should reject unauthenticated updates", async () => {
    const res = await request(app)
      .patch(`/api/staff/${testStaffId}`)
      .send({ name: "Updated Name" });

    expect(res.statusCode).toBe(401);
  });
});

describe("DELETE /api/staff/:id", () => {
  let testStaffId: number;

  beforeAll(async () => {
    // Create a test staff member to mark as deleted
    const createRes = await authenticatedAgent
      .post("/api/staff")
      .send({
        netid: "test999",
        name: "Delete Test Staff",
        number: "1111111111",
        dateOfJoining: "01-01-2024",
        location: "MANHATTAN",
        officeNumber: "105"
      });
    
    if (createRes.statusCode === 201) {
      testStaffId = createRes.body.id;
    } else {
      throw new Error("Failed to create test staff for deletion");
    }
  });

  it("should mark staff member as deleted when authenticated", async () => {
    const res = await authenticatedAgent.delete(`/api/staff/${testStaffId}`);
    expect(res.statusCode).toBe(204);

    // Verify staff member is marked as deleted
    const getRes = await authenticatedAgent.get(`/api/staff/${testStaffId}`);
    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.isDeleted).toBe(true);
  });

  it("should return 404 when marking non-existent staff member as deleted", async () => {
    const res = await authenticatedAgent.delete("/api/staff/99999");
    expect(res.statusCode).toBe(404);
  });

  it("should reject unauthenticated marking as deleted", async () => {
    const res = await request(app).delete(`/api/staff/${testStaffId}`);
    expect(res.statusCode).toBe(401);
  });
});

describe("GET /api/staff/:id/assets", () => {
  let testStaffId: number;

  beforeAll(async () => {
    // Create a test staff member to get assets for
    const createRes = await authenticatedAgent
      .post("/api/staff")
      .send({
        netid: "test777",
        name: "Assets Test Staff",
        number: "2222222222",
        dateOfJoining: "01-01-2024",
        location: "MANHATTAN",
        officeNumber: "106"
      });
    
    if (createRes.statusCode === 201) {
      testStaffId = createRes.body.id;
    } else {
      throw new Error("Failed to create test staff for assets test");
    }
  });

  it("should get assets assigned to staff member when authenticated", async () => {
    const res = await authenticatedAgent.get(`/api/staff/${testStaffId}/assets`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("should return 404 for non-existent staff member's assets", async () => {
    const res = await authenticatedAgent.get("/api/staff/99999/assets");
    expect(res.statusCode).toBe(404);
  });

  it("should reject unauthenticated access to staff assets", async () => {
    const res = await request(app).get(`/api/staff/${testStaffId}/assets`);
    expect(res.statusCode).toBe(401);
  });
}); 