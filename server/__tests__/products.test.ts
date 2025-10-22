import "dotenv/config";
import request from "supertest";
import express from "express";
import session from "express-session";
import { registerRoutes } from "../routes";
import { setupAuth } from "../auth";
import { describe, expect, it, beforeAll, afterAll } from '@jest/globals';
import { db, closePool } from "../db";
import { products, admin } from "../../shared/schema";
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
  await db.delete(products);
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
  await clearTestTables();
  
  // Close the database connection pool
  await closePool();

  // Close the server
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });
});

describe("Product Management", () => {
  describe("POST /api/products", () => {
    it("should create new product when authenticated", async () => {
      const newProduct = {
        "name": "test name",
        "description": "test Desc",
        "category": "Electronics",
        "brand": "apple",
        "model": "m4"
      };

      const res = await authenticatedAgent
        .post("/api/products")
        .send(newProduct);

      expect(res.statusCode).toBe(201);
      expect(res.body.name).toBe(newProduct.name);
      expect(res.body.description).toBe(newProduct.description);
      expect(res.body.category).toBe(newProduct.category);
      expect(res.body.brand).toBe(newProduct.brand);
      expect(res.body.model).toBe(newProduct.model);
    }, 10000);


    it("should reject invalid product data", async () => {
      const invalidProduct = {
        name: "",
        description: "Test Desc, item has quantaty feild",
        quantity: 10,
        brand: "",
        model: ""
      };

      const res = await authenticatedAgent
        .post("/api/products")
        .send(invalidProduct);

      expect(res.statusCode).toBe(400);
    });

    it("should reject unauthenticated creation", async () => {
      const res = await request(server)
        .post("/api/products")
        .send({
          "name": "test name",
          "description": "test Desc",
          "category": "Electronics",
          "brand": "apple",
          "model": "m4"
        });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("GET /api/products", () => {
    it("should get all products when authenticated", async () => {
      const res = await authenticatedAgent
        .get("/api/products")
        .query({ limit: 10, offset: 0 });
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('totalCount');
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should reject unauthenticated access", async () => {
      const res = await request(server).get("/api/products");
      expect(res.statusCode).toBe(401);
    });
  });

  describe("GET /api/products/:id", () => {
    let testProductId: number;

    beforeAll(async () => {
      // Create a test product to use in these tests
      const createRes = await authenticatedAgent
        .post("/api/products")
        .send({
          "name": "test name",
          "description": "test Desc",
          "category": "Electronics",
          "brand": "apple",
          "model": "m4"
        });
      
      if (createRes.statusCode === 201) {
        testProductId = createRes.body.id;
      } else {
        const errorMessage = createRes.body?.message || "Unknown error";
        throw new Error(`Failed to create test product: ${errorMessage} (Status: ${createRes.statusCode})`);
      }
    });

    it("should get product by id when authenticated", async () => {
      const res = await authenticatedAgent.get(`/api/products/${testProductId}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.id).toBe(testProductId);
    });

    it("should return 404 for non-existent product", async () => {
      const res = await authenticatedAgent.get("/api/products/99999");
      expect(res.statusCode).toBe(404);
    });

    it("should reject unauthenticated access", async () => {
      const res = await request(server).get(`/api/products/${testProductId}`);
      expect(res.statusCode).toBe(401);
    });
  });

  describe("PATCH /api/products/:id", () => {
    let testProductId: number;

    beforeAll(async () => {
      // Create a test product to update
      const createRes = await authenticatedAgent
        .post("/api/products")
        .send({
          "name": "test name",
          "description": "test Desc",
          "category": "Electronics",
          "brand": "apple",
          "model": "m4"
        });
      
      if (createRes.statusCode === 201) {
        testProductId = createRes.body.id;
      } else {
        throw new Error("Failed to create test product for update");
      }
    });

    it("should update product when authenticated", async () => {
      const updates = {
        name: "Updated Name authenticated",
        description: "Updated Description authenticated"
      };

      const res = await authenticatedAgent
        .patch(`/api/products/${testProductId}`)
        .send(updates);

      expect(res.statusCode).toBe(200);
      expect(res.body.name).toBe(updates.name);
      expect(res.body.description).toBe(updates.description);
    });

    it("should return 404 when updating non-existent product", async () => {
      const res = await authenticatedAgent
        .patch("/api/products/99999")
        .send({ name: "Updated Name non-existent product" });

      expect(res.statusCode).toBe(404);
    });

    it("should reject unauthenticated updates", async () => {
      const res = await request(server)
        .patch(`/api/products/${testProductId}`)
        .send({ name: "Updated Name unauthenticated" });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("DELETE /api/products/:id", () => {
    let testProductId: number;

    beforeAll(async () => {
      console.log("Starting delete test product creation...");
      try {
        // Check authentication state
        const authCheck = await authenticatedAgent.get("/api/user");
        console.log("Auth check status:", authCheck.statusCode);
        if (authCheck.statusCode !== 200) {
          throw new Error("Authentication check failed before creating test product");
        }

        // Create a test product to delete
        const createRes = await authenticatedAgent
          .post("/api/products")
          .send({
            "name": "test name",
            "description": "test Desc",
            "category": "Electronics",
            "brand": "apple",
            "model": "m4"
          });
        
        console.log("Create product response status:", createRes.statusCode);
        console.log("Create product response body:", createRes.body);
        
        if (createRes.statusCode === 201) {
          testProductId = createRes.body.id;
          console.log("Successfully created test product with ID:", testProductId);
        } else {
          throw new Error(`Failed to create test product. Status: ${createRes.statusCode}, Body: ${JSON.stringify(createRes.body)}`);
        }
      } catch (error) {
        console.error("Error in delete test setup:", error);
        throw error;
      }
    });

    it("should delete product when authenticated", async () => {
      const res = await authenticatedAgent.delete(`/api/products/${testProductId}`);
      expect(res.statusCode).toBe(204);

      // Verify product is deleted
      const getRes = await authenticatedAgent.delete(`/api/products/${testProductId}`);
      expect(getRes.statusCode).toBe(404);
    });

    it("should return 404 when deleting non-existent product", async () => {
      const res = await authenticatedAgent.delete("/api/products/99999");
      expect(res.statusCode).toBe(404);
    });

    it("should reject unauthenticated deletion", async () => {
      const res = await request(server).delete(`/api/products/${testProductId}`);
      expect(res.statusCode).toBe(401);
    });
  });
}); 