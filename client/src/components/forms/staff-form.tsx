import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Staff, insertStaffSchema } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate } from "@/lib/date-utils";
import { DatePickerInput } from "@/components/ui/date-picker-input";
import { upsertStaff } from "@/services";

interface StaffFormProps {
  staff?: Staff;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function StaffForm({ staff, open, onOpenChange, onSuccess }: StaffFormProps) {
  const { toast } = useToast();

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(insertStaffSchema),
    defaultValues: staff ? {
      ...staff,
      dateOfJoining: formatDate(staff.dateOfJoining),
    } : undefined,
  });

  const mutation = useMutation({
    mutationFn: (data: any) => upsertStaff(staff, data),
    onSuccess: () => {
      toast({ title: `Staff ${staff ? "updated" : "created"} successfully` });
      onSuccess?.();
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: `Failed to ${staff ? "update" : "create"} staff`,
        description: error.message,
        variant: "destructive"
      });
    }
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <div className="flex flex-col h-full max-h-screen">
          <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4 flex-1 overflow-y-auto p-1">
          <SheetHeader>
            <SheetTitle>{staff ? "Edit Staff" : "Add New Staff"}</SheetTitle>
          </SheetHeader>

          <div>
            <Label htmlFor="netid">Net ID (Email)</Label>
            <Input id="netid" {...register("netid")} />
            {errors.netid && <p className="text-sm text-destructive">{errors.netid.message?.toString()}</p>}
          </div>

          <div>
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message?.toString()}</p>}
          </div>

          <div>
            <Label htmlFor="number">Number</Label>
            <Input id="number" {...register("number")} />
            {errors.number && <p className="text-sm text-destructive">{errors.number.message?.toString()}</p>}
          </div>

          <div>
            <Label htmlFor="location">Location</Label>
            <Select defaultValue={watch("location")} onValueChange={(value) => setValue("location", value)}>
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
            <Label htmlFor="officeNumber">Office Number</Label>
            <Input id="officeNumber" {...register("officeNumber")} />
            {errors.officeNumber && <p className="text-sm text-destructive">{errors.officeNumber.message?.toString()}</p>}
          </div>

          <div>
            <DatePickerInput
              label="Date of Joining"
              value={watch("dateOfJoining")}
              onChange={(date) => setValue("dateOfJoining", date, { shouldValidate: true })}
              error={errors.dateOfJoining?.message?.toString()}
            />
          </div>
          </form>

          <div className="mt-6 pt-4 border-t">
            <Button type="submit" className="w-full" disabled={mutation.isPending} onClick={handleSubmit((data) => mutation.mutate(data))}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {staff ? "Update" : "Create"} Staff
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
