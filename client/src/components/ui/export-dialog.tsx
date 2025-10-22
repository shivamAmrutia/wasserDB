import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileDown } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useState } from "react";

interface ExportDialogProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exportName: string;  // e.g. 'products', 'staff'
  localObjects: T[];   // The current page objects to export
  fetchAllObjects: (includeDeleted: boolean) => Promise<{ data: T[] }>;  // Function to fetch all objects
  getExportFields: (object: T) => string[];  // Function to get fields for CSV
  headers: string[];   // CSV headers
}

export function ExportDialog<T>({ 
  open, 
  onOpenChange, 
  exportName,
  localObjects,
  fetchAllObjects,
  getExportFields,
  headers
}: ExportDialogProps<T>) {
  const [exportAll, setExportAll] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [includeDeleted, setIncludeDeleted] = useState(false);

  const handleExport = async () => {
    setIsLoading(true);
    try {
      // Get objects based on switch selection
      const objectsToExport = exportAll 
        ? (await fetchAllObjects(includeDeleted)).data 
        : includeDeleted 
          ? localObjects 
          : localObjects.filter((obj: any) => !obj.isDeleted);

      // Convert objects to CSV format
      const csvContent = [
        headers.join(","),
        ...objectsToExport.map((obj: T) => 
          getExportFields(obj)
            .map(field => `"${field}"`)
            .join(",")
        )
      ].join("\n");

      // Create and download the file
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download", 
        `${exportName}-export-${exportAll ? 'all' : 'filtered'}-${new Date().toISOString().split("T")[0]}.csv`
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error(`Failed to export ${exportName}:`, error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export {exportName.charAt(0).toUpperCase() + exportName.slice(1)}</DialogTitle>
        </DialogHeader>
        <div className="py-4">
          <div className="flex items-center space-x-2 mb-6">
            <Switch
              id="export-mode"
              checked={exportAll}
              onCheckedChange={setExportAll}
            />
            <Label htmlFor="export-mode">
              {exportAll ? `Export all ${exportName}` : `Export current page ${exportName}`}
            </Label>
          </div>
          <div className="flex items-center space-x-2 mb-6">
            <Switch
              id="include-deleted"
              checked={includeDeleted}
              onCheckedChange={setIncludeDeleted}
            />
            <Label htmlFor="include-deleted">
              Include Deleted Products
            </Label>
          </div>
          
          <p className="text-sm text-muted-foreground mb-4">
            Export {exportAll ? 'all' : localObjects.length} {exportName} to CSV format. The file will include all {exportName} details.
          </p>
          
          <Button onClick={handleExport} className="w-full" disabled={isLoading}>
            <FileDown className="mr-2 h-4 w-4" />
            {isLoading ? 'Preparing Download...' : 'Download CSV'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
} 