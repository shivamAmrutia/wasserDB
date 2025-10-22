import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { Sheet, SheetHeader, SheetTitle, SheetContent } from "@/components/ui/sheet";
import { useState } from "react";
import React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { insertProductSchema } from "@shared/schema";
import { fetchAllCategories, createProduct } from "@/services";

type ProductFormData = z.infer<typeof insertProductSchema>;

interface ProductPopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onItemCreated?: (_itemId: number) => void;
}

export function ProductPopup({ open: _open, onOpenChange, onItemCreated }: ProductPopupProps) {
  const { toast } = useToast();

  const [category, setCategory] = useState("");
  const [isCategorySheetOpen, setIsCategorySheetOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [newCategory, setNewCategory] = useState("");

  // Fetch categories from backend
  const { data: categoriesData = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchAllCategories,
  });

  // Deduplicate and always include 'N/A'
  const allCategories = React.useMemo(() => {
    const backendCategories = Array.isArray(categoriesData)
      ? categoriesData.map((c) => c.category)
      : [];
    return Array.from(new Set([...(backendCategories || []), "N/A"]));
  }, [categoriesData]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ProductFormData>({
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

  React.useEffect(() => {
    setValue("category", category);
  }, [category, setValue]);

  const mutation = useMutation({
    mutationFn: async (data: ProductFormData) => {
      return await createProduct(data);
    },
    onSuccess: (data) => {
      toast({ title: "Product created successfully" });
      reset();
      setCategory("");
      onOpenChange(false);
      if (onItemCreated) {
        onItemCreated(data.id);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create product",
        description: error.message,
        variant: "destructive",
      });
    },
  });


  return (
    <Dialog open={_open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Product</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
          <div>
            <Label htmlFor="category">Category</Label>
            <Button type="button" variant="outline" className="w-full" onClick={() => setIsCategorySheetOpen(true)}>
              {category || "Select/Create Category"}
            </Button>
            {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
            <Sheet open={isCategorySheetOpen} onOpenChange={setIsCategorySheetOpen}>
              <SheetContent side="right" className="w-full sm:w-[400px] max-h-[90vh] overflow-y-auto">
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
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Input id="description" {...register("description")} />
            {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
          </div>

          <div>
            <Label htmlFor="brand">Brand</Label>
            <Input id="brand" {...register("brand")} />
            {errors.brand && <p className="text-sm text-destructive">{errors.brand.message}</p>}
          </div>

          <div>
            <Label htmlFor="model">Model</Label>
            <Input id="model" {...register("model")} />
            {errors.model && <p className="text-sm text-destructive">{errors.model.message}</p>}
          </div>

          <div className="pt-4">
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Product
          </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
