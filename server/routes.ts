import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { 
  insertProductSchema, 
  insertStaffSchema, 
  insertAssetSchema, 
  insertAssetHistorySchema,
  assetStatusSchema,
  assetLocationSchema,
  staffLocationSchema,
  paginationSchema
} from "@shared/schema";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";
import { format } from 'date-fns';
import { off } from "process";


// Add these type definitions at the top of the file
type Location = "MANHATTAN" | "UNION_SQ";
type AssetStatus = "available" | "checkedout" | "retired" | "lost" | "damaged" | "in_repair" | "broken";

export async function registerRoutes(app: Express): Promise<Server> {
  setupAuth(app);

  // Get all products for authenticated user
  app.get("/api/products", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
  
    const search = req.query.q as string | undefined;
    const includeDeleted = req.query.includeDeleted === "true";
  
    const pagination = paginationSchema.parse({

      limit: parseInt(req.query.limit as string) || 20,
      offset: parseInt(req.query.offset as string) || 0
    });

  
    try {
      if (search) {
        const data = await storage.searchProducts(search);
        res.json({ data, totalCount: data.length });
      } else {
        const [data, count] = await Promise.all([
          storage.getProducts({
            limit: pagination.limit,
            offset: pagination.offset,
            includeDeleted,
          }),
          storage.countProducts(undefined, includeDeleted),
        ]);
        res.json({ data, totalCount: count });
      }
    } catch (err) {
      console.error('❌ [Route] Error processing products request:', err);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });
  

  // Get single product
  app.get("/api/products/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const product = await storage.getProduct(parseInt(req.params.id));
    if (!product) return res.sendStatus(404);
    res.json(product);
  });

  // Create product
  app.post("/api/products", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const data = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(data);
      res.status(201).json(product);
    } catch (err) {
      console.error("Error creating product:", err);
      res.status(400).json({ message: err instanceof Error ? err.message : "Failed to create product" });
    }
  });

  // Update product
  app.patch("/api/products/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const data = insertProductSchema.partial().parse(req.body);
      const product = await storage.getProduct(parseInt(req.params.id));
      if (!product) return res.sendStatus(404);
      const updated = await storage.updateProduct(parseInt(req.params.id), data);
      res.json(updated);
    } catch (err) {
      console.error("Error updating product:", err);
      res.status(400).json({ message: err instanceof Error ? err.message : "Failed to update product" });
    }
  });

  // Delete product
  app.delete("/api/products/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
  
    const productId = parseInt(req.params.id);
    const success = await storage.markProductAsDeleted(productId);
  
    if (!success) {
      return res.status(404).json({ message: "Product not found or already deleted" });
    }
  
    res.sendStatus(204);
  });  

  // Restore product
  app.post("/api/products/:id/restore", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const productId = parseInt(req.params.id);
    try {
      const success = await storage.restoreProduct(productId);
      if (!success) {
        return res.status(404).json({ message: "Product not found or not deleted" });
      }
      res.sendStatus(200);
    } catch (err) {
      console.error("Error restoring product:", err);
      res.status(500).json({ message: "Failed to restore product" });
    }
  });


  // Staff routes
  app.get("/api/staff", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
  
    const search = req.query.q as string | undefined;
    const includeDeleted = req.query.includeDeleted === "true";
  
    const pagination = paginationSchema.parse({
      limit: parseInt(req.query.limit as string) || 20,
      offset: parseInt(req.query.offset as string) || 0,
    });
  
    if (search) {
      const data = await storage.searchStaff(search);
      res.json({ data, totalCount: data.length });
    } else {
      const [data, count] = await Promise.all([
        storage.getAllStaff({
          limit: pagination.limit,
          offset: pagination.offset,
          includeDeleted,
        }),
        storage.countStaff(includeDeleted),
      ]);
      res.json({ data, totalCount: count });
    }
  });

  app.get("/api/staff/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const staff = await storage.getStaff(parseInt(req.params.id));
    if (!staff) return res.sendStatus(404);
    res.json(staff);
  });

  // Update staff creation to log activity
  app.post("/api/staff", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const data = insertStaffSchema.parse(req.body);
      const staff = await storage.createStaff(data);

      // Create activity log
      await storage.createActivityLog({
        action: "Created",
        entityType: "staff",
        entityId: staff.id,
        description: `Created new staff member: ${staff.name}`
      });

      res.status(201).json(staff);
    } catch (err) {
      console.error("Error creating staff:", err);
      res.status(400).json({ message: err instanceof Error ? err.message : "Failed to create staff" });
    }
  });

  // Update staff update to log activity
  app.patch("/api/staff/:id", async (req, res) => {

    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const updateStaffSchema = z.object({
        netid: z.string().optional(),
        name: z.string().optional(),
        number: z.string().optional(),
        dateOfJoining: z.string().optional(),
        location: staffLocationSchema.optional(),
        officeNumber: z.string().optional(),
      });

      const data = updateStaffSchema.parse(req.body) as Partial<z.infer<typeof updateStaffSchema>>;

      const existingStaff = await storage.getStaff(parseInt(req.params.id));
      if (!existingStaff || existingStaff.isDeleted) {
        return res.status(404).json({ message: "Staff member not found" });
      }

      const staff = await storage.updateStaff(parseInt(req.params.id), data);

      // Create activity log
      await storage.createActivityLog({
        action: "Updated",
        entityType: "staff",
        entityId: staff.id,
        description: `Updated staff member: ${staff.name}`
      });

      res.json(staff);
    } catch (err) {
      console.error("Error updating staff:", err);
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: fromZodError(err).message });
      } else {
        res.status(400).json({ message: err instanceof Error ? err.message : "Failed to update staff" });
      }
    }
  });


  app.delete("/api/staff/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const staffId = parseInt(req.params.id);

    // Fetch staff first
    const staff = await storage.getStaff(staffId);
    if (!staff || staff.isDeleted) {
      return res.status(404).json({ message: "Staff member not found" });
    }

    // Soft delete
    await storage.markStaffAsDeleted(staffId);
    res.sendStatus(204);
  });

  // Restore staff
  app.post("/api/staff/:id/restore", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const staffId = parseInt(req.params.id);
    try {
      const success = await storage.restoreStaff(staffId);
      if (!success) {
        return res.status(404).json({ message: "Staff member not found or not deleted" });
      }
      res.sendStatus(200);
    } catch (err) {
      console.error("Error restoring staff:", err);
      res.status(500).json({ message: "Failed to restore staff" });
    }
  });

  // Asset routes
  app.get("/api/assets", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
  
    const search = req.query.q as string | undefined;
    const includeDeleted = req.query.includeDeleted === "true";
  
    const pagination = paginationSchema.parse({
      limit: parseInt(req.query.limit as string) || 20,
      offset: parseInt(req.query.offset as string) || 0
    });
  
    if (search) {
      const data = await storage.searchAssets(search);
      res.json({ data, totalCount: data.length });
    } else {
      const [data, count] = await Promise.all([
        storage.getAllAssets({
          limit: pagination.limit,
          offset: pagination.offset,
          includeDeleted,
        }),
        storage.countAssets(includeDeleted),
      ]);
      res.json({ data, totalCount: count });
    }
  });
  

  app.get("/api/assets/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const asset = await storage.getAsset(parseInt(req.params.id));
    if (!asset) return res.sendStatus(404);
    res.json(asset);
  });

  // Update asset creation to log activity
  app.post("/api/assets", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      console.log('Asset creation request body:', req.body);
      const data = insertAssetSchema.parse(req.body);
      console.log('Parsed asset data:', data);
      const asset = await storage.createAsset(data);

      // Get the associated product for logging
      const product = await storage.getProduct(asset.productId);
      if (!product) {
        throw new Error("Associated product not found");
      }

      // Create activity log
      await storage.createActivityLog({
        action: "Created",
        entityType: "asset",
        entityId: asset.id,
        description: `Created new asset: ${product.brand} ${product.model} (${asset.identificationNumber})${asset.description ? ` - ${asset.description}` : ''}`
      });

      res.status(201).json(asset);
    } catch (err) {
      console.error("Error creating asset:", err);
      if (err instanceof z.ZodError) {
        console.error("Validation error details:", err.errors);
        res.status(400).json({ message: fromZodError(err).message });
      } else {
        res.status(400).json({ message: err instanceof Error ? err.message : "Failed to create asset" });
      }
    }
  });

  // Update asset update to log activity
  app.patch("/api/assets/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const updateAssetSchema = z.object({
        productId: z.number().optional(),
        identificationNumber: z.string().optional(),
        description: z.string().optional(),
        purchaseDate: z.string().optional(),
        status: assetStatusSchema.optional(),
        location: assetLocationSchema.optional(),
        assignedToId: z.number().nullable().optional(),
        statusChangeDate: z.string().optional(),
      });

      const data = updateAssetSchema.parse(req.body) as Partial<z.infer<typeof updateAssetSchema>>;
      const assetId = parseInt(req.params.id);
      
      // Fetch the current asset
      const existingAsset = await storage.getAsset(assetId);
      if (!existingAsset) return res.status(404).json({ message: "Asset not found" });

      // Prevent changing status of retired asset
      if (existingAsset.status === "retired" && data.status && data.status !== "retired") {
        return res.status(400).json({ message: "Cannot update status of a retired asset" });
      }

      // 🔁 If status is being set to 'retired', also clear assignedToId
      if (data.status === "retired") {
        data.assignedToId = null;
      }

      const asset = await storage.updateAsset(assetId, data);

      // Get the associated product for logging
      const product = await storage.getProduct(asset.productId);
      if (!product) {
        throw new Error("Associated product not found");
      }

      // Create activity log
      await storage.createActivityLog({
        action: "Updated",
        entityType: "asset",
        entityId: asset.id,
        description: `Updated asset: ${product.brand} ${product.model} (${asset.identificationNumber})${asset.description ? ` - ${asset.description}` : ''}`
      });

      const now = new Date();
      const formattedDate = format(now, 'MM-dd-yyyy');

      // Handle asset history logging
      if (existingAsset.assignedToId !== data.assignedToId) {
        if (existingAsset.assignedToId !== null && data.assignedToId === null) {
          // Get last known assignment to reuse its assignedAt timestamp
          const latestHistory = await storage.getLatestAssetHistory(asset.id, existingAsset.assignedToId);
          if (latestHistory) {
            await storage.createAssetHistory({
              assetId: asset.id,
              staffId: existingAsset.assignedToId,
              assignedAt: format(latestHistory.assignedAt, 'MM-dd-yyyy'), // american date time format
              returnedAt: formattedDate,
              notes: null
            });
          }
          // If no latestHistory, just skip logging the return (do not throw)
        }
        else if (typeof data.assignedToId === 'number') {
          // New assignment or reassignment
          await storage.createAssetHistory({
            assetId: asset.id,
            staffId: data.assignedToId,
            assignedAt: formattedDate,
            returnedAt: null,
            notes: null
          });
        }
      }

      res.json(asset);
    } catch (err) {
      console.error("Error updating asset:", err);
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: fromZodError(err).message });
      } else {
        res.status(400).json({ message: err instanceof Error ? err.message : "Failed to update asset" });
      }
    }
  });

  //mark asset deletion
  app.delete("/api/assets/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const assetId = parseInt(req.params.id);

    // Fetch asset first
    const asset = await storage.getAsset(assetId);
    if (!asset || asset.isDeleted) {
      return res.status(404).json({ message: "Asset not found" });
    }

    // Soft delete it
    await storage.markAssetAsDeleted(assetId);
    res.sendStatus(204);
  });

  // Restore asset
  app.post("/api/assets/:id/restore", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const assetId = parseInt(req.params.id);
    try {
      const success = await storage.restoreAsset(assetId);
      if (!success) {
        return res.status(404).json({ message: "Asset not found or not deleted" });
      }
      res.sendStatus(200);
    } catch (err) {
      console.error("Error restoring asset:", err);
      res.status(500).json({ message: "Failed to restore asset" });
    }
  });

  // Asset History routes
  app.get("/api/assets/:id/history", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const assetId = parseInt(req.params.id);

    // Fetch the asset
    const existingAsset = await storage.getAsset(assetId);
    if (!existingAsset) return res.status(404).json({ message: "Asset not found" });

    const history = await storage.getAssetHistory(assetId);
    res.json(history);
  });

  app.post("/api/assets/:id/history", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const data = insertAssetHistorySchema.parse({
        ...req.body,
        assetId: parseInt(req.params.id),
      });
      const history = await storage.createAssetHistory(data);
      res.status(201).json(history);
    } catch (err) {
      console.error("Error creating asset history:", err);
      res.status(400).json({ message: err instanceof Error ? err.message : "Failed to create asset history" });
    }
  });

  // Staff's assets
  app.get("/api/staff/:id/assets", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const staffId = parseInt(req.params.id);
      
    const existingStaff = await storage.getStaff(staffId);
    if (!existingStaff || existingStaff.isDeleted) {
      return res.status(404).json({ message: "Staff member not found" });
    }

    const assets = await storage.getAssetsForStaff(parseInt(req.params.id));
    res.json(assets);
  });

  // Add activity logs endpoint
  app.get("/api/activity-logs", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const logs = await storage.getActivityLogs();
    res.json(logs);
  });

  const httpServer = createServer(app);
  return httpServer;
}