import { useQuery } from "@tanstack/react-query";
import { AssetWithProductAPI, Staff, AssetsWithProductResponse } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, FileDown, Edit, History, ArchiveRestore, ArchiveX, ChevronUp, ChevronDown, Package } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import React from "react";
import { NavBar } from "@/components/ui/navbar";
import { ExportDialog } from "@/components/ui/export-dialog";
import { Pagination } from "@/components/ui/pagination";
import { fetchAssets, fetchAllAssets, restoreAssetById, fetchStaffByIds } from "@/services";
import { formatAssetStatus, formatLocation } from "@/lib/utils";
import { formatDate } from "@/lib/date-utils";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { AssetHistoryTable } from "@/components/asset-history";
import { AssetForm } from "@/components/forms/asset-form";
import { QRCodeGenerator } from "@/components/ui/qr-code-generator";
import { DeleteConfirm } from "@/components/popup/delete-confirm-popup";
import { deleteAssetById } from "@/services";
import { useScrollToBottom } from "@/components/ui/pagination";
import { DataTable, DataTableHeader, DataTableBody, DataTableRow, DataTableCell, DataTableHead } from "@/components/ui/data-table";

export default function AssetsPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingAsset, setDeletingAsset] = useState<AssetWithProductAPI | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [sortColumn, setSortColumn] = useState<string>("identificationNumber");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [assetsPerPage, setAssetsPerPage] = useState(10);
  const [showDeleted, setShowDeleted] = useState(false);
  const [restoringAssetId, setRestoringAssetId] = useState<number | null>(null);
  const [shouldScroll, setShouldScroll] = useState(false);
  const [lastPageChange, setLastPageChange] = useState(0);

  // Debounce search
  const debouncedSearch = useRef<NodeJS.Timeout>();
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(search);

  const [summaryCollapsed, setSummaryCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        return JSON.parse(localStorage.getItem('assetsSummaryCollapsed') || 'false');
      } catch {
        return false;
      }
    }
    return false;
  });

  useEffect(() => {
    localStorage.setItem('assetsSummaryCollapsed', JSON.stringify(summaryCollapsed));
  }, [summaryCollapsed]);

  useEffect(() => {
    console.log('🔍 [AssetsPage] Search term changed:', search);
    if (debouncedSearch.current) {
      clearTimeout(debouncedSearch.current);
    }

    debouncedSearch.current = setTimeout(() => {
      console.log('🔍 [AssetsPage] Debounced search term updated:', search);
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
  const offset = (currentPage - 1) * assetsPerPage;

  // Fetch paginated and filtered assets with search
  const { 
    data: assetsResponse = { data: [], totalCount: 0 }, 
    isLoading: isLoadingAssets 
  } = useQuery<AssetsWithProductResponse>({
    queryKey: ["/api/assets", { limit: assetsPerPage, offset, q: debouncedSearchTerm, includeDeleted: showDeleted }],
    queryFn: () => fetchAssets({ limit: assetsPerPage, offset, q: debouncedSearchTerm, includeDeleted: showDeleted })
  });



  // Log search results
  useEffect(() => {
    if (assetsResponse) {
      console.log('🔍 [AssetsPage] Search results:', { 
        searchTerm: debouncedSearchTerm,
        totalResults: assetsResponse.totalCount,
        currentPage,
        assetsPerPage,
        results: assetsResponse.data.map(asset => ({
          id: asset.id,
          identificationNumber: asset.identificationNumber,
          product: asset.product?.name
        }))
      });
    }
  }, [assetsResponse, debouncedSearchTerm, currentPage, assetsPerPage]);

  const assets = assetsResponse.data;

  // Extract unique staff IDs from assets
  const staffIds = Array.from(new Set(
    assets
      .map(asset => asset.assignedToId)
      .filter((id): id is number => id != null)
  ));

  // Fetch staff members for displaying assigned staff names in the table
  const { data: staffMembers = [] } = useQuery<Staff[]>({
    queryKey: ["/api/staff", "byIds", staffIds],
    queryFn: () => fetchStaffByIds(staffIds),
    enabled: staffIds.length > 0
  });

  // Create a map for quick staff lookup
  const staffMap = new Map(staffMembers.map(staff => [staff.id, staff]));

  // Sort assets
  const sortedAssets: AssetWithProductAPI[] = [...assets].sort((a, b) => {
    let aValue: string;
    let bValue: string;

    if (sortColumn === "brand") {
      aValue = (a.product?.brand || "").toString().toLowerCase();
      bValue = (b.product?.brand || "").toString().toLowerCase();
    } else if (sortColumn === "model") {
      aValue = (a.product?.model || "").toString().toLowerCase();
      bValue = (b.product?.model || "").toString().toLowerCase();
    } else {
      aValue = (a[sortColumn as keyof AssetWithProductAPI] || "").toString().toLowerCase();
      bValue = (b[sortColumn as keyof AssetWithProductAPI] || "").toString().toLowerCase();
    }

    if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
    if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  const handlePageChange = (page: number) => {
    setShouldScroll(true);
    setCurrentPage(page);
    setLastPageChange(Date.now());
  };

  const handleAssetsPerPageChange = (newAssetsPerPage: number) => {
    setAssetsPerPage(newAssetsPerPage);
    setCurrentPage(1); // Reset to first page when changing products per page
  };

  const [editingAsset, setEditingAsset] = useState<AssetWithProductAPI | undefined>(undefined);

  useScrollToBottom(
    [assetsResponse, lastPageChange],
    assetsResponse && assetsResponse.data.length > 0 && shouldScroll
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
      <div className="container mx-auto px-4 lg:px-8">
        <h1 className="text-4xl font-bold mb-2">Assets Management</h1>
        <p className="text-muted-foreground mb-8">Track and manage your inventory assets</p>

        <div className="flex items-center mb-2">
          <span className="font-medium mr-2">Summary</span>
          {summaryCollapsed ? (
            <button
              className="p-1 rounded hover:bg-muted/70 flex items-center"
              aria-label="Expand summary"
              onClick={() => setSummaryCollapsed(false)}
            >
              <ChevronDown className="h-5 w-5" />
              <span className="ml-1 text-sm">Show</span>
            </button>
          ) : (
            <button
              className="p-1 rounded hover:bg-muted/70 flex items-center"
              aria-label="Collapse summary"
              onClick={() => setSummaryCollapsed(true)}
            >
              <ChevronUp className="h-5 w-5" />
              <span className="ml-1 text-sm">Hide</span>
            </button>
          )}
        </div>
        {!summaryCollapsed && (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mb-8">
            <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg p-6 flex flex-col justify-between">
              <div className="flex items-center gap-2 mb-2">
                <Package className="h-5 w-5 text-primary" />
                <span className="text-lg font-medium">Total Assets</span>
              </div>
              <div>
                <p className="text-4xl font-bold text-primary">{assetsResponse.totalCount}</p>
                <p className="text-sm text-muted-foreground mt-1">Assets in inventory</p>
              </div>
            </div>
            {/* Add more cards here for other useful info if desired */}
          </div>
        )}

        <DataTable
          isLoading={isLoadingAssets}
          searchComponent={
            <div className="flex gap-4 w-full md:w-auto">
              <Input
                placeholder="Search assets..."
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
              {isLoadingAssets && search && (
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
              <Button onClick={() => setIsAddFormOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Asset
              </Button>
            </div>
          }
        >
          <Table>
            <DataTableHeader>
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "identificationNumber") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("identificationNumber");
                }}
                sortDirection={sortColumn === "identificationNumber" ? sortDirection : null}
              >
                ID Number
              </DataTableHead>
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "status") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("status");
                }}
                sortDirection={sortColumn === "status" ? sortDirection : null}
              >
                Status
              </DataTableHead>
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "location") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("location");
                }}
                sortDirection={sortColumn === "location" ? sortDirection : null}
              >
                Location
              </DataTableHead>
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "assignedToId") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("assignedToId");
                }}
                sortDirection={sortColumn === "assignedToId" ? sortDirection : null}
              >
                Assigned To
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
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "model") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("model");
                }}
                sortDirection={sortColumn === "model" ? sortDirection : null}
              >
                Model
              </DataTableHead>
              <DataTableHead>Description</DataTableHead>
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "statusChangeDate") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("statusChangeDate");
                }}
                sortDirection={sortColumn === "statusChangeDate" ? sortDirection : null}
              >
                Last Change
              </DataTableHead>
              <DataTableHead>Actions</DataTableHead>
            </DataTableHeader>
            <DataTableBody>
              {sortedAssets.map((asset: AssetWithProductAPI) => (
                <DataTableRow key={asset.id}>
                  <DataTableCell>{asset.identificationNumber}</DataTableCell>
                  <DataTableCell>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      asset.status === "available"
                        ? "bg-green-100 text-green-800"
                        : asset.status === "checkedout"
                        ? "bg-yellow-100 text-yellow-800"
                        : asset.status === "retired"
                        ? "bg-gray-100 text-gray-800"
                        : asset.status === "lost"
                        ? "bg-red-100 text-red-800"
                        : asset.status === "damaged"
                        ? "bg-orange-100 text-orange-800"
                        : asset.status === "in_repair"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-red-100 text-red-800"
                    }`}>
                      {formatAssetStatus(asset.status)}
                    </span>
                  </DataTableCell>
                  <DataTableCell>{formatLocation(asset.location)}</DataTableCell>
                  <DataTableCell>
                    {asset.assignedToId ? staffMap.get(asset.assignedToId)?.name || "Unknown" : "Unassigned"}
                  </DataTableCell>
                  <DataTableCell>
                    {asset.product?.brand
                      ? asset.product.brand.length > 16
                        ? asset.product.brand.slice(0, 16) + "..."
                        : asset.product.brand
                      : (asset.product ? String(asset.product.brand) : "-")}
                  </DataTableCell>
                  <DataTableCell>
                    {asset.product?.model
                      ? asset.product.model.length > 16
                        ? asset.product.model.slice(0, 16) + "..."
                        : asset.product.model
                      : (asset.product ? String(asset.product.model) : "-")}
                  </DataTableCell>
                  <DataTableCell>
                    {asset.description
                      ? asset.description.length > 20
                        ? asset.description.slice(0, 20) + "..."
                        : asset.description
                      : "-"}
                  </DataTableCell>
                  <DataTableCell className="text-muted-foreground">
                    {formatDate(asset.statusChangeDate)}
                  </DataTableCell>
                  <DataTableCell>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="icon"
                        className={asset.status === "retired" ? "opacity-50 cursor-not-allowed" : ""}
                        onClick={() => {
                          if (asset.status === "retired") {
                            toast({
                              title: "Cannot edit retired asset",
                              description: "Retired assets cannot be modified",
                              variant: "destructive"
                            });
                            return;
                          }
                          setEditingAsset(asset);
                          setIsAddFormOpen(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>

                      <Sheet>
                        <SheetTrigger asChild>
                          <Button variant="outline" size="icon">
                            <History className="h-4 w-4" />
                          </Button>
                        </SheetTrigger>
                        <SheetContent>
                          <AssetHistoryTable assetId={asset.id} />
                        </SheetContent>
                      </Sheet>

                      <QRCodeGenerator asset={asset} />
                      {asset.isDeleted ? (
                        <Button
                          variant="outline"
                          size="icon"
                          className="hover:bg-green-100"
                          aria-label="Restore asset"
                          disabled={restoringAssetId === asset.id}
                          onClick={async () => {
                            setRestoringAssetId(asset.id);
                            try {
                              await restoreAssetById(asset.id);
                              toast({ title: `Asset restored` });
                            } catch (error) {
                              toast({ title: "Failed to restore asset", description: error instanceof Error ? error.message : String(error), variant: "destructive" });
                            } finally {
                              setRestoringAssetId(null);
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
                          aria-label="Delete asset"
                          onClick={() => {
                            setDeletingAsset(asset);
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
              totalCount={assetsResponse.totalCount}
              currentPage={currentPage}
              productsPerPage={assetsPerPage}
              onPageChange={handlePageChange}
              onProductsPerPageChange={handleAssetsPerPageChange}
              productLabel="assets"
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
          exportName="assets"
          localObjects={sortedAssets}
          fetchAllObjects={fetchAllAssets}
          getExportFields={(asset: AssetWithProductAPI) => {
            const fields = Object.entries(asset)
            .filter(([key]) => key !== 'product')
            .map(([_, value]) => {
              if (value === null || value === undefined) return "";
              return String(value);
            });
            return fields;
          }}
          headers={Object.keys(sortedAssets[0] || {}).filter(key => key !== 'product')}
        />

        <Sheet open={isAddFormOpen} onOpenChange={setIsAddFormOpen}>
          <SheetContent>
            <AssetForm 
              asset={editingAsset}
              onSuccess={() => {
                setIsAddFormOpen(false);
                setEditingAsset(undefined);
              }}
            />
          </SheetContent>
        </Sheet>

        {/* Delete Confirm Dialog */}
        <DeleteConfirm
          open={deleteDialogOpen}
          onOpenChange={(open) => {
            setDeleteDialogOpen(open);
            if (!open) setDeletingAsset(null);
          }}
          name={deletingAsset?.identificationNumber || ""}
          type="asset"
          loading={isDeleting}
          onConfirm={async () => {
            if (!deletingAsset) return;
            setIsDeleting(true);
            try {
              await deleteAssetById(deletingAsset.id);
              toast({ title: "Asset deleted" });
              setDeleteDialogOpen(false);
              setDeletingAsset(null);
            } catch (error) {
              toast({
                title: "Failed to delete asset",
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
