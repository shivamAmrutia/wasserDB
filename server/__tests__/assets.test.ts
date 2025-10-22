import "dotenv/config";
import request from "supertest";
import express from "express";
import session from "express-session";
import { registerRoutes } from "../routes";
import { setupAuth } from "../auth";
import { describe, expect, it, beforeAll, afterAll } from '@jest/globals';
import { db, closePool } from "../db";
import { assets, products, admin } from "../../shared/schema";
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

// Helper function to format dates in MM-DD-YYYY format
function formatDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const year = date.getFullYear();
  return `${month}-${day}-${year}`;
}

const today = formatDate(new Date());

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

// Function to clear all tables except admin
async function clearTestTables() {
  await db.delete(assets);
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

// Helper function to create a test product
async function createTestProduct() {
  const productData = {
    name: "Test Product",
    description: "Test product description",
    category: "Electronics",
    quantity: 10,
    brand: "Dell",
    model: "XPS 13"
  };

  console.log('Attempting to create test product with data:', JSON.stringify(productData, null, 2));
  const createRes = await authenticatedAgent
    .post("/api/products")
    .send(productData);

  if (createRes.statusCode !== 201) {
    console.error('Failed to create test product. Status:', createRes.statusCode);
    console.error('Error response:', JSON.stringify(createRes.body, null, 2));
    console.error('Request data:', JSON.stringify(productData, null, 2));
    throw new Error(`Failed to create test product: ${createRes.statusCode}`);
  }

  console.log('Successfully created test product:', JSON.stringify(createRes.body, null, 2));
  return createRes.body;
}

describe("Asset Management", () => {
  describe("POST /api/assets", () => {
    let testProduct: { id: number; name: string; description: string };

    beforeAll(async () => {
      try {
        testProduct = await createTestProduct();
        console.log('Successfully created test product:', testProduct);
      } catch (err) {
        console.error('Failed to create test product in beforeAll:', err);
        throw err;
      }
    });

    it("should create new asset when authenticated", async () => {
      expect(testProduct).toBeDefined();
      expect(testProduct.id).toBeDefined();

      const newAsset = {
        productId: testProduct.id,
        identificationNumber: `TEST-${Date.now()}`,
        description: "Test asset description",
        purchaseDate: today,
        statusChangeDate: today,
        status: "available" as const,
        location: "MANHATTAN" as const
      };

      console.log('Attempting to create asset with data:', JSON.stringify(newAsset, null, 2));
      const res = await authenticatedAgent
        .post("/api/assets")
        .send(newAsset);

      if (res.statusCode !== 201) {
        console.error('Failed to create asset. Status:', res.statusCode);
        console.error('Error response:', JSON.stringify(res.body, null, 2));
        console.error('Request data:', JSON.stringify(newAsset, null, 2));
      }

      expect(res.statusCode).toBe(201);
      expect(res.body.productId).toBe(newAsset.productId);
      expect(res.body.identificationNumber).toBe(newAsset.identificationNumber);
      expect(res.body.description).toBe(newAsset.description);
      expect(res.body.status).toBe(newAsset.status);
      expect(res.body.location).toBe(newAsset.location);
    });

    it("should reject invalid asset data", async () => {
      const invalidTests = [
        {
          productId: testProduct.id,
          identificationNumber: "", // Empty ID number
          description: "Test description",
          purchaseDate: today,
          statusChangeDate: today,
          status: "available" as const,
          location: "MANHATTAN" as const
        },
        {
          productId: testProduct.id,
          identificationNumber: `TEST-${Date.now()}`,
          description: "Test description",
          purchaseDate: today,
          statusChangeDate: today,
          status: "invalid_status" as const, // Invalid status
          location: "MANHATTAN" as const
        },
        {
          productId: testProduct.id,
          identificationNumber: `TEST-${Date.now()}`,
          description: "Test description",
          purchaseDate: today,
          statusChangeDate: today,
          status: "available" as const,
          location: "INVALID_LOCATION" as const // Invalid location
        }
      ];

      for (const invalidData of invalidTests) {
        const res = await authenticatedAgent
          .post("/api/assets")
          .send(invalidData);

        expect(res.statusCode).toBe(400);
      }
    });

    it("should reject unauthenticated creation", async () => {
      const res = await request(server)
        .post("/api/assets")
        .send({
          productId: testProduct.id,
          identificationNumber: `TEST-${Date.now()}`,
          purchaseDate: today,
          statusChangeDate: today,
          status: "available",
          location: "MANHATTAN"
        });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("GET /api/assets", () => {
    let testProduct: { id: number; name: string; description: string };
    let testAssetId: number;

    beforeAll(async () => {
      testProduct = await createTestProduct();

      const assetData = {
        productId: testProduct.id,
        identificationNumber: `TEST-${Date.now()}`,
        description: "Test asset description",
        purchaseDate: today,
        statusChangeDate: today,
        status: "available" as const,
        location: "MANHATTAN" as const
      };

      const createRes = await authenticatedAgent
        .post("/api/assets")
        .send(assetData);
      
      if (createRes.statusCode !== 201) {
        throw new Error("Failed to create test asset");
      }
      testAssetId = createRes.body.id;
    });

    it("should get all assets when authenticated", async () => {
      const res = await authenticatedAgent.get("/api/assets");
      expect(res.statusCode).toBe(200);
      // expect(Array.isArray(res.body)).toBe(true);
      console.log("res.body in get all assets");
      console.log(res.body);
      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('totalCount');
      expect(res.body.data[0].product.name).toBe(testProduct.name);
    });

    it("should search assets when query parameter is provided", async () => {
      const res = await authenticatedAgent.get("/api/assets?q=test");
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('totalCount');
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should reject unauthenticated access", async () => {
      const res = await request(server).get("/api/assets");
      expect(res.statusCode).toBe(401);
    });
  });

  describe("GET /api/assets/:id", () => {
    let testProduct: { id: number; name: string; description: string };
    let testAssetId: number;

    beforeAll(async () => {
      testProduct = await createTestProduct();

      const assetData = {
        productId: testProduct.id,
        identificationNumber: `TEST-${Date.now()}`,
        description: "Test asset description",
        purchaseDate: today,
        statusChangeDate: today,
        status: "available" as const,
        location: "MANHATTAN" as const
      };

      const createRes = await authenticatedAgent
        .post("/api/assets")
        .send(assetData);
      
      if (createRes.statusCode !== 201) {
        throw new Error("Failed to create test asset");
      }
      testAssetId = createRes.body.id;
    });

    it("should get asset by id when authenticated", async () => {
      const res = await authenticatedAgent.get(`/api/assets/${testAssetId}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.id).toBe(testAssetId);
      expect(res.body.product).toBeDefined();
      expect(res.body.product.name).toBe(testProduct.name);
    });

    it("should return 404 for non-existent asset", async () => {
      const res = await authenticatedAgent.get("/api/assets/99999");
      expect(res.statusCode).toBe(404);
    });

    it("should reject unauthenticated access", async () => {
      const res = await request(server).get(`/api/assets/${testAssetId}`);
      expect(res.statusCode).toBe(401);
    });
  });

  describe("PATCH /api/assets/:id", () => {
    let testProduct: { id: number; name: string; description: string };
    let testAssetId: number;

    beforeAll(async () => {
      testProduct = await createTestProduct();

      const assetData = {
        productId: testProduct.id,
        identificationNumber: `TEST-${Date.now()}`,
        description: "Test asset description",
        purchaseDate: today,
        statusChangeDate: today,
        status: "available" as const,
        location: "MANHATTAN" as const
      };

      const createRes = await authenticatedAgent
        .post("/api/assets")
        .send(assetData);
      
      if (createRes.statusCode !== 201) {
        throw new Error("Failed to create test asset");
      }
      testAssetId = createRes.body.id;
    });

    it("should update asset when authenticated", async () => {
      const updates = {
        status: "checkedout" as const,
        location: "BROOKLYN" as const,
        statusChangeDate: today
      };

      const res = await authenticatedAgent
        .patch(`/api/assets/${testAssetId}`)
        .send(updates);

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe(updates.status);
      expect(res.body.location).toBe(updates.location);
      expect(res.body.statusChangeDate).toBeDefined();
    });

    it("should reject invalid update data", async () => {
      const invalidUpdates = [
        {
          status: "invalid_status",
          statusChangeDate: today
        },
        {
          location: "INVALID_LOCATION",
          statusChangeDate: today
        }
      ];

      for (const invalidUpdate of invalidUpdates) {
        const res = await authenticatedAgent
          .patch(`/api/assets/${testAssetId}`)
          .send(invalidUpdate);

        expect(res.statusCode).toBe(400);
      }
    });

    it("should return 404 when updating non-existent asset", async () => {
      const res = await authenticatedAgent
        .patch("/api/assets/99999")
        .send({ status: "available" });

      expect(res.statusCode).toBe(404);
    });

    it("should reject unauthenticated updates", async () => {
      const res = await request(server)
        .patch(`/api/assets/${testAssetId}`)
        .send({ status: "available" });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("DELETE /api/assets/:id", () => {
    let testProduct: { id: number; name: string; description: string };
    let testAssetId: number;

    beforeAll(async () => {
      testProduct = await createTestProduct();

      const assetData = {
        productId: testProduct.id,
        identificationNumber: `TEST-${Date.now()}`,
        description: "Test asset description",
        purchaseDate: today,
        statusChangeDate: today,
        status: "available" as const,
        location: "MANHATTAN" as const
      };

      const createRes = await authenticatedAgent
        .post("/api/assets")
        .send(assetData);
      
      if (createRes.statusCode !== 201) {
        throw new Error("Failed to create test asset");
      }
      testAssetId = createRes.body.id;
    });

    it("should mark asset as deleted when authenticated", async () => {
      const res = await authenticatedAgent.delete(`/api/assets/${testAssetId}`);
      expect(res.statusCode).toBe(204);

      // Verify asset is marked as deleted
      const getRes = await authenticatedAgent.get(`/api/assets/${testAssetId}`);
      expect(getRes.statusCode).toBe(200);
      expect(getRes.body.isDeleted).toBe(true);
    });

    it("should return 404 when marking non-existent asset as deleted", async () => {
      const res = await authenticatedAgent.delete("/api/assets/99999");
      expect(res.statusCode).toBe(404);
    });

    it("should reject unauthenticated marking as deleted", async () => {
      const res = await request(server).delete(`/api/assets/${testAssetId}`);
      expect(res.statusCode).toBe(401);
    });
  });

  describe("Asset History", () => {
    let testProduct: { id: number; name: string; description: string };
    let testAssetId: number;

    beforeAll(async () => {
      testProduct = await createTestProduct();

      const assetData = {
        productId: testProduct.id,
        identificationNumber: `TEST-${Date.now()}`,
        description: "Test asset description",
        purchaseDate: today,
        statusChangeDate: today,
        status: "available" as const,
        location: "MANHATTAN" as const
      };

      const createRes = await authenticatedAgent
        .post("/api/assets")
        .send(assetData);
      
      if (createRes.statusCode !== 201) {
        throw new Error("Failed to create test asset");
      }
      testAssetId = createRes.body.id;
    });

    describe("GET /api/assets/:id/history", () => {
      it("should get asset history when authenticated", async () => {
        const res = await authenticatedAgent.get(`/api/assets/${testAssetId}/history`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
      });

      it("should return 404 for non-existent asset's history", async () => {
        const res = await authenticatedAgent.get("/api/assets/99999/history");
        expect(res.statusCode).toBe(404);
      });

      it("should reject unauthenticated access to asset history", async () => {
        const res = await request(server).get(`/api/assets/${testAssetId}/history`);
        expect(res.statusCode).toBe(401);
      });
    });
  });
});