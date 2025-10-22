import { useState, useEffect } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Loader2 } from "lucide-react";
import { CreateButton } from "@/components/ui/create-button";
import { resetSearchQueries } from "@/services";
 
interface GetCreateFormProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onItemSelected: (itemId: number) => void;
  // API configuration
  apiEndpoint: string;
  queryKey: string;
  fetchFunction: (_params: { limit: number; offset: number; q?: string }) => Promise<{ data: T[]; totalCount: number }>;
  // Display configuration
  subjectName: string; // e.g., "Product", "Staff"
  displayName: (_item: T) => string; // Function to get display name
  displaySubtitle?: (_item: T) => string; // Optional subtitle
  // Create functionality
  CreatePopupComponent: React.ComponentType<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onItemCreated: (_itemId: number) => void;
  }>;
  // Search configuration
  searchFields?: (keyof T)[]; // Fields to search in
  itemsPerPage?: number;
}

export function GetCreateForm<T extends { id: number }>({
  open: _open,
  onOpenChange,
  onItemSelected,
  apiEndpoint: _apiEndpoint,
  queryKey,
  fetchFunction,
  subjectName,
  displayName,
  displaySubtitle,
  CreatePopupComponent,
  searchFields = [],
  itemsPerPage = 10,
}: GetCreateFormProps<T>) {
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Reset query when search is cleared
  useEffect(() => {
    if (!search) {
      resetSearchQueries(queryKey);
    }
  }, [search, queryKey]);

  // Fetch items with pagination
  const { 
    data: response, 
    isLoading: isLoadingItems,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: [queryKey, search],
    queryFn: ({ pageParam = 0 }) => fetchFunction({ 
      limit: itemsPerPage, 
      offset: pageParam * itemsPerPage, 
      q: search 
    }),
    getNextPageParam: (lastPage, allPages) => {
      const nextOffset = allPages.length * itemsPerPage;
      return nextOffset < lastPage.totalCount ? allPages.length : undefined;
    },
    initialPageParam: 0
  });

  const items = response?.pages.flatMap((page) => page.data) || [];
  
  // Filter items based on search fields if provided
  const filteredItems = searchFields.length > 0 
    ? items.filter((item) =>
        searchFields.some(field => {
          const value = item[field];
          return value && String(value).toLowerCase().includes(search.toLowerCase());
        })
      )
    : items;

  // Always select the item (new or existing) after creation, even if it already exists in the list.
  const handleItemCreated = (itemId: number | string) => {
    // Select the item in the parent form
    onItemSelected(Number(itemId));
    // Close the create popup and the sheet
    setIsCreateOpen(false);
    onOpenChange(false);
  };

  return (
    <Sheet open={_open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:w-[400px]">
        <SheetHeader>
          <SheetTitle>Select/Create {subjectName}</SheetTitle>
        </SheetHeader>
        <div className="py-4">
          <Input
            placeholder={`Search ${subjectName.toLowerCase()}s...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="mb-4"
          />
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {isLoadingItems ? (
              <div className="flex justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center text-sm text-muted-foreground">
                No {subjectName.toLowerCase()}s found
              </div>
            ) : (
              <>
                {filteredItems.map((item) => (
                  <Button
                    key={item.id}
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      onItemSelected(Number(item.id));
                      onOpenChange(false);
                    }}
                  >
                    <div className="text-left">
                      <p className="font-medium">{displayName(item)}</p>
                      {displaySubtitle && (
                        <p className="text-sm text-muted-foreground">{displaySubtitle(item)}</p>
                      )}
                    </div>
                  </Button>
                ))}
                {hasNextPage && !search && (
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
              setIsCreateOpen(true);
            }}>
              Create New {subjectName}
            </CreateButton>
          </div>
        </div>

        <CreatePopupComponent 
          open={isCreateOpen} 
          onOpenChange={setIsCreateOpen}
          onItemCreated={handleItemCreated} // Always selects the item after creation
        />
      </SheetContent>
    </Sheet>
  );
}
