import { StaffResponse, ProductsResponse, Product, AssetsWithProductResponse, Admin, Staff } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";

interface FetchParams {
  limit: number;
  offset: number;
  q?: string;
  includeDeleted?: boolean;
}

export interface CategoryWithCount {
  category: string;
  count: number;
}

// Query Invalidation Functions
export function invalidateAssetsQueries(assetId?: number, assignedToId?: number, productId?: number) {
  // Invalidate all asset queries
  queryClient.invalidateQueries({ queryKey: ["/api/assets"] });
  queryClient.invalidateQueries({ queryKey: ["/api/assets", { includeDeleted: true }] });
  queryClient.invalidateQueries({ queryKey: ["/api/assets", { includeDeleted: false }] });
  
  // Invalidate specific asset queries if assetId provided
  if (assetId) {
    queryClient.invalidateQueries({ queryKey: [`/api/assets/${assetId}`] });
    queryClient.invalidateQueries({ queryKey: [`/api/assets/${assetId}/history`] });
  }
  
  // Invalidate staff assets if assignedToId provided
  if (assignedToId) {
    queryClient.invalidateQueries({ queryKey: [`/api/staff/${assignedToId}/assets`] });
  }
  
  // Invalidate product queries if productId provided
  if (productId) {
    queryClient.invalidateQueries({ queryKey: [`/api/products/${productId}`] });
  }
}

export function invalidateProductsQueries(productId?: number) {
  // Invalidate all product queries
  queryClient.invalidateQueries({ queryKey: ["/api/products"] });
  queryClient.invalidateQueries({ queryKey: ["/api/products", { includeDeleted: true }] });
  queryClient.invalidateQueries({ queryKey: ["/api/products", { includeDeleted: false }] });
  
  // Invalidate search queries (queries with search terms, including empty ones)
  // This ensures that when a new product is created, search results are updated
  queryClient.invalidateQueries({ 
    queryKey: ["/api/products"],
    predicate: (query) => {
      // Check if this is a search query (has a second element in the query key array)
      return Array.isArray(query.queryKey) && 
             query.queryKey.length >= 2 && 
             query.queryKey[0] === "/api/products" &&
             typeof query.queryKey[1] === 'string';
    }
  });
  
  // Invalidate specific product queries if productId provided
  if (productId) {
    queryClient.invalidateQueries({ queryKey: [`/api/products/${productId}`] });
  }
  
  // Invalidate assets since they depend on products
  queryClient.invalidateQueries({ queryKey: ["/api/assets"] });
  
  // Invalidate categories
  queryClient.invalidateQueries({ queryKey: ["categories"] });
}

export function invalidateStaffQueries(staffId?: number) {
  // Invalidate all staff queries
  queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
  queryClient.invalidateQueries({ queryKey: ["/api/staff", { includeDeleted: true }] });
  queryClient.invalidateQueries({ queryKey: ["/api/staff", { includeDeleted: false }] });
  
  // Invalidate specific staff queries if staffId provided
  if (staffId) {
    queryClient.invalidateQueries({ queryKey: [`/api/staff/${staffId}`] });
    queryClient.invalidateQueries({ queryKey: [`/api/staff/${staffId}/assets`] });
  }
  
  // Invalidate assets since they can be assigned to staff
  queryClient.invalidateQueries({ queryKey: ["/api/assets"] });
}

export function resetSearchQueries(queryKey: string, searchTerm?: string) {
  queryClient.resetQueries({ queryKey: [queryKey, searchTerm] });
}

export async function fetchStaffMembers({ limit, offset, q, includeDeleted = false }: FetchParams): Promise<StaffResponse> {
  const searchParams = new URLSearchParams({
    limit: limit.toString(),
    offset: offset.toString(),
    ...(q && { q }),
    ...(typeof includeDeleted === 'boolean' ? { includeDeleted: includeDeleted.toString() } : {})
  });

  const response = await fetch(`/api/staff?${searchParams.toString()}`);
  if (!response.ok) {
    throw new Error('Network response was not ok for staff members');
  }
  return response.json();
}

