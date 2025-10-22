import { drizzle } from "drizzle-orm/node-postgres";
import { and, eq, like, or, desc, sql } from "drizzle-orm";
import {
  Admin,
  Staff,
  Asset,
  AssetHistory,
  Product,
  InsertProduct,
  InsertStaff,
  InsertAsset,
  InsertAssetHistory,
  ActivityLog,
  InsertActivityLog,
  PaginationParams,
} from "@shared/schema";
import {
  admin,
  staff,
  assets,
  assetHistory,
  products,
  activityLogs,
} from "@shared/schema";
import session from "express-session";
import { db } from "./db";
import connectPg from "connect-pg-simple";
import { parse } from "date-fns";
import { stringify } from "querystring";

const PostgresStore = connectPg(session);

export interface IStorage {
  readonly sessionStore: session.Store;

  // Admin operations
  getAdmin(id: number): Promise<Admin | undefined>;
  getAdminByUsername(username: string): Promise<Admin | undefined>;
  updateAdminPassword(id: number, password: string): Promise<Admin>;
  createAdmin(admin: {
    id: number;
    username: string;
    password: string;
  }): Promise<Admin>;

  // Product operations
  getProducts(params?: PaginationParams): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: number): Promise<boolean>;
  markProductAsDeleted(id: number): Promise<boolean>;
  countProducts(search?: string): Promise<number>
  searchProducts(query: string): Promise<Product[]>;
  restoreProduct(id: number): Promise<boolean>;

  // Staff operations
  getStaff(id: number): Promise<Staff | undefined>;
  getStaffByNetid(netid: string): Promise<Staff | undefined>;
  searchStaff(query: string): Promise<Staff[]>;
  getAllStaff(params?: PaginationParams): Promise<Staff[]>;
  createStaff(staff: InsertStaff): Promise<Staff>;
  updateStaff(id: number, staff: Partial<InsertStaff>): Promise<Staff>;
  markStaffAsDeleted(id: number): Promise<boolean>;
  countStaff(): Promise<number>
  restoreStaff(id: number): Promise<boolean>

  // Asset operations
  getAsset(id: number): Promise<Asset | undefined>;
  getAssetByIdentificationNumber(
    identificationNumber: string
  ): Promise<Asset | undefined>;
  searchAssets(query: string): Promise<Asset[]>;
  getAllAssets(params?: PaginationParams): Promise<Asset[]>;
  createAsset(asset: InsertAsset): Promise<Asset>;
  updateAsset(id: number, asset: Partial<InsertAsset>): Promise<Asset>;
  markAssetAsDeleted(id: number): Promise<boolean>;
  getAssetsForStaff(staffId: number): Promise<Asset[]>;
  countAssets(): Promise<number>
  restoreAsset(id: number): Promise<boolean>

  // Asset History operations
  getAssetHistory(assetId: number): Promise<AssetHistory[]>;
  getLatestAssetHistory(assetId: number, staffId: number): Promise<AssetHistory | null>;
  createAssetHistory(history: InsertAssetHistory): Promise<AssetHistory>;

  // Activity Log operations
  getActivityLogs(): Promise<ActivityLog[]>;
  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;

  // OTP Support
  setOneTimePassword(adminId: number, hashedOtp: string): Promise<void>;
  clearOneTimePassword(adminId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  readonly sessionStore: session.Store;

  constructor() {
    // Configure connection based on environment
    const dbUrl = process.env.NODE_ENV === "test" 
      ? process.env.TEST_DATABASE_URL 
      : process.env.DATABASE_URL;

    const conObject: any = {
      connectionString: dbUrl,
    };

    // Add SSL configuration for production environments like Heroku
    if (process.env.NODE_ENV === "production") {
      conObject.ssl = { rejectUnauthorized: false };
    }

    this.sessionStore = new PostgresStore({
      conObject,
      tableName: "session",
      createTableIfMissing: true,
      pruneSessionInterval: 60,
    });
  }

  // Admin operations
  async getAdmin(id: number): Promise<Admin | undefined> {
    if (isNaN(id)) return undefined;
    const [result] = await db.select().from(admin).where(eq(admin.id, id));
    return result;
  }

  async getAdminByUsername(username: string): Promise<Admin | undefined> {
    const [result] = await db
      .select()
      .from(admin)
      .where(eq(admin.username, username));
    return result;
  }

  async updateAdminPassword(id: number, password: string): Promise<Admin> {
    if (isNaN(id)) throw new Error("Invalid admin ID");
    const [updated] = await db
      .update(admin)
      .set({ password })
      .where(eq(admin.id, id))
      .returning();
    return updated;
  }

  async createAdmin(adminData: {
    id: number;
    username: string;
    password: string;
  }): Promise<Admin> {
    const [result] = await db.insert(admin).values(adminData).returning();
    return result;
  }

  // Staff operations
  async getStaff(id: number): Promise<Staff | undefined> {
    if (isNaN(id)) return undefined;
    const [result] = await db.select().from(staff).where(eq(staff.id, id));
    return result;
  }

  async getStaffByNetid(netid: string): Promise<Staff | undefined> {
    const [result] = await db
      .select()
      .from(staff)
      .where(eq(staff.netid, netid));
    return result;
  }

  async searchStaff(query: string): Promise<Staff[]> {
    return await db
      .select()
      .from(staff)
      .where(
        or(like(staff.name, `%${query}%`), like(staff.netid, `%${query}%`))
      );
  }

  async getAllStaff({
    limit = 20,
    offset = 0,
    includeDeleted = false,
  }: PaginationParams & { includeDeleted?: boolean }): Promise<Staff[]> {
    const query = db
      .select()
      .from(staff)
      .limit(limit)
      .offset(offset);
  
    if (!includeDeleted) {
      query.where(eq(staff.isDeleted, false));
    }
  
    return await query;
  }
  
  

  async createStaff(staffData: InsertStaff): Promise<Staff> {
    const [result] = await db
      .insert(staff)
      .values({
        ...staffData,
        dateOfJoining: parse(staffData.dateOfJoining, 'MM-dd-yyyy', new Date()),
      })
      .returning();
    return result;
  }

  async updateStaff(id: number, updates: Partial<InsertStaff>): Promise<Staff> {
    if (isNaN(id)) throw new Error("Invalid staff ID");
    
    // Convert date string to Date object if present
    const updateData = {
      ...updates,
      dateOfJoining: updates.dateOfJoining ? parse(updates.dateOfJoining, 'MM-dd-yyyy', new Date()) : undefined
    } as Partial<typeof staff.$inferInsert>;

    const [updated] = await db
      .update(staff)
      .set(updateData)
      .where(eq(staff.id, id))
      .returning();
    return updated;
  }

  async markStaffAsDeleted(id: number): Promise<boolean> {
    if (isNaN(id)) throw new Error("Invalid staff ID");
    await db.update(staff)
      .set({ isDeleted: true })
      .where(eq(staff.id, id));
    return true;
  }

  async restoreStaff(id: number): Promise<boolean> {
    if (isNaN(id)) throw new Error("Invalid staff ID");
    const staffMember = await db
      .select()
      .from(staff)
      .where(eq(staff.id, id))
      .then(rows => rows[0]);

    if (!staffMember || !staffMember.isDeleted) {
      return false; // staff doesn't exist or is not deleted
    }

    await db
      .update(staff)
      .set({ isDeleted: false })
      .where(eq(staff.id, id));

    return true;
  }

  async countStaff(includeDeleted = false): Promise<number> {
    const query = db
      .select({ count: sql<number>`COUNT(*)` })
      .from(staff);
  
    if (!includeDeleted) {
      query.where(eq(staff.isDeleted, false));
    }
  
    const [result] = await query;
    return parseInt(result.count.toString());
  }
  

  // Asset operations
  async getAsset(id: number): Promise<Asset | undefined> {
    if (isNaN(id)) return undefined;
    const [result] = await db
      .select({
        id: assets.id,
        productId: assets.productId,
        identificationNumber: assets.identificationNumber,
        description: assets.description,
        purchaseDate: assets.purchaseDate,
        status: assets.status,
        location: assets.location,
        assignedToId: assets.assignedToId,
        statusChangeDate: assets.statusChangeDate,
        isDeleted: assets.isDeleted,
        product: {
          id: products.id,
          name: products.name,
          description: products.description,
          category: products.category,
          brand: products.brand,
          model: products.model,
          isDeleted: products.isDeleted,
        }
      })
      .from(assets)
      .leftJoin(products, eq(assets.productId, products.id))
      .where(eq(assets.id, id));
    return result;
  }

  async getAssetByIdentificationNumber(
    identificationNumber: string
  ): Promise<Asset | undefined> {
    const [result] = await db
    .select({
      id: assets.id,
      productId: assets.productId,
      identificationNumber: assets.identificationNumber,
      description: assets.description,
      purchaseDate: assets.purchaseDate,
      status: assets.status,
      location: assets.location,
      assignedToId: assets.assignedToId,
      statusChangeDate: assets.statusChangeDate,
      isDeleted: assets.isDeleted,
      product: {
        id: products.id,
        name: products.name,
        description: products.description,
        category: products.category,
        brand: products.brand,
        model: products.model,
        isDeleted: products.isDeleted,
      }
    })
      .from(assets)
      .leftJoin(products, eq(assets.productId, products.id))
      .where(eq(assets.identificationNumber, identificationNumber));
    return result;
  }

  async searchAssets(query: string): Promise<Asset[]> {
    return await db
      .select({
        id: assets.id,
        productId: assets.productId,
        identificationNumber: assets.identificationNumber,
        description: assets.description,
        purchaseDate: assets.purchaseDate,
        status: assets.status,
        location: assets.location,
        assignedToId: assets.assignedToId,
        statusChangeDate: assets.statusChangeDate,
        isDeleted: assets.isDeleted,
        product: {
          id: products.id,
          name: products.name,
          description: products.description,
          category: products.category,
          brand: products.brand,
          model: products.model,
          isDeleted: products.isDeleted,
        }
      })
      .from(assets)
      .leftJoin(products, eq(assets.productId, products.id))
      .where(
        or(
          like(assets.identificationNumber, `%${query}%`),
          like(assets.description || "", `%${query}%`),
          like(products.brand, `%${query}%`),
          like(products.model, `%${query}%`),
          like(products.description || "", `%${query}%`)
        )
      );
  }

  async getAllAssets(params?: PaginationParams & { includeDeleted?: boolean }): Promise<Asset[]> {
    const { limit = 10, offset = 0, includeDeleted = false } = params || {};
  
    const whereClause = includeDeleted
      ? undefined
      : and(eq(assets.isDeleted, false), eq(products.isDeleted, false));
  
    return await db
      .select({
        id: assets.id,
        productId: assets.productId,
        identificationNumber: assets.identificationNumber,
        description: assets.description,
        purchaseDate: assets.purchaseDate,
        status: assets.status,
        location: assets.location,
        assignedToId: assets.assignedToId,
        statusChangeDate: assets.statusChangeDate,
        isDeleted: assets.isDeleted,
        product: {
          id: products.id,
          name: products.name,
          description: products.description,
          category: products.category,
          brand: products.brand,
          model: products.model,
          isDeleted: products.isDeleted,
        }
      })
      .from(assets)
      .leftJoin(products, eq(assets.productId, products.id))
      .where(whereClause)
      .limit(limit)
      .offset(offset);
  }

  async createAsset(assetData: InsertAsset): Promise<Asset> {
    const [result] = await db
      .insert(assets)
      .values({
        ...assetData,
        purchaseDate: parse(assetData.purchaseDate, 'MM-dd-yyyy', new Date()),
        statusChangeDate: parse(assetData.statusChangeDate, 'MM-dd-yyyy', new Date()),
      })
      .returning();
    return result;
  }

  async updateAsset(id: number, updates: Partial<InsertAsset>): Promise<Asset> {
    // Normalize assignedToId
    if ('assignedToId' in updates && updates.assignedToId === undefined) {
      updates.assignedToId = null;
    }
    if (isNaN(id)) throw new Error("Invalid asset ID");
    
    // Convert date strings to Date objects if present
    const updateData = {
      ...updates,
      purchaseDate: updates.purchaseDate ? parse(updates.purchaseDate, 'MM-dd-yyyy', new Date()) : undefined,
      statusChangeDate: updates.statusChangeDate ? parse(updates.statusChangeDate, 'MM-dd-yyyy', new Date()) : undefined
    } as Partial<typeof assets.$inferInsert>;

    const [updated] = await db
      .update(assets)
      .set(updateData)
      .where(eq(assets.id, id))
      .returning();

    // Fetch the complete asset with product data
    const [completeAsset] = await db
      .select({
        id: assets.id,
        productId: assets.productId,
        identificationNumber: assets.identificationNumber,
        description: assets.description,
        purchaseDate: assets.purchaseDate,
        status: assets.status,
        location: assets.location,
        assignedToId: assets.assignedToId,
        statusChangeDate: assets.statusChangeDate,
        isDeleted: assets.isDeleted,
        product: {
          id: products.id,
          name: products.name,
          description: products.description,
          category: products.category,
          brand: products.brand,
          model: products.model,
          isDeleted: products.isDeleted,
        }
      })
      .from(assets)
      .leftJoin(products, eq(assets.productId, products.id))
      .where(eq(assets.id, id));

    return completeAsset;
  }

  async markAssetAsDeleted(id: number): Promise<boolean> {
    if (isNaN(id)) throw new Error("Invalid asset ID");
    await db.update(assets)
      .set({ isDeleted: true })
      .where(eq(assets.id, id));
    return true;
  }

  async restoreAsset(id: number): Promise<boolean> {
    if (isNaN(id)) throw new Error("Invalid asset ID");
    const asset = await db
      .select()
      .from(assets)
      .where(eq(assets.id, id))
      .then(rows => rows[0]);

    if (!asset || !asset.isDeleted) {
      return false; // asset doesn't exist or is not deleted
    }

    await db
      .update(assets)
      .set({ isDeleted: false })
      .where(eq(assets.id, id));

    return true;
  }

  async getAssetsForStaff(staffId: number): Promise<Asset[]> {
    if (isNaN(staffId)) return [];
    return await db
      .select({
        id: assets.id,
        productId: assets.productId,
        identificationNumber: assets.identificationNumber,
        description: assets.description,
        purchaseDate: assets.purchaseDate,
        status: assets.status,
        location: assets.location,
        assignedToId: assets.assignedToId,
        statusChangeDate: assets.statusChangeDate,
        isDeleted: assets.isDeleted,
        product: {
          id: products.id,
          name: products.name,
          description: products.description,
          category: products.category,
          brand: products.brand,
          model: products.model,
          isDeleted: products.isDeleted,
        }
      })
      .from(assets)
      .leftJoin(products, eq(assets.productId, products.id))
      .where(eq(assets.assignedToId, staffId));
  }

  async countAssets(includeDeleted?: boolean): Promise<number> {
    const whereClause = includeDeleted
      ? undefined
      : and(eq(assets.isDeleted, false), eq(products.isDeleted, false));
  
    const query = db
      .select({ count: sql<number>`COUNT(*)` })
      .from(assets)
      .leftJoin(products, eq(assets.productId, products.id)); // required to check products.isDeleted
  
    if (whereClause) {
      query.where(whereClause);
    }
  
    const [result] = await query;
    return parseInt(result.count.toString());
  }
  

  // Asset History operations
  async getAssetHistory(assetId: number): Promise<AssetHistory[]> {
    if (isNaN(assetId)) return [];
    return await db
      .select()
      .from(assetHistory)
      .where(eq(assetHistory.assetId, assetId));
  }

  async getLatestAssetHistory(assetId: number, staffId: number): Promise<AssetHistory | null> {
    return await db
      .select()
      .from(assetHistory)
      .where(and(
        eq(assetHistory.assetId, assetId),
        eq(assetHistory.staffId, staffId)
      ))
      .orderBy(desc(assetHistory.assignedAt))
      .limit(1)
      .then(rows => rows[0] || null);
  }
  

  async createAssetHistory(
    historyData: InsertAssetHistory
  ): Promise<AssetHistory> {
    const [result] = await db
      .insert(assetHistory)
      .values({
        ...historyData,
        assignedAt: historyData.assignedAt
          ? parse(historyData.assignedAt, 'MM-dd-yyyy', new Date())
          : new Date(),
        returnedAt: historyData.returnedAt
          ? parse(historyData.returnedAt, 'MM-dd-yyyy', new Date())
          : null,
      })
      .returning();
  
    return result;
  }
  

  // Product operations
  async getProducts({
    limit = 20,
    offset = 0,
    includeDeleted = false,
  }: PaginationParams & { includeDeleted?: boolean }): Promise<Product[]> {
  
    const query = db
      .select()
      .from(products)
      .limit(limit)
      .offset(offset);
  
    if (!includeDeleted) {
      query.where(eq(products.isDeleted, false));
    }
  
    const productsResult = await query;
  
    return productsResult;
  }

  async getProduct(id: number): Promise<Product | undefined> {
    if (isNaN(id)) return undefined;
    const [result] = await db.select().from(products).where(eq(products.id, id));
    return result;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [result] = await db.insert(products).values(product).returning();
    return result;
  }

  async updateProduct(id: number, updates: Partial<InsertProduct>): Promise<Product> {
    if (isNaN(id)) throw new Error("Invalid product ID");
    const [updated] = await db
      .update(products)
      .set(updates)
      .where(eq(products.id, id))
      .returning();
    return updated;
  }

  async deleteProduct(id: number): Promise<boolean> {
    if (isNaN(id)) throw new Error("Invalid product ID");
    await db.delete(products).where(eq(products.id, id));
    return true;
  }

  async markProductAsDeleted(id: number): Promise<boolean> {
    const product = await db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .then(rows => rows[0]);
  
    if (!product || product.isDeleted) {
      return false; // product doesn't exist or already deleted
    }
  
    await db
      .update(products)
      .set({ isDeleted: true })
      .where(eq(products.id, id));
  
    return true;
  }

  async restoreProduct(id: number): Promise<boolean> {
    const product = await db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .then(rows => rows[0]);

    if (!product || !product.isDeleted) {
      return false; // product doesn't exist or is not deleted
    }

    await db
      .update(products)
      .set({ isDeleted: false })
      .where(eq(products.id, id));

    return true;
  }

  async countProducts(search?: string, includeDeleted = false): Promise<number> {
  
    if (search) {
      const results = await this.searchProducts(search);
      console.log('✅ [Storage] Search count:', results.length);
      return results.length;
    }
  
    const query = db
      .select({ count: sql<number>`COUNT(*)` })
      .from(products);
  
    if (!includeDeleted) {
      query.where(eq(products.isDeleted, false));
    }
  
    const [result] = await query;
    const count = parseInt(result.count.toString());
    return count;
  }
  
  
  
  // Activity Log operations
  async getActivityLogs(): Promise<ActivityLog[]> {
    return await db
      .select()
      .from(activityLogs)
      .orderBy(desc(activityLogs.timestamp))
      .limit(50);
  }

  async createActivityLog(log: InsertActivityLog): Promise<ActivityLog> {
    const [result] = await db
      .insert(activityLogs)
      .values({
        ...log,
        timestamp: new Date(),
      })
      .returning();
    return result;
  }

  //OTP operations
  async setOneTimePassword(adminId: number, hashedOtp: string): Promise<void> {
    await db.update(admin)
      .set({ otpPassword: hashedOtp })
      .where(eq(admin.id, adminId));
  }

  async clearOneTimePassword(adminId: number): Promise<void> {
    await db.update(admin)
      .set({ otpPassword: null })
      .where(eq(admin.id, adminId));
  }

  // Update searchProducts to match searchStaff pattern
  async searchProducts(query: string): Promise<Product[]> {
    console.log('🔍 [Storage] Searching products with query:', query);
    const productsResult = await db
      .select()
      .from(products)
      .where(
        and(
          eq(products.isDeleted, false),
          or(
            like(products.name, `%${query}%`),
            like(products.brand, `%${query}%`),
            like(products.model, `%${query}%`),
            like(products.category, `%${query}%`),
            like(products.description || "", `%${query}%`)
          )
        )
      );
    
    console.log('✅ [Storage] Search results:', { 
      count: productsResult.length,
      searchFields: ['name', 'brand', 'model', 'category', 'description']
    });
    return productsResult;
  }
}


export const storage = new DatabaseStorage();
