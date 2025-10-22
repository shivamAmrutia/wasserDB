import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { fetchAssetHistory, fetchStaffById } from "@/services";
import { formatDateOnly } from "@/lib/date-utils";
import { Staff, AssetHistory } from "@shared/schema";

interface AssetHistoryTableProps {
  assetId: number;
}

export function AssetHistoryTable({ assetId }: AssetHistoryTableProps) {
  const { data: history, isLoading: isLoadingHistory } = useQuery({
    queryKey: [`/api/assets/${assetId}/history`],
    queryFn: () => fetchAssetHistory(assetId)
  });

  // Get unique staff IDs from history
  const staffIds = history ? Array.from(new Set<number>(history.map((entry: AssetHistory) => entry.staffId))) : [];

  // Fetch all staff members in one query
  const { data: staffData, isLoading: isLoadingStaff } = useQuery({
    queryKey: ['staff-members', staffIds],
    queryFn: async () => {
      const staffResults = await Promise.all(staffIds.map(id => fetchStaffById(id)));
      return staffResults.reduce((acc, staff) => {
        if (staff) acc[staff.id] = staff;
        return acc;
      }, {} as Record<number, Staff>);
    },
    enabled: staffIds.length > 0
  });

  if (isLoadingHistory || isLoadingStaff) {
    return (
      <div className="flex justify-center items-center h-32">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!history?.length) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Asset History</h2>
        <div className="text-sm text-gray-500">No history available</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-h-[60vh] overflow-y-auto">
      <h2 className="text-lg font-semibold sticky top-0 bg-background z-10 py-2">Asset History</h2>
      <div className="grid gap-4">
        {history.map((entry: AssetHistory) => {
          const staff = staffData?.[entry.staffId];
          const isReturned = !!entry.returnedAt;
          
          return (
            <div key={entry.id} className="bg-white rounded-lg border p-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isReturned ? 'bg-green-500' : 'bg-blue-500'}`} />
                    <span className="font-medium">
                      {isReturned ? 'Returned' : 'Assigned'}
                    </span>
                  </div>
                  <div className="text-sm text-gray-500">
                    {isReturned ? 'Returned from' : 'Assigned to'} {staff?.name || 'Unknown'} on {formatDateOnly(entry.assignedAt)}
                  </div>
                  {entry.notes && (
                    <div className="text-sm text-gray-600 bg-gray-50 p-2 rounded mt-1">
                      Notes: {entry.notes}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
} 