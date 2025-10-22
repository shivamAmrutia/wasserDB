import { useQuery } from "@tanstack/react-query";
import { Staff, AssetsResponse } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Table } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Edit, Laptop, FileDown, ArchiveRestore, ArchiveX, ChevronUp, ChevronDown, Users } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import React from "react";
import { NavBar } from "@/components/ui/navbar";
import { ExportDialog } from "@/components/ui/export-dialog";
import { StaffForm } from "@/components/forms/staff-form";
import { formatDate } from "@/lib/date-utils";
import { Pagination } from "@/components/ui/pagination";
import { fetchStaffMembers, fetchStaffAssets, fetchAllStaff, deleteStaffById, restoreStaffById } from "@/services";
import { formatLocation } from "@/lib/utils";
import { DeleteConfirm } from "@/components/popup/delete-confirm-popup";
import { useScrollToBottom } from "@/components/ui/pagination";
import { DataTable, DataTableHeader, DataTableBody, DataTableRow, DataTableCell, DataTableHead } from "@/components/ui/data-table";


export default function StaffPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | undefined>();
  const [currentPage, setCurrentPage] = useState(1);
  const [productsPerPage, setProductsPerPage] = useState(10);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingStaff, setDeletingStaff] = useState<Staff | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleted, setShowDeleted] = useState(false);
  const [restoringStaffId, setRestoringStaffId] = useState<number | null>(null);
  const [shouldScroll, setShouldScroll] = useState(false);
  const [lastPageChange, setLastPageChange] = useState(0);
  const [summaryCollapsed, setSummaryCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        return JSON.parse(localStorage.getItem('staffSummaryCollapsed') || 'false');
      } catch {
        return false;
      }
    }
    return false;
  });
  const [sortColumn, setSortColumn] = useState<string>("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  // Calculate offset based on current page
  const offset = (currentPage - 1) * productsPerPage;

  // Fetch staff data with pagination and search
  const { 
    data: staffResponse = { data: [], totalCount: 0 }, 
    isLoading: isLoadingStaff 
  } = useQuery({
    queryKey: ["/api/staff", { limit: productsPerPage, offset, q: search, includeDeleted: showDeleted }],
    queryFn: () => fetchStaffMembers({ limit: productsPerPage, offset, q: search, includeDeleted: showDeleted }),
    staleTime: 5 * 60 * 1000 // Consider data fresh for 5 minutes
  });

  const staff = staffResponse.data;
  const totalStaffCount = staffResponse.totalCount;

  // Sort staff members
  const sortedStaff = [...staff].sort((a, b) => {
    const aValue = (a[sortColumn as keyof Staff] || "").toString().toLowerCase();
    const bValue = (b[sortColumn as keyof Staff] || "").toString().toLowerCase();
    if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
    if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  // Handle search input with debounce
  const debouncedSearch = useRef<NodeJS.Timeout>();
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    
    // Reset to first page when searching
    if (currentPage !== 1) {
      setCurrentPage(1);
    }

    // Clear previous timeout
    if (debouncedSearch.current) {
      clearTimeout(debouncedSearch.current);
    }

    // Set new timeout
    debouncedSearch.current = setTimeout(() => {
      // The query will automatically refetch due to the queryKey change
    }, 300);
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

  // Cleanup debounce timeout
  useEffect(() => {
    return () => {
      if (debouncedSearch.current) {
        clearTimeout(debouncedSearch.current);
      }
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('staffSummaryCollapsed', JSON.stringify(summaryCollapsed));
  }, [summaryCollapsed]);

  useScrollToBottom(
    [staffResponse, lastPageChange],
    staffResponse && staffResponse.data.length > 0 && shouldScroll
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
        <h1 className="text-4xl font-bold mb-2">Staff Management</h1>
        <p className="text-muted-foreground mb-8">Manage staff members and their assigned assets</p>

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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            <Card className="bg-gradient-to-br from-blue-500/10 to-blue-500/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Total Staff
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-bold text-blue-500">{totalStaffCount}</p>
                <p className="text-sm text-muted-foreground mt-1">Active staff members</p>
              </CardContent>
            </Card>
          </div>
        )}

        <DataTable
          isLoading={isLoadingStaff}
          searchComponent={
            <div className="flex gap-4 w-full md:w-auto">
              <Input
                placeholder="Search staff..."
                value={search}
                onChange={handleSearchChange}
                className="max-w-sm"
              />
              <Button
                variant={showDeleted ? "destructive" : "outline"}
                onClick={() => setShowDeleted((prev) => !prev)}
                className="flex items-center gap-2"
              >
                {showDeleted ? "Hide Deleted" : "Show Deleted"}
              </Button>
            </div>
          }
          actionComponent={
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsExportOpen(true)} className="flex items-center gap-2">
                <FileDown className="h-4 w-4" />
                Export
              </Button>
              <Button 
                className="bg-primary hover:bg-primary/90"
                onClick={() => setIsAddFormOpen(true)}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Staff
              </Button>
            </div>
          }
        >
          <Table>
            <DataTableHeader>
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "netid") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("netid");
                }}
                sortDirection={sortColumn === "netid" ? sortDirection : null}
              >
                Net ID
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
                  if (sortColumn === "number") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("number");
                }}
                sortDirection={sortColumn === "number" ? sortDirection : null}
              >
                Number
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
                  if (sortColumn === "officeNumber") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("officeNumber");
                }}
                sortDirection={sortColumn === "officeNumber" ? sortDirection : null}
              >
                Office Number
              </DataTableHead>
              <DataTableHead
                onClick={() => {
                  if (sortColumn === "dateOfJoining") setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                  setSortColumn("dateOfJoining");
                }}
                sortDirection={sortColumn === "dateOfJoining" ? sortDirection : null}
              >
                Join Date
              </DataTableHead>
              <DataTableHead>Actions</DataTableHead>
            </DataTableHeader>
            <DataTableBody>
              {sortedStaff.map((member: Staff) => (
                <DataTableRow key={member.id}>
                  <DataTableCell>{member.netid}</DataTableCell>
                  <DataTableCell className="font-medium">{member.name}</DataTableCell>
                  <DataTableCell>{member.number}</DataTableCell>
                  <DataTableCell>{formatLocation(member.location)}</DataTableCell>
                  <DataTableCell>{member.officeNumber}</DataTableCell>
                  <DataTableCell className="text-muted-foreground">
                    {formatDate(member.dateOfJoining)}
                  </DataTableCell>
                  <DataTableCell>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="hover:bg-primary/10"
                        onClick={() => setEditingStaff(member)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>

                      <Sheet>
                        <SheetTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="icon" 
                            className="hover:bg-primary/10"
                            aria-label="View assigned assets"
                          >
                            <Laptop className="h-4 w-4" />
                          </Button>
                        </SheetTrigger>
                        <SheetContent 
                          side="right"
                          className="w-[400px] sm:w-[540px]"
                          aria-describedby="staff-assets-description"
                        >
                          <div id="staff-assets-description" className="sr-only">
                            View and manage assets assigned to this staff member
                          </div>
                          <StaffAssets staffId={member.id} />
                        </SheetContent>
                      </Sheet>

                      {member.isDeleted ? (
                        <Button
                          variant="outline"
                          size="icon"
                          className="hover:bg-green-100"
                          aria-label="Restore staff"
                          disabled={restoringStaffId === member.id}
                          onClick={async () => {
                            setRestoringStaffId(member.id);
                            try {
                              await restoreStaffById(member.id);
                              toast({ title: `Staff restored` });
                            } catch (error) {
                              toast({ title: "Failed to restore staff", description: error instanceof Error ? error.message : String(error), variant: "destructive" });
                            } finally {
                              setRestoringStaffId(null);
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
                          aria-label="Delete staff"
                          onClick={() => {
                            setDeletingStaff(member);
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

          <Pagination
            totalCount={totalStaffCount}
            currentPage={currentPage}
            productsPerPage={productsPerPage}
            onPageChange={handlePageChange}
            onProductsPerPageChange={handleProductsPerPageChange}
            productLabel="staff members"
          />
        </DataTable>
      </div>

      <StaffForm 
        open={isAddFormOpen} 
        onOpenChange={setIsAddFormOpen}
        onSuccess={() => {
          setIsAddFormOpen(false);
        }}
      />

      {editingStaff && (
        <StaffForm 
          staff={editingStaff}
          open={!!editingStaff}
          onOpenChange={(open) => {
            if (!open) setEditingStaff(undefined);
          }}
          onSuccess={() => {
            setEditingStaff(undefined);
          }}
        />
      )}

      <ExportDialog
        open={isExportOpen}
        onOpenChange={setIsExportOpen}
        exportName="staff"
        localObjects={staff}
        fetchAllObjects={fetchAllStaff}
        getExportFields={(staffMember: Staff) => {
          return Object.entries(staffMember).map(([_, value]) => {
            if (value === null || value === undefined) return "";
            return String(value);
          });
        }}
        headers={Object.keys(staff[0] || {})}
      />

      <DeleteConfirm
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          setDeleteDialogOpen(open);
          if (!open) setDeletingStaff(null);
        }}
        name={deletingStaff?.name || ""}
        type="staff member"
        loading={isDeleting}
        onConfirm={async () => {
          if (!deletingStaff) return;
          setIsDeleting(true);
          try {
            await deleteStaffById(deletingStaff.id);
            toast({ title: "Staff deleted" });
            setDeleteDialogOpen(false);
            setDeletingStaff(null);
          } catch (error) {
            toast({
              title: "Failed to delete staff",
              description: error instanceof Error ? error.message : String(error),
              variant: "destructive"
            });
          } finally {
            setIsDeleting(false);
          }
        }}
      />
    </div>
  );
}
function StaffAssets({ staffId }: { staffId: number }) {
  // console.log("staffid in staff assets", staffId)
  const { data: assetsResponse = { data: [], totalCount: 0 }, isLoading } = useQuery<AssetsResponse>({
    queryKey: [`/api/staff/${staffId}/assets`],
    queryFn: () => fetchStaffAssets(staffId)
  });

  console.log("assetsResponse", assetsResponse)

  const assets = assetsResponse.data;

  return (
    <div>
      <SheetHeader>
        <SheetTitle>Assigned Assets ({assetsResponse.totalCount})</SheetTitle>
        <p className="text-sm text-muted-foreground">
          View all assets assigned to this staff member
        </p>
      </SheetHeader>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className="mt-4">
          {assets.length === 0 ? (
            <p className="text-center text-muted-foreground">No assets assigned</p>
          ) : (
            <div className="space-y-4">
              {assets.map((asset) => (
                <div key={asset.id} className="border rounded p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">{asset.identificationNumber}</p>
                      <p className="text-sm text-muted-foreground">ID: {asset.identificationNumber}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      asset.status === 'available' ? 'bg-green-100 text-green-800' :
                        asset.status === 'checkedout' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                    }`}>
                      {asset.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}