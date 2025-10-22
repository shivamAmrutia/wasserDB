import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { parse, isValid } from "date-fns";

export const admin = pgTable("admin", {
  id: serial("id").primaryKey(),
  username: text("username").notNull(),
  password: text("password").notNull(),
  otpPassword: text("otp_password"),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull(),
  brand: text("brand").notNull(),
  model: text("model").notNull(),
  isDeleted: boolean("is_deleted").notNull().default(false)
});

export const staff = pgTable("staff", {
  id: serial("id").primaryKey(),
  netid: text("netid").notNull().unique(),
  name: text("name").notNull(),
  number: text("number").notNull(),
  dateOfJoining: timestamp("date_of_joining").notNull(),
  location: text("location").notNull(),
  officeNumber: text("office_number").notNull(),
  isDeleted: boolean("is_deleted").notNull().default(false),
});

export const assets = pgTable("assets", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id),
  identificationNumber: text("identification_number").notNull().unique(),
  description: text("description"),
  purchaseDate: timestamp("purchase_date").notNull(),
  status: text("status").notNull().default('available'),
  location: text("location").notNull(),
  assignedToId: integer("assigned_to_id").references(() => staff.id),
  statusChangeDate: timestamp("status_change_date").notNull(),
  isDeleted: boolean("is_deleted").notNull().default(false),
});

export const assetHistory = pgTable("asset_history", {
  id: serial("id").primaryKey(),
  assetId: integer("asset_id").notNull().references(() => assets.id),
  staffId: integer("staff_id").notNull().references(() => staff.id),
  assignedAt: timestamp("assigned_at").notNull(),
  returnedAt: timestamp("returned_at"),
  notes: text("notes"),
});

export const activityLogs = pgTable("activity_logs", {
  id: serial("id").primaryKey(),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(), // 'staff' or 'asset'
  entityId: integer("entity_id").notNull(),
  description: text("description").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const adminSchema = createInsertSchema(admin).extend({
  password: z.string(),
  otpPassword: z.string().nullable()
});

export const changePasswordSchema = z.object({
  currentPassword: z.string(),
  newPassword: z.string(),
});

export const insertProductSchema = createInsertSchema(products).pick({
  name: true,
  description: true,
  category: true,
  brand: true,
  model: true,
}).extend({
  name: z.string().min(1, "Name is required"),
  category: z.string().min(1, "Category is required"),
});

// Custom date validation using date-fns
const dateStringSchema = z.string().refine((val) => {
  try {
    const normalized = val.replace(/\//g, "-");
    const parsedDate = parse(normalized, 'MM-dd-yyyy', new Date());
    return isValid(parsedDate);
  } catch {
    return false;
  }
}, {
  message: "Invalid date format. Please use MM-DD-YYYY or MM/DD/YYYY format",
});

// Asset status validation
export const assetStatusSchema = z.enum(['available', 'checkedout', 'retired', 'lost', 'damaged', 'in_repair', 'broken']);
export const assetLocationSchema = z.enum(['MANHATTAN', 'BROOKLYN']);

// Add location validation schema
export const staffLocationSchema = z.enum(['MANHATTAN', 'BROOKLYN']);

export const insertStaffSchema = createInsertSchema(staff).pick({
  netid: true,
  name: true,
  number: true,
  officeNumber: true,
}).extend({
  dateOfJoining: dateStringSchema,
  location: staffLocationSchema,
}).refine((data) => {
  if (!data.netid || data.netid.trim() === '') {
    throw new Error('Net ID (Email) is required');
  }
  if (!data.name || data.name.trim() === '') {
    throw new Error('Name is required');
  }
  return true;
});

export const insertAssetSchema = createInsertSchema(assets).pick({
  productId: true,
  identificationNumber: true,
  description: true,
}).extend({
  purchaseDate: dateStringSchema,
  statusChangeDate: dateStringSchema,
  status: assetStatusSchema.default('available'),
  location: assetLocationSchema,
  assignedToId: z.number().nullable().optional(),
}).refine((data) => {
  if (!data.identificationNumber || data.identificationNumber.trim() === '') {
    throw new Error('ID Number is required');
  }
  if (!data.productId) {
    throw new Error('Product ID is required');
  }
  if (!data.statusChangeDate || data.statusChangeDate.trim() === '') {
    throw new Error('Status change date is required');
  }
  return true;
});

export const insertAssetHistorySchema = createInsertSchema(assetHistory).pick({
  assetId: true,
  staffId: true,
  notes: true,
}).extend({
  assignedAt: dateStringSchema,
  returnedAt: z.string().nullable(),
});

export const insertActivityLogSchema = createInsertSchema(activityLogs).pick({
  action: true,
  entityType: true,
  entityId: true,
  description: true,
});

// Add pagination schema
export const paginationSchema = z.object({
  limit: z.number().min(0).default(10),
  offset: z.number().min(0).default(0)
});

export type PaginationParams = z.infer<typeof paginationSchema>;

// Type exports
export type Admin = typeof admin.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type Asset = typeof assets.$inferSelect;
export type AssetHistory = typeof assetHistory.$inferSelect;
export type ActivityLog = typeof activityLogs.$inferSelect;

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type InsertStaff = z.infer<typeof insertStaffSchema>;
export type InsertAsset = z.infer<typeof insertAssetSchema>;
export type InsertAssetHistory = z.infer<typeof insertAssetHistorySchema>;
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;

export type AssetWithProductAPI = Omit<Asset, 'product'> & { product: Product };

// Paginated response types
export interface PaginatedResponse<T> {
  data: T[];
  totalCount: number;
}

export type AssetsResponse = PaginatedResponse<Asset>;
export type AssetsWithProductResponse = PaginatedResponse<AssetWithProductAPI>;
export type ProductsResponse = PaginatedResponse<Product>;
export type StaffResponse = PaginatedResponse<Staff>;

// Login response schemas
export const initialLoginResponseSchema = z.object({
  user: z.object({
    id: z.number(),
    username: z.string(),
    password: z.string(),
    otpPassword: z.string().nullable()
  }),
  recoveryPassword: z.string()
});

export const subsequentLoginResponseSchema = z.object({
  user: z.object({
    id: z.number(),
    username: z.string(),
    password: z.string(),
    otpPassword: z.string().nullable()
  })
});

// Update to match actual server response format
export const loginResponseSchema = z.union([
  initialLoginResponseSchema,
  subsequentLoginResponseSchema
]);

// Login form schema
export const loginFormSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required")
});