export async function fetchAllStaff(includeDeleted: boolean = false): Promise<StaffResponse> {
  console.log('🔍 [Service] Fetching staff with params:', { includeDeleted });
  try {
    // First get the total count
    const countResponse = await fetch(`/api/staff?limit=1&offset=0&includeDeleted=${includeDeleted}`);
    if (!countResponse.ok) {
      throw new Error(`Failed to get total count: ${countResponse.status} ${countResponse.statusText}`);
    }
    
    const countData = await countResponse.json();
    console.log('✅ [Service] Getting total count for fetchAllStaff:', { 
      totalCount: countData.totalCount,
      includeDeleted
    });

    // Then fetch all staff
    const staffResponse = await fetch(`/api/staff?limit=${countData.totalCount}&offset=0&includeDeleted=${includeDeleted}`);
    if (!staffResponse.ok) {
      throw new Error(`Failed to fetch all staff: ${staffResponse.status} ${staffResponse.statusText}`);
    }

    const staffData = await staffResponse.json();
    console.log('✅ [Service] Successfully fetched all staff:', { 
      fetchedCount: staffData.data.length,
      totalCount: staffData.totalCount,
      includeDeleted
    });
    
    return staffData;
  } catch (error) {
    console.error('❌ [Service] Error in fetchAllStaff:', error);
    throw error; // Re-throw to be handled by React Query
  }
}

export async function fetchStaffAssets(staffId: number) {
  // console.log("staffId", staffId)
  const response = await fetch(`/api/staff/${staffId}/assets`);
  if (!response.ok) {
    throw new Error('Failed to fetch staff assets');
  }
  // console.log("response", response)
  const assets = await response.json();
  // console.log("assets", assets)
  return {
    data: assets,
    totalCount: assets.length
  };
}

// Products services
export async function fetchProducts({ limit, offset, q, includeDeleted }: FetchParams): Promise<ProductsResponse> {
  console.log('🔍 [Service] Fetching products with params:', { limit, offset, q, includeDeleted });
  
  const searchParams = new URLSearchParams({
    limit: limit.toString(),
    offset: offset.toString(),
    ...(q && { q }),
    ...(typeof includeDeleted === 'boolean' ? { includeDeleted: includeDeleted.toString() } : {})
  });

  console.log('🔍 [Service] Request URL:', `/api/products?${searchParams.toString()}`);

  const response = await fetch(`/api/products?${searchParams.toString()}`);
  if (!response.ok) {
    console.error('❌ [Service] Error fetching products:', response.status, response.statusText);
    throw new Error('Network response was not ok for products');
  }
  
  const data = await response.json();
  console.log('✅ [Service] Received products response:', { 
    totalCount: data.totalCount,
    productsCount: data.data.length,
    firstProduct: data.data[0]
  });
  
  return data;
}

export async function fetchProductById(id: number): Promise<Product> {
  const response = await fetch(`/api/products/${id}`);
  if (!response.ok) {
    throw new Error('Failed to fetch product');
  }
  return response.json();
}

export async function createProduct(product: Partial<Product>): Promise<Product> {
  const response = await fetch('/api/products', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(product),
  });
  
  if (!response.ok) {
    throw new Error('Failed to create product');
  }
  const createdProduct = await response.json();
  
  // Invalidate related queries
  invalidateProductsQueries(createdProduct.id);
  
  return createdProduct;
}

