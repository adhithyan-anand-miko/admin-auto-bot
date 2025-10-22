// Jobs list page - View and filter all onboarding jobs
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "wouter";
import { Search, Filter, Eye } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Candidate, Job } from "@shared/schema";

type JobWithCandidate = Job & { candidate: Candidate };

export default function Jobs() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/auth/google";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  // Fetch all jobs with real-time updates
  const { data: jobs, isLoading: jobsLoading } = useQuery<JobWithCandidate[]>({
    queryKey: ["/api/jobs"],
    enabled: isAuthenticated,
    refetchInterval: 10000, // Refetch every 10 seconds for real-time updates
  });

  if (authLoading || !isAuthenticated) {
    return null;
  }

  // Filter jobs based on search and status
  const filteredJobs = jobs?.filter((job) => {
    const matchesSearch = 
      !searchTerm ||
      job.candidate.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.candidate.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.candidate.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.id.toString().includes(searchTerm);
    
    const matchesStatus = 
      statusFilter === "all" || 
      job.status === statusFilter;

    return matchesSearch && matchesStatus;
  }) || [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-chart-2/20 text-chart-2 border-chart-2/30";
      case "in_progress":
        return "bg-primary/20 text-primary border-primary/30";
      case "failed":
        return "bg-destructive/20 text-destructive border-destructive/30";
      case "pending":
        return "bg-chart-3/20 text-chart-3 border-chart-3/30";
      default:
        return "bg-muted/20 text-muted-foreground border-muted/30";
    }
  };

  const getStatusLabel = (status: string) => {
    return status.split("_").map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(" ");
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">All Jobs</h1>
            <p className="text-muted-foreground mt-2">
              View and manage all onboarding jobs
            </p>
          </div>
          <Button
            variant="outline"
            onClick={async () => {
              toast({ title: "Syncing with Sheets...", description: "This may take a few seconds." });
              try {
                const res = await fetch("/api/sheets/sync", { method: "POST" });
                if (res.ok) {
                  toast({ title: "Sync complete!", description: "Jobs have been updated from Sheets." });
                } else {
                  toast({ title: "Sync failed", description: "Could not sync with Sheets.", variant: "destructive" });
                }
              } catch (err) {
                toast({ title: "Sync failed", description: "Network error.", variant: "destructive" });
              }
            }}
            data-testid="button-sync-sheets"
          >
            Sync with Sheets
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or job ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
                data-testid="input-search-jobs"
              />
            </div>
            <div className="w-full sm:w-48">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger data-testid="select-status-filter">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Jobs Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl font-semibold">
            Jobs ({filteredJobs.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {jobsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="flex items-center gap-4 py-3">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-4 flex-1" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="text-center py-12" data-testid="empty-jobs-list">
              <Filter className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-sm font-medium text-muted-foreground mb-2">
                {searchTerm || statusFilter !== "all" ? "No matching jobs" : "No jobs yet"}
              </h3>
              <p className="text-xs text-muted-foreground">
                {searchTerm || statusFilter !== "all" 
                  ? "Try adjusting your filters" 
                  : "Jobs will appear here once candidates are added"}
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {/* Table Header */}
              <div className="flex items-center gap-4 px-4 py-2 text-xs font-medium text-muted-foreground border-b border-border">
                <span className="w-16">ID</span>
                <span className="min-w-[180px]">Candidate</span>
                <span className="min-w-[100px]">Status</span>
                <span className="flex-1">Type</span>
                <span className="w-32">Email</span>
                <span className="w-24">Created</span>
                <span className="w-20">Action</span>
              </div>

              {/* Table Rows */}
              {filteredJobs.map((job) => (
                <div 
                  key={job.id}
                  className="flex items-center gap-4 px-4 py-3 rounded-md hover-elevate active-elevate-2 transition-all"
                  data-testid={`job-row-${job.id}`}
                >
                  <span className="font-mono text-xs text-muted-foreground w-16">
                    #{job.id}
                  </span>
                  <span className="text-sm font-medium min-w-[180px]">
                    {job.candidate.firstName} {job.candidate.lastName}
                  </span>
                  <Badge 
                    variant="outline" 
                    className={`${getStatusColor(job.status)} font-medium min-w-[100px] justify-center`}
                    data-testid={`job-status-${job.id}`}
                  >
                    {getStatusLabel(job.status)}
                  </Badge>
                  <span className="text-sm text-muted-foreground flex-1 truncate">
                    {getStatusLabel(job.type)}
                  </span>
                  <span className="text-xs font-mono text-muted-foreground w-32 truncate">
                    {job.candidate.email || "—"}
                  </span>
                  <span className="text-xs text-muted-foreground w-24">
                    {new Date(job.createdAt!).toLocaleDateString()}
                  </span>
                  <Link href={`/jobs/${job.id}`}>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="w-20"
                      data-testid={`button-view-job-${job.id}`}
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      View
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
