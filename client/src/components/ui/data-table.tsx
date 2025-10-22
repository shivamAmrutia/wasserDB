import { ReactNode } from "react";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";

interface DataTableProps {
  children: ReactNode;
  isLoading?: boolean;
  searchComponent?: ReactNode;
  actionComponent?: ReactNode;
}

export function DataTable({
  children,
  isLoading,
  searchComponent,
  actionComponent,
}: DataTableProps) {
  return (
    <div className="rounded-lg border bg-card mb-6">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between p-4">
        {searchComponent}
        {actionComponent}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          {children}
        </div>
      )}
    </div>
  );
}

interface DataTableHeaderProps {
  children: ReactNode;
}

export function DataTableHeader({ children }: DataTableHeaderProps) {
  return (
    <TableHeader>
      <TableRow>
        {children}
      </TableRow>
    </TableHeader>
  );
}

interface DataTableBodyProps {
  children: ReactNode;
}

export function DataTableBody({ children }: DataTableBodyProps) {
  return (
    <TableBody>
      {children}
    </TableBody>
  );
}

interface DataTableRowProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function DataTableRow({ children, className, onClick }: DataTableRowProps) {
  return (
    <TableRow 
      className={`hover:bg-muted/50 transition-colors ${className || ''}`}
      onClick={onClick}
    >
      {children}
    </TableRow>
  );
}

interface DataTableCellProps {
  children: ReactNode;
  className?: string;
}

export function DataTableCell({ children, className }: DataTableCellProps) {
  return (
    <TableCell className={className}>
      {children}
    </TableCell>
  );
}

interface DataTableHeadProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  sortDirection?: "asc" | "desc" | null;
}

export function DataTableHead({ children, className, onClick, sortDirection }: DataTableHeadProps) {
  return (
    <TableHead className={className}>
      <button 
        type="button" 
        className="flex items-center gap-1"
        onClick={onClick}
      >
        {children}
        {sortDirection && (sortDirection === "asc" ? "▲" : "▼")}
      </button>
    </TableHead>
  );
} 