export async function updateProduct(id: number, updates: Partial<Product>): Promise<Product> {
  const response = await fetch(`/api/products/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(updates),
  });
  
  if (!response.ok) {
    throw new Error('Failed to update product');
  }
  const updatedProduct = await response.json();
  
  // Invalidate related queries
  invalidateProductsQueries(updatedProduct.id);
  
  return updatedProduct;
}

export async function deleteProduct(id: number): Promise<void> {
  const response = await fetch(`/api/products/${id}`, {
    method: 'DELETE',
  });
  
  if (!response.ok) {
    throw new Error('Failed to delete product');
  }
  
  // Invalidate related queries
  invalidateProductsQueries(id);
}

export async function deleteProductById(id: number): Promise<void> {
  const response = await fetch(`/api/products/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error('Failed to delete product');
  }
  
  // Invalidate related queries
  invalidateProductsQueries(id);
}

export async function restoreProductById(id: number): Promise<void> {
  const response = await fetch(`/api/products/${id}/restore`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error('Failed to restore product');
  }
  
  // Invalidate related queries
  invalidateProductsQueries(id);
}

export async function fetchAllCategories(): Promise<CategoryWithCount[]> {
  const responseForTotalCount = await fetch(`/api/products?limit=1&offset=0`); //limit = 0 gets changed to the default values of  10 by the pagination schema  
  if (!responseForTotalCount.ok) {
    console.error('❌ [Service] Error fetching products for fetchAllCategories:', responseForTotalCount.status, responseForTotalCount.statusText);
    throw new Error('Network response was not ok for products');
  }
  
  const data = await responseForTotalCount.json();
  console.log('✅ [Service] Received products response for fetchAllCategories:', { 
    totalCount: data.totalCount,
  });

  const responseData = await fetch(`/api/products?limit=${data.totalCount}&offset=0`);
  if (!responseData.ok) {
    console.error('❌ [Service] Error fetching products for fetchAllCategories:', responseData.status, responseData.statusText);
    throw new Error('Network response was not ok for products');
  }

  const dataForCategories = await responseData.json();
  const categories = dataForCategories.data.map((product: Product) => product.category) as string[];
  
  // Create a dictionary to count categories
  const categoryDict: { [key: string]: number } = {};
  
  // Count each category
  categories.forEach(category => {
    categoryDict[category] = (categoryDict[category] || 0) + 1;
  });
  
  // Convert dictionary to array of objects
  const categoriesWithCounts = Object.keys(categoryDict).map(category => ({
    category,
    count: categoryDict[category]
  }));
  
  console.log('✅ [Service] Categories with counts:', categoriesWithCounts);

  return categoriesWithCounts;
}

export async function fetchAllProducts(includeDeleted: boolean = false): Promise<ProductsResponse> {
  console.log('🔍 [Service] Fetching products with params:', { includeDeleted });
  try {
    // First get the total count
    const countResponse = await fetch(`/api/products?limit=1&offset=0&includeDeleted=${includeDeleted}`);
    if (!countResponse.ok) {
      throw new Error(`Failed to get total count: ${countResponse.status} ${countResponse.statusText}`);
    }
    
    const countData = await countResponse.json();
    console.log('✅ [Service] Getting total count for fetchAllProducts:', { 
      totalCount: countData.totalCount,
      includeDeleted
    });

    // Then fetch all products
    const productsResponse = await fetch(`/api/products?limit=${countData.totalCount}&offset=0&includeDeleted=${includeDeleted}`);
    if (!productsResponse.ok) {
      throw new Error(`Failed to fetch all products: ${productsResponse.status} ${productsResponse.statusText}`);
    }

    const productsData = await productsResponse.json();
    console.log('✅ [Service] Successfully fetched all products:', { 
      fetchedCount: productsData.data.length,
      totalCount: productsData.totalCount,
      includeDeleted
    });
    
    return productsData;
  } catch (error) {
    console.error('❌ [Service] Error in fetchAllProducts:', error);
    throw error; // Re-throw to be handled by React Query
  }
}

