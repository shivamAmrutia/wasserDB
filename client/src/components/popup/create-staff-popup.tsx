import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { insertStaffSchema } from "@shared/schema";
import { DatePickerInput } from "@/components/ui/date-picker-input";
import { formatDate } from "@/lib/date-utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useState } from "react";
import React from "react";
import { fetchStaffMembers } from "@/services";

type StaffFormData = z.infer<typeof insertStaffSchema>;

interface StaffPopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onItemCreated?: (_staffId: number) => void;
}

export function StaffPopup({ open, onOpenChange, onItemCreated }: StaffPopupProps) {
  const { toast } = useToast();

  const [isStaffSheetOpen, setIsStaffSheetOpen] = useState(false);
  const [staffSearch, setStaffSearch] = useState("");

  const { data: staffData = { data: [], totalCount: 0 } } = useQuery({
    queryKey: ["staff", staffSearch],
    queryFn: () => fetchStaffMembers({ limit: 100, offset: 0, q: staffSearch }),
  });

  const allStaff = React.useMemo(() => {
    const seen = new Set();
    return staffData.data.filter((s) => {
      if (seen.has(s.netid)) return false;
      seen.add(s.netid);
      return true;
    });
  }, [staffData]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<StaffFormData>({
    resolver: zodResolver(insertStaffSchema),
    defaultValues: {
      netid: "",
      name: "",
      number: "",
      dateOfJoining: formatDate(new Date()),
      location: "MANHATTAN",
      officeNumber: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: StaffFormData) => {
      const response = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Failed to create staff member");
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast({ title: "Staff member created successfully" });
      reset();
      onOpenChange(false);
      if (onItemCreated) {
        onItemCreated(data.id);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create staff member",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Staff Member</DialogTitle>
        </DialogHeader>

        <Button type="button" variant="outline" className="w-full mb-2" onClick={() => setIsStaffSheetOpen(true)}>
          {"Select/Create Staff Member"}
        </Button>
        <Sheet open={isStaffSheetOpen} onOpenChange={setIsStaffSheetOpen}>
          <SheetContent side="right" className="w-full sm:w-[400px] max-h-[90vh] overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Select Staff Member</SheetTitle>
            </SheetHeader>
            <div className="py-4">
              <Input
                placeholder="Search staff..."
                value={staffSearch}
                onChange={e => setStaffSearch(e.target.value)}
                className="mb-4"
              />
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {allStaff.length === 0 ? (
                  <div className="text-center text-sm text-muted-foreground">
                    No staff found
                  </div>
                ) : (
                  allStaff.map((staff) => (
                    <Button
                      key={staff.id}
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => {
                        if (onItemCreated) onItemCreated(staff.id);
                        setIsStaffSheetOpen(false);
                        onOpenChange(false);
                      }}
                    >
                      <div className="text-left">
                        <p className="font-medium">{staff.name}</p>
                        <p className="text-sm text-muted-foreground">{staff.netid}</p>
                      </div>
                    </Button>
                  ))
                )}
              </div>
            </div>
          </SheetContent>
        </Sheet>

        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
          <div>
            <Label htmlFor="netid">NetID *</Label>
            <Input id="netid" {...register("netid")} />
            {errors.netid && <p className="text-sm text-destructive">{errors.netid.message}</p>}
          </div>

          <div>
            <Label htmlFor="name">Name *</Label>
            <Input id="name" {...register("name")} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div>
            <Label htmlFor="number">Phone Number *</Label>
            <Input id="number" {...register("number")} />
            {errors.number && <p className="text-sm text-destructive">{errors.number.message}</p>}
          </div>

          <div>
            <DatePickerInput
              label="Date of Joining *"
              value={watch("dateOfJoining")}
              onChange={(date) => setValue("dateOfJoining", date, { shouldValidate: true })}
              error={errors.dateOfJoining?.message?.toString()}
            />
          </div>

          <div>
            <Label htmlFor="location">Location *</Label>
            <select id="location" {...register("location")}
              className="w-full border rounded px-2 py-1">
              <option value="MANHATTAN">Manhattan</option>
              <option value="BROOKLYN">Brooklyn</option>
            </select>
            {errors.location && <p className="text-sm text-destructive">{errors.location.message}</p>}
          </div>

          <div>
            <Label htmlFor="officeNumber">Office Number *</Label>
            <Input id="officeNumber" {...register("officeNumber")} />
            {errors.officeNumber && <p className="text-sm text-destructive">{errors.officeNumber.message}</p>}
          </div>

          <div className="pt-4">
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Staff Member
          </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
} 