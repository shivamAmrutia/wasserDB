import { useState, useEffect } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Product, ProductsResponse } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Loader2 } from "lucide-react";
import { CreateButton } from "@/components/ui/create-button";
import { ProductPopup } from "@/components/popup/create-product-popup";
import { fetchProducts } from "@/services";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

interface GetCreateProductSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onItemSelected: (productId: number) => void;
}

export function GetCreateProductForm({ open, onOpenChange, onItemSelected }: GetCreateProductSheetProps) {
  const [productSearch, setProductSearch] = useState("");
  const [isCreateProductOpen, setIsCreateProductOpen] = useState(false);
  const productsPerPage = 10;
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(insertProductSchema),
    mode: "onSubmit",
    defaultValues: {
      name: "",
      description: "",
      category: "",
      brand: "",
      model: "",
    },
  });

  // Reset query when search is cleared
  useEffect(() => {
    if (!productSearch) {
      queryClient.resetQueries({ queryKey: ["/api/products", productSearch] });
    }
  }, [productSearch, queryClient]);

  // Fetch products for the dropdown with pagination
  const { 
    data: productsResponse, 
    isLoading: isLoadingProducts,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery<ProductsResponse, Error, { pages: ProductsResponse[], pageParams: number[] }, string[], number>({
    queryKey: ["/api/products", productSearch],
    queryFn: ({ pageParam = 0 }) => fetchProducts({ 
      limit: productsPerPage, 
      offset: pageParam * productsPerPage, 
      q: productSearch 
    }),
    getNextPageParam: (lastPage, allPages) => {
      const nextOffset = allPages.length * productsPerPage;
      return nextOffset < lastPage.totalCount ? allPages.length : undefined;
    },
    initialPageParam: 0
  });

  const products = productsResponse?.pages.flatMap((page: ProductsResponse) => page.data) || [];
  const filteredProducts = products.filter((product: Product) =>
    product.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    product.brand?.toLowerCase().includes(productSearch.toLowerCase()) ||
    product.model?.toLowerCase().includes(productSearch.toLowerCase())
  );

  const handleProductCreated = (productId: number) => {
    console.log("handleProductCreated called with:", productId);
    onItemSelected(productId);
    setIsCreateProductOpen(false);
    onOpenChange(false);
  };

  const handleProductSelected = (productId: number | string) => {
    onItemSelected(Number(productId));
    setIsCreateProductOpen(false);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:w-[400px] max-h-[90vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Select/Create Product</SheetTitle>
        </SheetHeader>
        <div className="py-4 flex flex-col h-full">
          <Input
            placeholder="Search products..."
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            className="mb-4"
          />
          <div className="space-y-2 flex-1 overflow-y-auto max-h-[50vh]">
            {isLoadingProducts ? (
              <div className="flex justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center text-sm text-muted-foreground">
                No products found
              </div>
            ) : (
              <>
                {filteredProducts.map((product) => (
                  <Button
                    key={product.id}
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      handleProductSelected(product.id);
                    }}
                  >
                    <div className="text-left">
                      <p className="font-medium">{product.name}</p>
                      <p className="text-sm text-muted-foreground">{product.brand} {product.model}</p>
                    </div>
                  </Button>
                ))}
                {hasNextPage && !productSearch && (
                  <Button
                    variant="outline"
                    className="w-full mt-4"
                    onClick={() => fetchNextPage()}
                    disabled={isFetchingNextPage}
                  >
                    {isFetchingNextPage ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Loading...
                      </>
                    ) : (
                      "Load More"
                    )}
                  </Button>
                )}
              </>
            )}
          </div>
          <div className="mt-4 pt-4 border-t">
            <CreateButton onClick={() => {
              setIsCreateProductOpen(true);
            }}>
              Create New Product
            </CreateButton>
          </div>
        </div>

        <ProductPopup 
          open={isCreateProductOpen} 
          onOpenChange={setIsCreateProductOpen}
          onItemCreated={handleProductCreated}
        />
      </SheetContent>
    </Sheet>
  );
}