export async function fetchAllAssets(includeDeleted: boolean = false): Promise<AssetsWithProductResponse> {
  console.log('🔍 [Service] Fetching assets with params:', { includeDeleted });
  try {
    // First get the total count
    const countResponse = await fetch(`/api/assets?limit=1&offset=0&includeDeleted=${includeDeleted}`);
    if (!countResponse.ok) {
      throw new Error(`Failed to get total count: ${countResponse.status} ${countResponse.statusText}`);
    }
    
    const countData = await countResponse.json();
    console.log('✅ [Service] Getting total count for fetchAllAssets:', { 
      totalCount: countData.totalCount,
      includeDeleted
    });

    // Then fetch all assets
    const assetsResponse = await fetch(`/api/assets?limit=${countData.totalCount}&offset=0&includeDeleted=${includeDeleted}`);
    if (!assetsResponse.ok) {
      throw new Error(`Failed to fetch all assets: ${assetsResponse.status} ${assetsResponse.statusText}`);
    }

    const assetsData = await assetsResponse.json();
    console.log('✅ [Service] Successfully fetched all assets:', { 
      fetchedCount: assetsData.data.length,
      totalCount: assetsData.totalCount,
      includeDeleted
    });
    
    return assetsData;
  } catch (error) {
    console.error('❌ [Service] Error in fetchAllAssets:', error);
    throw error; // Re-throw to be handled by React Query
  }
}

export async function fetchAssets({ limit, offset, q, includeDeleted = false }: FetchParams): Promise<AssetsWithProductResponse> {
  console.log('🔍 [Service] Fetching assets with params:', { limit, offset, q, includeDeleted });
  
  const searchParams = new URLSearchParams({
    limit: limit.toString(),
    offset: offset.toString(),
    ...(q && { q }),
    ...(typeof includeDeleted === 'boolean' ? { includeDeleted: includeDeleted.toString() } : {})
  });

  console.log('🔍 [Service] Request URL:', `/api/assets?${searchParams.toString()}`);

  const response = await fetch(`/api/assets?${searchParams.toString()}`);
  if (!response.ok) {
    console.error('❌ [Service] Error fetching assets:', response.status, response.statusText);
    throw new Error('Network response was not ok for assets');
  }
  
  const data = await response.json();
  console.log('✅ [Service] Received assets response:', { 
    totalCount: data.totalCount,
    assetsCount: data.data.length,
    firstAsset: data.data[0]
  });
  
  return data;
}

export async function fetchAssetHistory(assetId: number) {
  const response = await fetch(`/api/assets/${assetId}/history`);
  if (!response.ok) {
    throw new Error('Failed to fetch asset history');
  }
  return response.json();
}

export async function updateAsset(assetId: number, data: { 
  status?: "available" | "checkedout" | "retired" | "lost" | "damaged" | "in_repair" | "broken";
  location?: "MANHATTAN" | "BROOKLYN";
  assignedToId?: number | null;
  description?: string;
}) {
  const response = await fetch(`/api/assets/${assetId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to update asset");
  const updatedAsset = await response.json();
  
  // Invalidate related queries
  invalidateAssetsQueries(assetId, data.assignedToId || undefined);
  
  return updatedAsset;
}

export async function fetchStaffById(id: number) {
  const response = await fetch(`/api/staff/${id}`);
  if (!response.ok) {
    throw new Error('Failed to fetch staff member');
  }
  return response.json();
}

export async function fetchStaffByIds(ids: number[]): Promise<Staff[]> {
  if (ids.length === 0) return [];
  
  // Remove duplicates and filter out null/undefined values
  const uniqueIds = Array.from(new Set(ids.filter(id => id != null)));
  
  if (uniqueIds.length === 0) return [];
  
  // Fetch all staff members and filter by the requested IDs
  // This is more efficient than making individual requests for each ID
  const response = await fetch('/api/staff?limit=1000&offset=0'); // Fetch a large number to get all staff
  if (!response.ok) {
    throw new Error('Failed to fetch staff members');
  }
  
  const staffResponse = await response.json();
  const allStaff = staffResponse.data;
  
  // Filter to only return the requested staff members
  const requestedStaff = allStaff.filter((staff: Staff) => uniqueIds.includes(staff.id));
  
  return requestedStaff;
}

export async function upsertStaff(staff: any, data: any) {
  const method = staff ? "PATCH" : "POST";
  const url = staff ? `/api/staff/${staff.id}` : "/api/staff";
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || `Failed to ${staff ? "update" : "create"} staff`);
  }
  const result = await res.json();
  
  // Invalidate related queries
  invalidateStaffQueries(result.id);
  
  return result;
}

export async function upsertProduct(product: any, data: any) {
  const method = product ? "PATCH" : "POST";
  const url = product ? `/api/products/${product.id}` : "/api/products";
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || `Failed to ${product ? "update" : "create"} product`);
  }
  const result = await res.json();
  
  // Invalidate related queries
  invalidateProductsQueries(result.id);
  
  return result;
}

export async function deleteStaffById(id: number): Promise<void> {
  const response = await fetch(`/api/staff/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error('Failed to delete staff member');
  }
  
  // Invalidate related queries
  invalidateStaffQueries(id);
}

