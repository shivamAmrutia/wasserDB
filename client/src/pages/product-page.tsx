import { useQuery } from "@tanstack/react-query";
import { Product, ProductsResponse, AssetWithProductAPI } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Table } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, FileDown, Edit, ArchiveRestore, ArchiveX, ChevronUp, ChevronDown, Package, Laptop } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import React from "react";
import { NavBar } from "@/components/ui/navbar";
import { ProductForm } from "@/components/forms/product-form";
import { ExportDialog } from "@/components/ui/export-dialog";
import { Pagination } from "@/components/ui/pagination";
import { fetchProducts, fetchAllCategories, CategoryWithCount, fetchAllProducts, deleteProductById, restoreProductById } from "@/services";
import { DeleteConfirm } from "@/components/popup/delete-confirm-popup";
import { useScrollToBottom } from "@/components/ui/pagination";
import { DataTable, DataTableHeader, DataTableBody, DataTableRow, DataTableCell, DataTableHead } from "@/components/ui/data-table";

export default function ProductPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [sortColumn, setSortColumn] = useState<string>("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [productsPerPage, setProductsPerPage] = useState(10);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>();
  const [isEditSheetOpen, setIsEditSheetOpen] = useState(false);
  const [assetsSheetProduct, setAssetsSheetProduct] = useState<Product | undefined>();
  const [isAssetsSheetOpen, setIsAssetsSheetOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleted, setShowDeleted] = useState(false);
  const [restoringProductId, setRestoringProductId] = useState<number | null>(null);
  const [categoriesCollapsed, setCategoriesCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        return JSON.parse(localStorage.getItem('categoriesCollapsed') || 'false');
      } catch {
        return false;
      }
    }
    return false;
  });
  const [isAddProductSheetOpen, setIsAddProductSheetOpen] = useState(false);
  const [shouldScroll, setShouldScroll] = useState(false);
  const [lastPageChange, setLastPageChange] = useState(0);

  // Debounce search
  const debouncedSearch = useRef<NodeJS.Timeout>();
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(search);

  useEffect(() => {
    if (debouncedSearch.current) {
      clearTimeout(debouncedSearch.current);
    }

    debouncedSearch.current = setTimeout(() => {
      setDebouncedSearchTerm(search);
      setCurrentPage(1); // Reset to first page on new search
    }, 300);

    return () => {
      if (debouncedSearch.current) {
        clearTimeout(debouncedSearch.current);
      }
    };
  }, [search]);

  // Calculate offset for pagination
  const offset = (currentPage - 1) * productsPerPage;

  // Fetch paginated and filtered products with search
  const { 
    data: productsResponse = { data: [], totalCount: 0 }, 
    isLoading: isLoadingProducts 
  } = useQuery<ProductsResponse>({
    queryKey: ["/api/products", { limit: productsPerPage, offset, q: debouncedSearchTerm, includeDeleted: showDeleted }],
    queryFn: () => fetchProducts({ limit: productsPerPage, offset, q: debouncedSearchTerm, includeDeleted: showDeleted })
  });

  // Log search results
  useEffect(() => {
    if (productsResponse) {
      console.log('🔍 Search results:', { 
        searchTerm: debouncedSearchTerm,
        totalResults: productsResponse.totalCount,
        currentPage,
        productsPerPage
      });
    }
  }, [productsResponse, debouncedSearchTerm, currentPage, productsPerPage]);

  const { 
    data: categoriesData = []
  } = useQuery<CategoryWithCount[]>({
    queryKey: ["categories"],
    queryFn: fetchAllCategories
  });

  const categories = ["all", ...categoriesData.map((c: CategoryWithCount) => c.category)];

  const { data: assetsResponse = { data: [], totalCount: 0 } } = useQuery<{ data: AssetWithProductAPI[]; totalCount: number }>({
    queryKey: ["/api/assets"],
    queryFn: () => fetch('/api/assets').then(res => res.json())
  });

  const products = productsResponse.data;
  const assets = assetsResponse.data;

  console.log("productsResponse", productsResponse);
  console.log("Products:", products);

  // Sort products
  const sortedProducts = [...products].sort((a, b) => {
    const aValue = (a[sortColumn as keyof Product] || "").toString().toLowerCase();
    const bValue = (b[sortColumn as keyof Product] || "").toString().toLowerCase();
    if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
    if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  // Count products by category
  const productCounts = products.reduce((acc, product) => {
    acc[product.category] = (acc[product.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Get assets for each product
  const getProductAssets = (productId: number) => {
    return assets.filter((asset: AssetWithProductAPI) => asset.productId === productId);
  };


  const handlePageChange = (page: number) => {
    setShouldScroll(true);
    setCurrentPage(page);
    setLastPageChange(Date.now());
  };

  const handleProductsPerPageChange = (newProductsPerPage: number) => {
    setProductsPerPage(newProductsPerPage);
    setCurrentPage(1); // Reset to first page when changing products per page
  };

  useEffect(() => {
    localStorage.setItem('categoriesCollapsed', JSON.stringify(categoriesCollapsed));
  }, [categoriesCollapsed]);

  useScrollToBottom(
    [productsResponse, lastPageChange],
    productsResponse && productsResponse.data.length > 0 && shouldScroll
  );

  // Reset shouldScroll after scrolling
  useEffect(() => {
    if (shouldScroll) {
      setShouldScroll(false);
    }
  }, [shouldScroll]);

  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold mb-2">Products Management</h1>
        <p className="text-muted-foreground mb-8">Track and manage your inventory products</p>

        <div className="flex items-center mb-2">
          <span className="font-medium mr-2">Categories</span>
          {categoriesCollapsed ? (
            <button
              className="p-1 rounded hover:bg-muted/70 flex items-center"
              aria-label="Expand categories"
              onClick={() => setCategoriesCollapsed(false)}
            >
              <ChevronDown className="h-5 w-5" />
              <span className="ml-1 text-sm">Show</span>
            </button>
          ) : (
            <button
              className="p-1 rounded hover:bg-muted/70 flex items-center"
              aria-label="Collapse categories"
              onClick={() => setCategoriesCollapsed(true)}
            >
              <ChevronUp className="h-5 w-5" />
              <span className="ml-1 text-sm">Hide</span>
            </button>
          )}
        </div>
        {!categoriesCollapsed && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {categories.filter(cat => cat !== "all").map((category) => (
              <Card key={category} className="bg-gradient-to-br from-primary/10 to-primary/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    {category}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-4xl font-bold text-primary">{productCounts[category]}</p>
                  <p className="text-sm text-muted-foreground mt-1">Products in category</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <DataTable
          isLoading={isLoadingProducts}
          searchComponent={
            <div className="flex gap-4 w-full md:w-auto">
              <Input
                placeholder="Search items..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="max-w-sm"
              />
              <Button
                variant={showDeleted ? "destructive" : "outline"}
                onClick={() => setShowDeleted((prev) => !prev)}
                className="flex items-center gap-2"
              >
                {showDeleted ? "Hide Deleted" : "Show Deleted"}
              </Button>
              {isLoadingProducts && search && (
                <div className="flex items-center">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              )}
            </div>
          }
          actionComponent={
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsExportOpen(true)} className="flex items-center gap-2">
                <FileDown className="h-4 w-4" />
                Export
              </Button>
              <Sheet open={isAddProductSheetOpen} onOpenChange={setIsAddProductSheetOpen}>
                <SheetTrigger asChild>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Product
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <ProductForm 
                    categories={categoriesData.map(c => c.category)} 
                    onSuccess={() => setIsAddProductSheetOpen(false)}
                  />
                </SheetContent>
              </Sheet>
            </div>
          }
        >
          <Table>
            <DataTableHeader>
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "model") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("model");
                }}
                sortDirection={sortColumn === "model" ? sortDirection : null}
              >
                Model
              </DataTableHead>
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "name") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("name");
                }}
                sortDirection={sortColumn === "name" ? sortDirection : null}
              >
                Name
              </DataTableHead>
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "description") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("description");
                }}
                sortDirection={sortColumn === "description" ? sortDirection : null}
              >
                Description
              </DataTableHead>
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "category") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("category");
                }}
                sortDirection={sortColumn === "category" ? sortDirection : null}
              >
                Category
              </DataTableHead>
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "brand") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("brand");
                }}
                sortDirection={sortColumn === "brand" ? sortDirection : null}
              >
                Brand
              </DataTableHead>
              <DataTableHead>Actions</DataTableHead>
            </DataTableHeader>
            <DataTableBody>
              {sortedProducts.map((product) => (
                <DataTableRow key={product.id}>
                  <DataTableCell>{product.model}</DataTableCell>
                  <DataTableCell className="font-medium">{product.name}</DataTableCell>
                  <DataTableCell>{product.description}</DataTableCell>
                  <DataTableCell>{product.category}</DataTableCell>
                  <DataTableCell>{product.brand}</DataTableCell>
                  <DataTableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="hover:bg-primary/10"
                        onClick={() => {
                          setEditingProduct(product);
                          setIsEditSheetOpen(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="hover:bg-primary/10"
                        aria-label="View associated assets"
                        onClick={() => {
                          setAssetsSheetProduct(product);
                          setIsAssetsSheetOpen(true);
                        }}
                      >
                        <Laptop className="h-4 w-4" />
                      </Button>
                      {product.isDeleted ? (
                        <Button
                          variant="outline"
                          size="icon"
                          className="hover:bg-green-100"
                          aria-label="Restore product"
                          disabled={restoringProductId === product.id}
                          onClick={async () => {
                            setRestoringProductId(product.id);
                            try {
                              await restoreProductById(product.id);
                              toast({ title: `Product restored` });
                            } catch (error) {
                              toast({ title: "Failed to restore product", description: error instanceof Error ? error.message : String(error), variant: "destructive" });
                            } finally {
                              setRestoringProductId(null);
                            }
                          }}
                        >
                          <ArchiveRestore className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="icon"
                          className="hover:bg-destructive/10"
                          aria-label="Delete product"
                          onClick={() => {
                            setDeletingProduct(product);
                            setDeleteDialogOpen(true);
                          }}
                        >
                          <ArchiveX className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </DataTableCell>
                </DataTableRow>
              ))}
            </DataTableBody>
          </Table>

          {/* Only show pagination when not searching */}
          {!debouncedSearchTerm && (
            <Pagination
              totalCount={productsResponse.totalCount}
              currentPage={currentPage}
              productsPerPage={productsPerPage}
              onPageChange={handlePageChange}
              onProductsPerPageChange={handleProductsPerPageChange}
              productLabel="products"
            />
          )}

          {/* Show a message when searching */}
          {debouncedSearchTerm && (
            <div className="p-4 text-center text-sm text-muted-foreground">
              Showing all search results for "{debouncedSearchTerm}"
            </div>
          )}
        </DataTable>

        <ExportDialog
          open={isExportOpen}
          onOpenChange={setIsExportOpen}
          exportName="products"
          localObjects={sortedProducts}
          fetchAllObjects={fetchAllProducts}
          getExportFields={(product: Product) => {
            const fields = Object.entries(product)
              .map(([_, value]) => {
                return String(value);
              });
            return fields;
          }}
          headers={Object.keys(sortedProducts[0] || {})}
        />

        {/* Edit Product Sheet */}
        {editingProduct && (
          <Sheet open={isEditSheetOpen} onOpenChange={setIsEditSheetOpen}>
            <SheetContent>
              <ProductForm
                product={editingProduct}
                categories={categoriesData.map(c => c.category)}
                onSuccess={() => {
                  setIsEditSheetOpen(false);
                  setEditingProduct(undefined);
                }}
              />
            </SheetContent>
          </Sheet>
        )}

        {/* Associated Assets Sheet */}
        {assetsSheetProduct && (
          <Sheet open={isAssetsSheetOpen} onOpenChange={setIsAssetsSheetOpen}>
            <SheetContent>
              <div className="p-4">
                <h2 className="text-lg font-bold mb-2">Assets for {assetsSheetProduct.name}</h2>
                <div className="space-y-2">
                  {getProductAssets(assetsSheetProduct.id).length === 0 ? (
                    <p className="text-muted-foreground">No assets found</p>
                  ) : (
                    getProductAssets(assetsSheetProduct.id).map(asset => (
                      <div key={asset.id} className="border rounded p-2 flex flex-col">
                        <span className="font-medium">ID: {asset.identificationNumber}</span>
                        <span>Status: {asset.status}</span>
                        <span>Location: {asset.location}</span>
                        <span>Purchase Date: {new Date(asset.purchaseDate).toLocaleDateString()}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        )}

        {/* Delete Confirm Dialog */}
        <DeleteConfirm
          open={deleteDialogOpen}
          onOpenChange={(open) => {
            setDeleteDialogOpen(open);
            if (!open) setDeletingProduct(null);
          }}
          name={deletingProduct?.name || ""}
          type="product"
          loading={isDeleting}
          onConfirm={async () => {
            if (!deletingProduct) return;
            setIsDeleting(true);
            try {
              await deleteProductById(deletingProduct.id);
              toast({ title: "Product deleted" });
              setDeleteDialogOpen(false);
              setDeletingProduct(null);
            } catch (error) {
              toast({
                title: "Failed to delete product",
                description: error instanceof Error ? error.message : String(error),
                variant: "destructive"
              });
            } finally {
              setIsDeleting(false);
            }
          }}
        />
      </div>
    </div>
  );
}
