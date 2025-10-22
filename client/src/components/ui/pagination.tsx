import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect } from "react";

export interface PaginationProps {
  totalCount: number;
  currentPage: number;
  productsPerPage: number;
  onPageChange: (page: number) => void;
  onProductsPerPageChange: (productsPerPage: number) => void;
  productLabel?: string;
}

export function Pagination({
  totalCount,
  currentPage,
  productsPerPage,
  onPageChange,
  onProductsPerPageChange,
  productLabel = "products",
}: PaginationProps) {
  const offset = (currentPage - 1) * productsPerPage;
  const totalPages = Math.ceil(totalCount / productsPerPage);

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
      // Wait a bit for the data to load and DOM to update
      // setTimeout(() => {
      //   window.scrollTo(0, document.documentElement.scrollHeight);
      // }, 100);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
      // Wait a bit for the data to load and DOM to update
      // setTimeout(() => {
      //   window.scrollTo(0, document.documentElement.scrollHeight);
      // }, 100);
    }
  };

  const handleProductsPerPageChange = (value: string) => {
    const newProductsPerPage = Number(value);
    if (!isNaN(newProductsPerPage)) {
      onProductsPerPageChange(newProductsPerPage);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-4 border-t gap-4">
      <div className="flex flex-col sm:flex-row items-center gap-4 text-sm text-muted-foreground">
        <span className="text-center sm:text-left">
          Showing {offset + 1}-{Math.min(offset + productsPerPage, totalCount)} of {totalCount} {productLabel}
        </span>
        <div className="flex items-center gap-2">
          <Label htmlFor="productsPerPage" className="text-sm">Products per page:</Label>
          <Select
            value={productsPerPage.toString()}
            onValueChange={handleProductsPerPageChange}
          >
            <SelectTrigger className="w-[80px]" id="productsPerPage">
              <SelectValue placeholder="10" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={handlePrevPage}
          disabled={currentPage === 1}
          className="cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm text-muted-foreground">
          Page {currentPage} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="icon"
          onClick={handleNextPage}
          disabled={currentPage === totalPages}
          className="cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// Reusable hook to scroll to bottom after data loads
export function useScrollToBottom(deps: any[], condition: boolean = true) {
  useEffect(() => {
    if (condition) {
      window.scrollTo(0, document.documentElement.scrollHeight);
    }
  }, deps);
}
