import { useQuery } from "@tanstack/react-query";
import { Asset, ActivityLog, AssetsResponse, StaffResponse } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NavBar } from "@/components/ui/navbar";
import { Loader2, Laptop, Users } from "lucide-react";
import { formatDateSlash } from "@/lib/date-utils";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";

// function formatTimestamp(timestamp: string) {
//   return formatDateTime(timestamp);
// }

export default function DashboardPage() {
  const [search, setSearch] = useState("");
  const [selectedEntityType, setSelectedEntityType] = useState<string>("all");
  const [selectedAction, setSelectedAction] = useState<string>("all");

  // Fetch all necessary data
  const { data: assetsResponse } = useQuery<AssetsResponse>({
    queryKey: ["/api/assets"],
    initialData: { data: [], totalCount: 0 }
  });

  const assetsList = assetsResponse.data;
  
  const { data: staffResponse = { data: [], totalCount: 0 } } = useQuery<StaffResponse>({
    queryKey: ["/api/staff"]
  });

  const staff = staffResponse.data;

  const { data: logs = [], isLoading: isLoadingLogs } = useQuery<ActivityLog[]>({
    queryKey: ["/api/activity-logs"]
  });

  // Calculate statistics
  console.log("assets in dashboard page");
  console.log(assetsList);
  const availableAssets = assetsList.filter((asset: Asset) => asset.status === 'available');
  const checkedOutAssets = assetsList.filter((asset: Asset) => asset.status === 'checkedout');

  // Get description for log entry
  const getLogDescription = (log: ActivityLog) => {
    if (log.entityType === 'staff') {
      const staffMember = staff?.find?.(s => s.id === log.entityId);
      return `${log.action} staff member ${staffMember?.name || 'Unknown'}`;
    } else {
      const asset = assetsList.find((a: Asset) => a.id === log.entityId);
      return `${log.action} asset ${asset?.identificationNumber || 'Unknown'}`;
    }
  };

  // Filter logs based on search and filters
  const filteredLogs = logs.filter((log) => {
    const description = getLogDescription(log).toLowerCase();
    const matchesSearch = description.includes(search.toLowerCase()) ||
                         log.description?.toLowerCase().includes(search.toLowerCase());

    const matchesEntityType = selectedEntityType === "all" || log.entityType === selectedEntityType;
    const matchesAction = selectedAction === "all" || log.action === selectedAction;

    return matchesSearch && matchesEntityType && matchesAction;
  });

  // Get unique entity types and actions for filters
  const entityTypes = ["all", ...Array.from(new Set(logs.map(log => log.entityType)))];
  const actions = ["all", ...Array.from(new Set(logs.map(log => log.action)))];

  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold mb-2">Dashboard</h1>
        <p className="text-muted-foreground mb-8">Overview of your inventory system</p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Laptop className="h-5 w-5" />
                Available Assets
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-primary">{availableAssets.length}</p>
              <p className="text-sm text-muted-foreground mt-1">Assets ready for assignment</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-500/10 to-blue-500/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Laptop className="h-5 w-5" />
                Checked Out Assets
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-blue-500">{checkedOutAssets.length}</p>
              <p className="text-sm text-muted-foreground mt-1">Assets currently assigned</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500/10 to-green-500/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Total Staff
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-green-500">{staffResponse.totalCount}</p>
              <p className="text-sm text-muted-foreground mt-1">Active staff members</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-6">
              <div className="flex gap-4 w-full md:w-auto">
                <Input
                  placeholder="Search activities..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="max-w-sm"
                />
                <Select value={selectedEntityType} onValueChange={setSelectedEntityType}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {entityTypes.map(type => (
                      <SelectItem key={type} value={type}>
                        {type === "all" ? "All Types" : type.charAt(0).toUpperCase() + type.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={selectedAction} onValueChange={setSelectedAction}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by Action" />
                  </SelectTrigger>
                  <SelectContent>
                    {actions.map(action => (
                      <SelectItem key={action} value={action}>
                        {action === "all" ? "All Actions" : action.charAt(0).toUpperCase() + action.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {isLoadingLogs ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : (
              <div className="space-y-4">
                {filteredLogs.slice(0, 10).map((log) => (
                  <div key={log.id} className="flex items-center justify-between p-4 border rounded-lg bg-gradient-to-r from-background to-muted/30 hover:from-muted/20 transition-colors">
                    <div>
                      <p className="font-medium">
                        {getLogDescription(log)}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {log.description}
                      </p>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {formatDateSlash(log.timestamp)}
                    </p>
                  </div>
                ))}
                {filteredLogs.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No matching activities found</p>
                    <p className="text-sm">Try adjusting your filters</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}