// Landing page for logged-out users
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Users, Zap, Shield, Database } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">S</span>
            </div>
            <span className="font-semibold text-lg">Scaler Onboarding</span>
          </div>
          <Button
            onClick={() => window.location.href = "/api/auth/google"}
            data-testid="button-login"
            className="font-medium"
          >
            Sign In
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex items-center justify-center px-6 py-24">
        <div className="max-w-5xl mx-auto text-center space-y-12">
          <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">
              Automated Employee Onboarding
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Streamline your onboarding process with automated Google Workspace provisioning,
              Slack invitations, and asset management.
            </p>
          </div>

          <Button
            size="lg"
            onClick={() => window.location.href = "/api/auth/google"}
            data-testid="button-login-hero"
            className="text-base px-8 py-6 h-auto"
          >
            Access Dashboard
          </Button>

          {/* Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-16">
            <Card className="hover-elevate transition-all duration-200">
              <CardContent className="p-6 space-y-3">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-medium">Automated Workflows</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Job queue system automatically processes onboarding steps with retry logic
                </p>
              </CardContent>
            </Card>

            <Card className="hover-elevate transition-all duration-200">
              <CardContent className="p-6 space-y-3">
                <div className="w-12 h-12 rounded-lg bg-chart-2/10 flex items-center justify-center">
                  <Users className="w-6 h-6 text-chart-2" />
                </div>
                <h3 className="font-medium">Google Workspace</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Automatic email generation and account creation with collision detection
                </p>
              </CardContent>
            </Card>

            <Card className="hover-elevate transition-all duration-200">
              <CardContent className="p-6 space-y-3">
                <div className="w-12 h-12 rounded-lg bg-chart-4/10 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-chart-4" />
                </div>
                <h3 className="font-medium">Admin Controls</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Suspend users, retry failed jobs, and override settings with full audit logs
                </p>
              </CardContent>
            </Card>

            <Card className="hover-elevate transition-all duration-200">
              <CardContent className="p-6 space-y-3">
                <div className="w-12 h-12 rounded-lg bg-chart-3/10 flex items-center justify-center">
                  <Database className="w-6 h-6 text-chart-3" />
                </div>
                <h3 className="font-medium">Full Visibility</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Track every step with detailed job timelines and comprehensive logging
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6">
        <div className="max-w-7xl mx-auto px-6 text-center text-sm text-muted-foreground">
          <p>Scaler Onboarding Admin Dashboard</p>
        </div>
      </footer>
    </div>
  );
}
