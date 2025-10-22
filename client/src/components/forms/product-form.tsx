import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Product, insertProductSchema } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetHeader, SheetTitle, SheetContent } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { CreateButton } from "@/components/ui/create-button";
import { upsertProduct } from "@/services";

import React from "react";

interface ProductFormProps {
  product?: Product;
  categories: string[];
  onSuccess?: () => void;
}

export function ProductForm({ product, categories, onSuccess }: ProductFormProps) {
  const { toast } = useToast();
  const [category, setCategory] = useState(product?.category || "");
  const [isCategorySheetOpen, setIsCategorySheetOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [newCategory, setNewCategory] = useState("");

  // Always include 'N/A' as a category option
  const allCategories = React.useMemo(
    () => Array.from(new Set([...(categories || []), "N/A"])),
    [categories]
  );

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(insertProductSchema),
    defaultValues: product || {
      name: "",
      description: "",
      category: "",
      brand: "",
      model: "",
    },
  });

  // Keep form in sync with category selection
  React.useEffect(() => {
    setValue("category", category);
  }, [category, setValue]);

  const mutation = useMutation({
    mutationFn: (data: any) => upsertProduct(product, data),
    onSuccess: () => {
      toast({ title: `Product ${product ? "updated" : "created"} successfully` });
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast({
        title: `Failed to ${product ? "update" : "create"} product`,
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4 flex-1 overflow-y-auto p-1">
      <SheetHeader>
        <SheetTitle>{product ? "Edit Product" : "Add New Product"}</SheetTitle>
      </SheetHeader>
      
      <div>
        <Label htmlFor="category">Category</Label>
        <div className="flex gap-2">
          <Button type="button" variant="outline" className="w-full" onClick={() => setIsCategorySheetOpen(true)}>
            {category || "Select/Create Category"}
          </Button>
        </div>
        {errors.category && <p className="text-sm text-destructive">{errors.category.message?.toString()}</p>}
        <Sheet open={isCategorySheetOpen} onOpenChange={setIsCategorySheetOpen}>
          <SheetContent side="right" className="w-full sm:w-[400px]">
            <SheetHeader>
              <SheetTitle>Select or Create Category</SheetTitle>
            </SheetHeader>
            <div className="py-4">
              <Input
                placeholder="Search categories..."
                value={categorySearch}
                onChange={e => setCategorySearch(e.target.value)}
                className="mb-4"
              />
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {allCategories.filter(cat => typeof cat === 'string' && cat.toLowerCase().includes(categorySearch.toLowerCase())).map(cat => (
                  <Button
                    key={cat}
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      setCategory(cat);
                      setIsCategorySheetOpen(false);
                    }}
                  >
                    {cat}
                  </Button>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-gray-300">
                <Input
                  placeholder="New category name"
                  value={newCategory}
                  onChange={e => setNewCategory(e.target.value)}
                  className="mb-2 text-black placeholder:text-gray-400"
                />
                <Button
                  variant="outline"
                  className="w-full text-black disabled:text-black disabled:opacity-100"
                  onClick={() => {
                    if (newCategory.trim()) {
                      setCategory(newCategory.trim());
                      setNewCategory("");
                      setIsCategorySheetOpen(false);
                    }
                  }}
                  disabled={!newCategory.trim()}
                >
                  Add "{newCategory || 'New category name'}"
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div>
        <Label htmlFor="name">Name</Label>
        <Input id="name" {...register("name")} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message?.toString()}</p>}
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Input id="description" {...register("description")} />
        {errors.description && <p className="text-sm text-destructive">{errors.description.message?.toString()}</p>}
      </div>

      {/* <div>
        <Label htmlFor="quantity">Quantity</Label>
        <Input type="number" id="quantity" {...register("quantity", { valueAsNumber: true })} />
        {errors.quantity && <p className="text-sm text-destructive">{errors.quantity.message?.toString()}</p>}
      </div> */}

      <div>
        <Label htmlFor="brand">Brand</Label>
        <Input id="brand" {...register("brand")} />
        {errors.brand && <p className="text-sm text-destructive">{errors.brand.message?.toString()}</p>}
      </div>

      <div>
        <Label htmlFor="model">Model</Label>
        <Input id="model" {...register("model")} />
        {errors.model && <p className="text-sm text-destructive">{errors.model.message?.toString()}</p>}
      </div>

      <CreateButton type="submit" disabled={mutation.isPending}>
        {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {product ? "Update" : "Create"} Product
      </CreateButton>
    </form>
  );
} 