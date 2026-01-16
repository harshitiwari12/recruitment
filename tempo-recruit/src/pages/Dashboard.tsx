import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, FileText, Clock, CheckCircle2, XCircle, Upload, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { fetchCandidates, type Candidate } from "@/services/candidateService";
import { fetchWorkflows, type WorkflowCandidate } from "@/services/workflowService";

export default function Dashboard() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [workflows, setWorkflows] = useState<WorkflowCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [candidatesData, workflowsData] = await Promise.all([
          fetchCandidates(),
          fetchWorkflows(),
        ]);
        setCandidates(candidatesData);
        setWorkflows(workflowsData);
      } catch (err) {
        setError("Failed to load dashboard data");
        console.error("Dashboard error:", err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Calculate stats from real data
  const totalCandidates = candidates.length;
  const activeWorkflows = workflows.filter(w => w.status === "pending" || w.status === "in-progress").length;
  const pendingReview = candidates.filter(c => 
    c.status === "pending" && 
    (c.current_stage === "HR_ROUND" || c.current_stage === "TEST_STAGE")
  ).length;
  const accepted = candidates.filter(c => c.status === "accepted" || c.status === "hired").length;

  // Get recent candidates (last 3)
  const recentCandidates = candidates
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 3)
    .map(c => ({
      id: c.candidate_id,
      name: c.name,
      email: c.email,
      stage: formatStage(c.current_stage),
      status: c.status,
      appliedDate: new Date(c.created_at).toISOString().split('T')[0],
    }));

  const stats = [
    {
      title: "Total Candidates",
      value: totalCandidates.toString(),
      icon: Users,
      description: "Active in pipeline",
      trend: "",
    },
    {
      title: "Active Workflows",
      value: activeWorkflows.toString(),
      icon: FileText,
      description: "Currently processing",
      trend: `${pendingReview} pending action`,
    },
    {
      title: "Pending Review",
      value: pendingReview.toString(),
      icon: Clock,
      description: "Awaiting HR decision",
      trend: "",
    },
    {
      title: "Accepted",
      value: accepted.toString(),
      icon: CheckCircle2,
      description: "Successfully hired",
      trend: "",
    },
  ];

  function formatStage(stage: string): string {
    return stage
      .split('_')
      .map(word => word.charAt(0) + word.slice(1).toLowerCase())
      .join(' ');
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { className: string; label: string }> = {
      "in-progress": { className: "bg-status-in-progress text-white", label: "In Progress" },
      pending: { className: "bg-status-pending text-white", label: "Pending" },
      passed: { className: "bg-status-passed text-white", label: "Passed" },
      accepted: { className: "bg-green-600 text-white", label: "Accepted" },
      rejected: { className: "bg-red-600 text-white", label: "Rejected" },
      hired: { className: "bg-green-700 text-white", label: "Hired" },
    };
    const variant = variants[status] || variants.pending;
    return <Badge className={variant.className}>{variant.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="text-center">
          <XCircle className="mx-auto h-12 w-12 text-destructive" />
          <h2 className="mt-4 text-xl font-semibold">Error Loading Dashboard</h2>
          <p className="mt-2 text-muted-foreground">{error}</p>
          <Button className="mt-4" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">HR Dashboard</h1>
          <p className="text-muted-foreground">
            Manage recruitment workflow
          </p>
        </div>
        <Link to="/upload">
          <Button size="lg" className="gap-2">
            <Upload className="h-4 w-4" />
            Upload Resume
          </Button>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
              {stat.trend && <p className="mt-1 text-xs font-medium text-primary">{stat.trend}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Candidates */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Candidates</CardTitle>
          <CardDescription>
            Latest candidates in the recruitment pipeline
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentCandidates.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No candidates yet</p>
          ) : (
            <div className="space-y-4">
              {recentCandidates.map((candidate) => (
              <div
                key={candidate.id}
                className="flex items-center justify-between rounded-lg border p-4 transition-colors hover:bg-muted/50"
              >
                <div className="space-y-1">
                  <p className="font-medium">{candidate.name}</p>
                  <p className="text-sm text-muted-foreground">{candidate.email}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-medium">{candidate.stage}</p>
                    <p className="text-xs text-muted-foreground">
                      Applied: {candidate.appliedDate}
                    </p>
                  </div>
                  {getStatusBadge(candidate.status)}
                </div>
              </div>
            ))}
          </div>
          )}
          {recentCandidates.length > 0 && (
            <div className="mt-4 flex justify-center">
              <Link to="/candidates">
                <Button variant="outline">View All Candidates</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-1">
        <Card className="transition-shadow hover:shadow-md">
          <CardHeader>
            <CardTitle className="text-base">Workflow Management</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              View and manage active Temporal workflows
            </p>
            <Link to="/workflows">
              <Button variant="secondary" className="w-full">
                View Workflows
              </Button>
            </Link>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
