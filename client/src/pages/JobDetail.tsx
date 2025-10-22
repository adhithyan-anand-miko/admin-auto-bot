// Job detail page - Timeline view with logs and admin actions
import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Link, useParams } from "wouter";
import { 
  ArrowLeft, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Loader2,
  RotateCw,
  UserX,
  Mail,
  User,
  Briefcase,
  ChevronDown,
  ChevronRight
} from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Candidate, Job, Log } from "@shared/schema";

type JobWithDetails = Job & {
  candidate: Candidate;
  logs: Log[];
};

export default function JobDetail() {
  const { toast } = useToast();
  const { id } = useParams();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [expandedLogs, setExpandedLogs] = useState<number[]>([]);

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

  // Fetch job details with real-time updates
  const { data: job, isLoading: jobLoading } = useQuery<JobWithDetails>({
    queryKey: ["/api/jobs", id],
    enabled: isAuthenticated && !!id,
    refetchInterval: 5000, // Refetch every 5 seconds for real-time job updates
  });

  // Retry job mutation
  const retryMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/jobs/${id}/retry`);
    },
    onSuccess: () => {
      toast({
        title: "Job Retried",
        description: "The job has been queued for retry.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to retry job",
        variant: "destructive",
      });
    },
  });

  // Suspend user mutation
  const suspendMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/admin/suspend-user", { email: job?.candidate.email });
    },
    onSuccess: () => {
      toast({
        title: "User Suspended",
        description: "The Google Workspace user has been suspended.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", id] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to suspend user",
        variant: "destructive",
      });
    },
  });

  if (authLoading || !isAuthenticated) {
    return null;
  }

  const toggleLogExpansion = (logId: number) => {
    setExpandedLogs(prev => 
      prev.includes(logId) 
        ? prev.filter(id => id !== logId)
        : [...prev, logId]
    );
  };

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

  const getLogLevelColor = (level: string) => {
    switch (level.toLowerCase()) {
      case "error":
        return "text-destructive";
      case "warn":
        return "text-chart-4";
      case "success":
        return "text-chart-2";
      case "info":
      default:
        return "text-primary";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-5 h-5 text-chart-2" />;
      case "failed":
        return <XCircle className="w-5 h-5 text-destructive" />;
      case "in_progress":
        return <Loader2 className="w-5 h-5 text-primary animate-spin" />;
      case "pending":
      default:
        return <Clock className="w-5 h-5 text-chart-3" />;
    }
  };

  return (
    <div className="space-y-8">
      {/* Back Button */}
      <Link href="/jobs">
        <Button variant="ghost" size="sm" data-testid="button-back-to-jobs">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Jobs
        </Button>
      </Link>

      {jobLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-12 w-64" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-96" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-48" />
              <Skeleton className="h-48" />
            </div>
          </div>
        </div>
      ) : !job ? (
        <div className="text-center py-12" data-testid="job-not-found">
          <XCircle className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-sm font-medium text-muted-foreground mb-2">Job not found</h3>
          <p className="text-xs text-muted-foreground">
            The requested job could not be found
          </p>
        </div>
      ) : (
        <>
          {/* Page Header */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-semibold tracking-tight">
                  Job #{job.id}
                </h1>
                <Badge 
                  variant="outline" 
                  className={`${getStatusColor(job.status)} font-medium`}
                  data-testid="job-status-badge"
                >
                  {getStatusLabel(job.status)}
                </Badge>
              </div>
              <p className="text-muted-foreground mt-2">
                {job.candidate.firstName} {job.candidate.lastName} • {getStatusLabel(job.type)}
              </p>
            </div>
          </div>

          {/* Two Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Column - Timeline */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl font-semibold">Job Timeline</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Job Status */}
                  <div className="flex items-start gap-4">
                    <div className="mt-1">
                      {getStatusIcon(job.status)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium">{getStatusLabel(job.type)}</h3>
                        <span className="text-xs text-muted-foreground">
                          {new Date(job.createdAt!).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">
                        Attempts: {job.attempts}
                      </p>
                      {job.lastError && (
                        <div className="bg-destructive/10 border border-destructive/30 rounded-md p-3">
                          <p className="text-xs font-mono text-destructive">{job.lastError}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {/* Logs */}
                  <div className="space-y-4">
                    <h3 className="font-medium text-sm">Activity Log</h3>
                    {job.logs && job.logs.length > 0 ? (
                      <div className="space-y-3">
                        {job.logs.map((log) => (
                          <div 
                            key={log.id} 
                            className="border border-border rounded-md overflow-hidden"
                          >
                            <div
                              className="flex items-start gap-3 p-4 hover-elevate active-elevate-2 cursor-pointer"
                              onClick={() => toggleLogExpansion(log.id)}
                              data-testid={`log-entry-${log.id}`}
                            >
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <Badge 
                                    variant="outline" 
                                    className={`text-xs ${getLogLevelColor(log.level)}`}
                                  >
                                    {log.level.toUpperCase()}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {new Date(log.createdAt!).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-sm">{log.message}</p>
                              </div>
                              {log.data && (
                                <div>
                                  {expandedLogs.includes(log.id) ? (
                                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                                  )}
                                </div>
                              )}
                            </div>
                            {log.data && expandedLogs.includes(log.id) && (
                              <div className="bg-black/40 p-4 border-t border-border">
                                <pre className="font-mono text-xs text-chart-2 overflow-x-auto">
                                  {JSON.stringify(log.data, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground italic" data-testid="no-logs">
                        No activity logs yet
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar - Candidate Info & Actions */}
            <div className="space-y-6">
              {/* Candidate Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg font-semibold">Candidate Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <User className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground mb-1">Name</p>
                        <p className="text-sm font-medium">
                          {job.candidate.firstName} {job.candidate.lastName}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Briefcase className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground mb-1">Role</p>
                        <p className="text-sm font-medium">{job.candidate.role}</p>
                      </div>
                    </div>
                    {job.candidate.email && (
                      <div className="flex items-start gap-3">
                        <Mail className="w-4 h-4 text-muted-foreground mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-muted-foreground mb-1">Email</p>
                          <p className="text-sm font-mono break-all">{job.candidate.email}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg font-semibold">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => retryMutation.mutate()}
                    disabled={retryMutation.isPending || job.status === "in_progress"}
                    data-testid="button-retry-job"
                  >
                    {retryMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <RotateCw className="w-4 h-4 mr-2" />
                    )}
                    Retry Job
                  </Button>

                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      if (confirm(`Are you sure you want to suspend ${job.candidate.email}?`)) {
                        suspendMutation.mutate();
                      }
                    }}
                    disabled={suspendMutation.isPending || !job.candidate.email || job.candidate.status === "suspended"}
                    data-testid="button-suspend-user"
                  >
                    {suspendMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <UserX className="w-4 h-4 mr-2" />
                    )}
                    Suspend User
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
