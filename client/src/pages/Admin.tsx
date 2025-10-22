// Admin actions page - Manual controls for suspend, deactivate, override
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Loader2, UserX, UserCheck, Mail } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Admin() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const [suspendEmail, setSuspendEmail] = useState("");
  const [reactivateEmail, setReactivateEmail] = useState("");
  const [overrideData, setOverrideData] = useState({ candidateId: "", newEmail: "" });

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

  // Suspend user mutation
  const suspendMutation = useMutation({
    mutationFn: async (email: string) => {
      await apiRequest("POST", "/api/admin/suspend-user", { email });
    },
    onSuccess: () => {
      toast({
        title: "User Suspended",
        description: "The Google Workspace user has been suspended successfully.",
      });
      setSuspendEmail("");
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
        description: error.message || "Failed to suspend user",
        variant: "destructive",
      });
    },
  });

  // Reactivate user mutation
  const reactivateMutation = useMutation({
    mutationFn: async (email: string) => {
      await apiRequest("POST", "/api/admin/reactivate-user", { email });
    },
    onSuccess: () => {
      toast({
        title: "User Reactivated",
        description: "The Google Workspace user has been reactivated successfully.",
      });
      setReactivateEmail("");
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
        description: error.message || "Failed to reactivate user",
        variant: "destructive",
      });
    },
  });

  // Override email mutation
  const overrideMutation = useMutation({
    mutationFn: async (data: { candidateId: string; newEmail: string }) => {
      await apiRequest("POST", "/api/admin/override-email", data);
    },
    onSuccess: () => {
      toast({
        title: "Email Overridden",
        description: "The candidate email has been updated successfully.",
      });
      setOverrideData({ candidateId: "", newEmail: "" });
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
        description: error.message || "Failed to override email",
        variant: "destructive",
      });
    },
  });

  if (authLoading || !isAuthenticated) {
    return null;
  }

  const handleSuspend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendEmail.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter an email address",
        variant: "destructive",
      });
      return;
    }
    if (confirm(`Are you sure you want to suspend ${suspendEmail}?`)) {
      suspendMutation.mutate(suspendEmail);
    }
  };

  const handleReactivate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reactivateEmail.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter an email address",
        variant: "destructive",
      });
      return;
    }
    if (confirm(`Are you sure you want to reactivate ${reactivateEmail}?`)) {
      reactivateMutation.mutate(reactivateEmail);
    }
  };

  const handleOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideData.candidateId.trim() || !overrideData.newEmail.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter both candidate ID and new email",
        variant: "destructive",
      });
      return;
    }
    if (confirm(`Are you sure you want to override the email for candidate ${overrideData.candidateId}?`)) {
      overrideMutation.mutate(overrideData);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Admin Actions</h1>
        <p className="text-muted-foreground mt-2">
          Manual controls for Google Workspace and candidate management
        </p>
      </div>

      {/* Admin Actions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Suspend User */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserX className="w-5 h-5 text-destructive" />
              Suspend User
            </CardTitle>
            <CardDescription>
              Suspend a Google Workspace user account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSuspend} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="suspend-email">Email Address</Label>
                <Input
                  id="suspend-email"
                  type="email"
                  placeholder="user@scaler.com"
                  value={suspendEmail}
                  onChange={(e) => setSuspendEmail(e.target.value)}
                  disabled={suspendMutation.isPending}
                  data-testid="input-suspend-email"
                />
              </div>
              <Button
                type="submit"
                variant="destructive"
                className="w-full"
                disabled={suspendMutation.isPending}
                data-testid="button-submit-suspend"
              >
                {suspendMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Suspending...
                  </>
                ) : (
                  <>
                    <UserX className="w-4 h-4 mr-2" />
                    Suspend User
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Reactivate User */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-chart-2" />
              Reactivate User
            </CardTitle>
            <CardDescription>
              Reactivate a suspended Google Workspace user account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleReactivate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reactivate-email">Email Address</Label>
                <Input
                  id="reactivate-email"
                  type="email"
                  placeholder="user@scaler.com"
                  value={reactivateEmail}
                  onChange={(e) => setReactivateEmail(e.target.value)}
                  disabled={reactivateMutation.isPending}
                  data-testid="input-reactivate-email"
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={reactivateMutation.isPending}
                data-testid="button-submit-reactivate"
              >
                {reactivateMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Reactivating...
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4 mr-2" />
                    Reactivate User
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Override Email */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-primary" />
              Override Email
            </CardTitle>
            <CardDescription>
              Manually override the generated email for a candidate
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleOverride} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="candidate-id">Candidate ID</Label>
                  <Input
                    id="candidate-id"
                    placeholder="candidate-123"
                    value={overrideData.candidateId}
                    onChange={(e) => setOverrideData({ ...overrideData, candidateId: e.target.value })}
                    disabled={overrideMutation.isPending}
                    data-testid="input-candidate-id"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-email">New Email</Label>
                  <Input
                    id="new-email"
                    type="email"
                    placeholder="newuser@scaler.com"
                    value={overrideData.newEmail}
                    onChange={(e) => setOverrideData({ ...overrideData, newEmail: e.target.value })}
                    disabled={overrideMutation.isPending}
                    data-testid="input-new-email"
                  />
                </div>
              </div>
              <Button
                type="submit"
                variant="outline"
                className="w-full md:w-auto"
                disabled={overrideMutation.isPending}
                data-testid="button-submit-override"
              >
                {overrideMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Mail className="w-4 h-4 mr-2" />
                    Override Email
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Information Section */}
      <Card className="bg-muted/5">
        <CardContent className="p-6">
          <h3 className="font-medium mb-3 text-sm">Important Notes</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex gap-2">
              <span className="text-muted-foreground">•</span>
              <span>Suspending a user will immediately disable their Google Workspace account</span>
            </li>
            <li className="flex gap-2">
              <span className="text-muted-foreground">•</span>
              <span>Reactivating a user will restore their access to Google Workspace</span>
            </li>
            <li className="flex gap-2">
              <span className="text-muted-foreground">•</span>
              <span>Email overrides should be used carefully to avoid conflicts with existing accounts</span>
            </li>
            <li className="flex gap-2">
              <span className="text-muted-foreground">•</span>
              <span>All actions are logged and can be audited in the job details</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