export async function deleteAssetById(id: number): Promise<void> {
  const response = await fetch(`/api/assets/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error('Failed to delete asset');
  }
  
  // Invalidate related queries - we need to get the asset data first to know related IDs
  // This is a limitation of the current approach, but we can invalidate all asset queries
  invalidateAssetsQueries();
}

export async function upsertAsset(asset: any, data: any) {
  const method = asset ? "PATCH" : "POST";
  const url = asset ? `/api/assets/${asset.id}` : "/api/assets";
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || `Failed to ${asset ? "update" : "create"} asset`);
  }
  const result = await res.json();
  
  // Invalidate related queries
  const previousAssignedToId = asset?.assignedToId;
  invalidateAssetsQueries(result.id, result.assignedToId || undefined);
  
  // If assignment changed, invalidate previous staff's assets
  if (previousAssignedToId && previousAssignedToId !== result.assignedToId) {
    queryClient.invalidateQueries({ queryKey: [`/api/staff/${previousAssignedToId}/assets`] });
  }
  
  return result;
}

export async function restoreAssetById(id: number): Promise<void> {
  const response = await fetch(`/api/assets/${id}/restore`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error('Failed to restore asset');
  }
  
  // Invalidate related queries
  invalidateAssetsQueries(id);
}

export async function restoreStaffById(id: number): Promise<void> {
  const response = await fetch(`/api/staff/${id}/restore`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error('Failed to restore staff');
  }
  
  // Invalidate related queries
  invalidateStaffQueries(id);
}

// export async function fetchAllAssets(): Promise<StaffResponse> {
//   try {
//     // First get the total count
//     const countResponse = await fetch(`/api/staff?limit=1&offset=0`);
//     if (!countResponse.ok) {
//       throw new Error(`Failed to get total count: ${countResponse.status} ${countResponse.statusText}`);
//     }
    
//     const countData = await countResponse.json();
//     console.log('✅ [Service] Getting total count for fetchAllStaff:', { 
//       totalCount: countData.totalCount,
//     });

//     // Then fetch all staff
//     const staffResponse = await fetch(`/api/staff?limit=${countData.totalCount}&offset=0`);
//     if (!staffResponse.ok) {
//       throw new Error(`Failed to fetch all staff: ${staffResponse.status} ${staffResponse.statusText}`);

// Auth services
export async function fetchCurrentUser(): Promise<Admin> {
  const response = await fetch('/api/user');
  if (!response.ok) {
    throw new Error('Failed to fetch current user');
  }
  return response.json();
}

export async function loginUser(credentials: { username: string; password: string }): Promise<Admin> {
  const response = await fetch('/api/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(credentials),
  });
  
  if (!response.ok) {
    throw new Error('Failed to login');
  }
  
  const data = await response.json();
  return data.user;
}

export async function logoutUser(): Promise<void> {
  const response = await fetch('/api/logout', {
    method: 'POST',
  });
  
  if (!response.ok) {
    throw new Error('Failed to logout');
  }
}