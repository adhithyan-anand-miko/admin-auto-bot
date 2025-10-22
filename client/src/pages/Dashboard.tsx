// Dashboard page - Overview of onboarding stats and recent jobs
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { 
  Users, 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight,
  TrendingUp,
  Calendar
} from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Candidate, Job } from "@shared/schema";

type JobWithCandidate = Job & { candidate: Candidate };

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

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

  // Fetch dashboard stats with real-time updates
  const { data: stats, isLoading: statsLoading } = useQuery<{
    totalCandidates: number;
    pendingJobs: number;
    failedJobs: number;
    completedJobs: number;
  }>({
    queryKey: ["/api/stats"],
    enabled: isAuthenticated,
    refetchInterval: 10000, // Refetch every 10 seconds for real-time updates
  });

  // Fetch recent jobs with real-time updates
  const { data: recentJobs, isLoading: jobsLoading } = useQuery<JobWithCandidate[]>({
    queryKey: ["/api/jobs/recent"],
    enabled: isAuthenticated,
    refetchInterval: 10000, // Refetch every 10 seconds for real-time updates
  });

  const isLoading = authLoading || statsLoading || jobsLoading;

  if (authLoading || !isAuthenticated) {
    return null;
  }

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
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Monitor onboarding progress and job status
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {isLoading ? (
          <>
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardContent className="p-6 space-y-4">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-8 w-16" />
                  <Skeleton className="h-3 w-24" />
                </CardContent>
              </Card>
            ))}
          </>
        ) : (
          <>
            <Card className="hover-elevate transition-all duration-200">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total Candidates</span>
                  <Users className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold" data-testid="stat-total-candidates">
                    {stats?.totalCandidates || 0}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <TrendingUp className="w-3 h-3" />
                  <span>All time</span>
                </div>
              </CardContent>
            </Card>

            <Card className="hover-elevate transition-all duration-200">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Pending Jobs</span>
                  <Clock className="w-4 h-4 text-chart-3" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-chart-3" data-testid="stat-pending-jobs">
                    {stats?.pendingJobs || 0}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="w-3 h-3" />
                  <span>Awaiting processing</span>
                </div>
              </CardContent>
            </Card>

            <Card className="hover-elevate transition-all duration-200">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Failed Jobs</span>
                  <AlertCircle className="w-4 h-4 text-destructive" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span 
                    className="text-3xl font-bold" 
                    data-testid="stat-failed-jobs"
                    style={{ color: (stats?.failedJobs || 0) > 0 ? 'hsl(var(--destructive))' : undefined }}
                  >
                    {stats?.failedJobs || 0}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>Requires attention</span>
                </div>
              </CardContent>
            </Card>

            <Card className="hover-elevate transition-all duration-200">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Completed Jobs</span>
                  <CheckCircle2 className="w-4 h-4 text-chart-2" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-chart-2" data-testid="stat-completed-jobs">
                    {stats?.completedJobs || 0}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>Successfully processed</span>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Recent Jobs */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
          <CardTitle className="text-xl font-semibold">Recent Jobs</CardTitle>
          <Link href="/jobs">
            <Button variant="ghost" size="sm" data-testid="button-view-all-jobs">
              View All
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-4 py-3">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-6 w-20" />
                  <Skeleton className="h-4 flex-1" />
                </div>
              ))}
            </div>
          ) : !recentJobs || recentJobs.length === 0 ? (
            <div className="text-center py-12" data-testid="empty-recent-jobs">
              <Clock className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-sm font-medium text-muted-foreground mb-2">No jobs yet</h3>
              <p className="text-xs text-muted-foreground">
                Jobs will appear here once onboarding candidates are added
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {recentJobs.map((job) => (
                <Link key={job.id} href={`/jobs/${job.id}`}>
                  <div 
                    className="flex items-center gap-4 py-3 px-4 rounded-md hover-elevate active-elevate-2 transition-all cursor-pointer"
                    data-testid={`job-row-${job.id}`}
                  >
                    <span className="font-mono text-xs text-muted-foreground w-16">
                      #{job.id}
                    </span>
                    <span className="text-sm font-medium min-w-[200px]">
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
                    <span className="text-xs text-muted-foreground">
                      {new Date(job.createdAt!).toLocaleDateString()}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
