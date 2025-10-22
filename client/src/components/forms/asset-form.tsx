import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { AssetWithProductAPI, Staff, Product } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { Loader2, X } from "lucide-react";
import { useState, useEffect } from "react";
import * as z from "zod";
import { formatDate } from "@/lib/date-utils";
import { DatePickerInput } from "@/components/ui/date-picker-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatAssetStatus } from "@/lib/utils";
import { CreateButton } from "@/components/ui/create-button";
import { upsertAsset, fetchProductById, fetchStaffById, fetchProducts, fetchStaffMembers } from "@/services";
import { GetCreateForm } from "@/components/ui/get-create-form";
import { ProductPopup } from "@/components/popup/create-product-popup";
import { StaffPopup } from "@/components/popup/create-staff-popup";
import { insertAssetSchema } from "@shared/schema";

interface AssetFormProps {
  asset?: AssetWithProductAPI;
  onSuccess?: () => void;
}

type FormData = z.infer<typeof insertAssetSchema>;

const formSchema = insertAssetSchema;

export function AssetForm({ asset, onSuccess }: AssetFormProps) {
  const { toast } = useToast();
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [isStaffDialogOpen, setIsStaffDialogOpen] = useState(false);
  const [isRetiring, setIsRetiring] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<Product | null>(null);
  const [currentAssignedStaff, setCurrentAssignedStaff] = useState<Staff | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onSubmit",
    defaultValues: asset
      ? {
          productId: asset.productId,
          status: asset.status as FormData['status'],
          assignedToId: asset.assignedToId,
          location: asset.location as FormData['location'],
          identificationNumber: asset.identificationNumber,
          description: asset.description || "",
          purchaseDate: formatDate(asset.purchaseDate),
          statusChangeDate: formatDate(asset.statusChangeDate),
        }
      : {
          productId: null as number | null,
          status: "available" as const,
          assignedToId: null,
          description: "",
          purchaseDate: formatDate(new Date()),
          statusChangeDate: formatDate(new Date()),
          location: "MANHATTAN" as const,
        },
  });

  // Fetch product data when productId changes
  useEffect(() => {
    const productId = watch("productId");
    if (productId) {
      fetchProductById(productId)
        .then(product => setCurrentProduct(product))
        .catch(error => {
          console.error("Failed to fetch product:", error);
          setCurrentProduct(null);
        });
    } else {
      setCurrentProduct(null);
    }
  }, [watch("productId")]);

  // Fetch staff data when assignedToId changes
  useEffect(() => {
    const staffId = watch("assignedToId");
    if (staffId) {
      fetchStaffById(staffId)
        .then(staff => setCurrentAssignedStaff(staff))
        .catch(error => {
          console.error("Failed to fetch staff:", error);
          setCurrentAssignedStaff(null);
        });
    } else {
      setCurrentAssignedStaff(null);
    }
  }, [watch("assignedToId")]);

  // Update statusChangeDate when status changes
  useEffect(() => {
    const currentStatus = watch("status");
    const previousStatus = asset?.status;
    if (currentStatus !== previousStatus) {
      setValue("statusChangeDate", formatDate(new Date()));
    }
  }, [watch("status"), setValue, asset?.status]);

  const mutation = useMutation({
    mutationFn: (data: FormData) => {
      const payload = {
        ...data,
        assignedToId: data.assignedToId === undefined ? null : data.assignedToId,
      };
      return upsertAsset(asset, payload);
    },
    onSuccess: () => {
      toast({ title: `Asset ${asset ? "updated" : "created"} successfully` });
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast({
        title: `Failed to ${asset ? "update" : "create"} asset`,
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: FormData) => {
    if (asset && data.status === "retired" && asset.status !== "retired") {
      if (!isRetiring) {
        toast({
          title: "Warning: Retiring Asset",
          description: "Once an asset is 'retired', it cannot be edited anymore. Its state is stagnant. Click 'Update Asset' again to confirm.",
          variant: "destructive",
        });
        setIsRetiring(true);
        return;
      }
      setIsRetiring(false);
    }
    mutation.mutate(data);
  };

  const handleStaffSelection = (staffId: number) => {
    setValue("assignedToId", staffId);
    setValue("status", "checkedout" as const);
    setValue("statusChangeDate", formatDate(new Date()));
    setIsStaffDialogOpen(false);
  };

  const handleRemoveStaff = () => {
    setValue("assignedToId", null);
    setValue("status", "available" as const);
    setValue("statusChangeDate", formatDate(new Date()));
  };

  const handleProductSelected = (productId: number | string) => {
    console.group("handleProductSelected");
    console.log("productId", productId);
    console.log("type", typeof productId);
    console.groupEnd();
    setValue("productId", Number(productId), { shouldValidate: false });
    setIsProductDialogOpen(false);
  };

  return (
    <div className="flex flex-col h-full max-h-screen">
      <form onSubmit={handleSubmit((data) => onSubmit(data as unknown as FormData))} className="space-y-4 flex-1 overflow-y-auto p-1">
      <SheetHeader>
        <SheetTitle>{asset ? "Edit Asset" : "Add New Asset"}</SheetTitle>
      </SheetHeader>

      <div>
        <Label>Product</Label>
        <input type="hidden" {...register("productId")} />
          <div className="flex gap-2 items-center">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => setIsProductDialogOpen(true)}
          >
            {currentProduct
              ? `${currentProduct.name} (${currentProduct.brand} ${currentProduct.model})`
              : "Select/Create Product"}
          </Button>
        </div>
        {errors.productId && <p className="text-sm text-destructive">{errors.productId.message?.toString()}</p>}
      </div>

      <div>
        <Label htmlFor="identificationNumber">ID Number</Label>
        <Input id="identificationNumber" {...register("identificationNumber")} />
        {errors.identificationNumber && (
          <p className="text-sm text-destructive">{errors.identificationNumber.message?.toString()}</p>
        )}
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Input id="description" {...register("description")} placeholder="Optional description of the asset" />
        {errors.description && (
          <p className="text-sm text-destructive">{errors.description.message?.toString()}</p>
        )}
      </div>

      <div>
        <DatePickerInput
          label="Purchase Date"
          value={watch("purchaseDate")}
          onChange={(date) => setValue("purchaseDate", date)}
          error={errors.purchaseDate?.message?.toString()}
        />
      </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="status">Status</Label>
          <Select
            value={watch("status")}
            onValueChange={(value: FormData['status']) => setValue("status", value)}
          >
            <SelectTrigger>
              <SelectValue>{formatAssetStatus(watch("status"))}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="checkedout">Checked Out</SelectItem>
              <SelectItem value="retired">Retired</SelectItem>
              <SelectItem value="lost">Lost</SelectItem>
              <SelectItem value="damaged">Damaged</SelectItem>
              <SelectItem value="in_repair">In Repair</SelectItem>
              <SelectItem value="broken">Broken</SelectItem>
            </SelectContent>
          </Select>
          {errors.status && <p className="text-sm text-destructive">{errors.status.message?.toString()}</p>}
        </div>
      </div>

      <div>
        <DatePickerInput
          label="Status Change Date"
          value={watch("statusChangeDate")}
          onChange={(date) => setValue("statusChangeDate", date, { shouldValidate: true })}
          error={errors.statusChangeDate?.message?.toString()}
          required
        />
      </div>

      <div>
        <Label htmlFor="location">Location</Label>
        <Select defaultValue={watch("location")} onValueChange={(value: FormData['location']) => setValue("location", value)}>
          <SelectTrigger>
            <SelectValue placeholder="Select location" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="MANHATTAN">Manhattan</SelectItem>
            <SelectItem value="BROOKLYN">Brooklyn</SelectItem>
          </SelectContent>
        </Select>
        {errors.location && <p className="text-sm text-destructive">{errors.location.message?.toString()}</p>}
      </div>

      <div>
        <Label>Assigned To</Label>
        <input type="hidden" {...register("assignedToId")} />
          <div className="flex gap-2 items-center">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => setIsStaffDialogOpen(true)}
          >
              {currentAssignedStaff ? currentAssignedStaff.name : "Select/Create Staff Member"}
          </Button>
          {currentAssignedStaff && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleRemoveStaff}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        </div>
      </form>

      <div className="mt-6 pt-4 border-t">
        <CreateButton type="submit" disabled={mutation.isPending} onClick={handleSubmit((data) => onSubmit(data as unknown as FormData))}>
          {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {asset ? (isRetiring ? "Confirm Retire" : "Update") : "Create"} Asset
        </CreateButton>
      </div>

      <GetCreateForm
        open={isProductDialogOpen}
        onOpenChange={setIsProductDialogOpen}
        onItemSelected={handleProductSelected}
        apiEndpoint="/api/products"
        queryKey="/api/products"
        fetchFunction={fetchProducts}
        subjectName="Product"
        displayName={(product) => product.name}
        displaySubtitle={(product) => `${product.brand} ${product.model}`}
        CreatePopupComponent={ProductPopup}
        searchFields={["name", "brand", "model"]}
      />

      <GetCreateForm
          open={isStaffDialogOpen}
          onOpenChange={setIsStaffDialogOpen}
          onItemSelected={handleStaffSelection}
          apiEndpoint="/api/staff"
          queryKey="/api/staff"
          fetchFunction={fetchStaffMembers}
          subjectName="Staff"
          displayName={(staff) => staff.name}
          displaySubtitle={(staff) => staff.netid}
          CreatePopupComponent={StaffPopup}
          searchFields={["name", "netid"]}
        />
    </div>
  );
}
