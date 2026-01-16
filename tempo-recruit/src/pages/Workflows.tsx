import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  PlayCircle, 
  AlertCircle,
  ChevronRight,
  Loader2
} from "lucide-react";
import {
  fetchWorkflows,
  sendHRDecision,
  filterWorkflowsByStatus,
  calculateWorkflowProgress,
  formatStageStatus,
  hrCallConductedByHR,
  candidateInOfficeByHR,
  candidateTestPassedByHR,
  hrRoundConfirmationByHR,
  rejectCandidateByHR,
  type WorkflowCandidate,
} from "@/services/workflowService";

export default function Workflows() {
  const { toast } = useToast();
  const [workflows, setWorkflows] = useState<WorkflowCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProcess, setSelectedProcess] = useState<WorkflowCandidate | null>(null);
  const [isActionDialogOpen, setIsActionDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<"advance" | "reject">("advance");
  const [actionReason, setActionReason] = useState("");
  const [rejectionCategory, setRejectionCategory] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    try {
      setLoading(true);
      const data = await fetchWorkflows();
      setWorkflows(data);
    } catch (error: any) {
      toast({
        title: "Error loading workflows",
        description: error.message || "Failed to fetch workflow data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    const normalizedStatus = status.toLowerCase();
    if (normalizedStatus.includes("progress") || normalizedStatus === "active" || normalizedStatus === "running") {
      return <PlayCircle className="h-5 w-5 text-status-in-progress" />;
    }
    if (normalizedStatus === "completed" || normalizedStatus === "hired") {
      return <CheckCircle2 className="h-5 w-5 text-status-passed" />;
    }
    if (normalizedStatus === "pending" || normalizedStatus === "awaiting") {
      return <Clock className="h-5 w-5 text-status-pending" />;
    }
    if (normalizedStatus === "rejected" || normalizedStatus === "failed") {
      return <XCircle className="h-5 w-5 text-red-500" />;
    }
    return <AlertCircle className="h-5 w-5 text-muted-foreground" />;
  };

  const getStatusBadge = (status: string) => {
    const normalizedStatus = status.toLowerCase();
    const variants: Record<string, { className: string; label: string }> = {
      in_progress: { className: "bg-status-in-progress text-white", label: "In Progress" },
      active: { className: "bg-status-in-progress text-white", label: "In Progress" },
      running: { className: "bg-status-in-progress text-white", label: "In Progress" },
      completed: { className: "bg-status-passed text-white", label: "Completed" },
      hired: { className: "bg-status-passed text-white", label: "Hired" },
      pending: { className: "bg-status-pending text-white", label: "Awaiting Review" },
      rejected: { className: "bg-red-500 text-white", label: "Rejected" },
      failed: { className: "bg-red-500 text-white", label: "Failed" },
    };
    const variant = variants[normalizedStatus] || { className: "bg-gray-500 text-white", label: status };
    return <Badge className={variant.className}>{variant.label}</Badge>;
  };

  const getStageStatusBadge = (status: string) => {
    const normalizedStatus = status.toLowerCase();
    const variants: Record<string, { className: string; label: string }> = {
      completed: { className: "bg-green-100 text-green-800 border-green-200", label: "Completed" },
      running: { className: "bg-blue-100 text-blue-800 border-blue-200", label: "Current Stage" },
      in_progress: { className: "bg-blue-100 text-blue-800 border-blue-200", label: "Current Stage" },
      pending: { className: "bg-gray-100 text-gray-800 border-gray-200", label: "Not Started" },
      failed: { className: "bg-red-100 text-red-800 border-red-200", label: "Failed" },
      rejected: { className: "bg-red-100 text-red-800 border-red-200", label: "Rejected" },
    };
    const variant = variants[normalizedStatus] || { className: "bg-gray-100 text-gray-800 border-gray-200", label: status };
    return <Badge variant="outline" className={variant.className}>{variant.label}</Badge>;
  };

  const handleTakeAction = (process: WorkflowCandidate, type: "advance" | "reject") => {
    setSelectedProcess(process);
    setActionType(type);
    setActionReason("");
    setRejectionCategory("");
    setIsActionDialogOpen(true);
  };

  const handleSubmitAction = async () => {
    if (!actionReason.trim()) {
      toast({
        title: "Reason required",
        description: "Please provide a reason for this decision (EEOC compliance)",
        variant: "destructive",
      });
      return;
    }

    if (actionType === "reject" && !rejectionCategory) {
      toast({
        title: "Category required",
        description: "Please select a rejection category",
        variant: "destructive",
      });
      return;
    }

    if (!selectedProcess) {
      toast({
        title: "No candidate selected",
        description: "Please select a candidate first",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);
      
      const decision = actionType === "advance" ? "accept" : "reject";
      const notes = actionType === "reject" 
        ? `[${rejectionCategory}] ${actionReason}`
        : actionReason;
      
      await sendHRDecision(selectedProcess.candidate_id, decision, notes);
      
      toast({
        title: actionType === "advance" ? "Candidate advanced" : "Candidate rejected",
        description: actionType === "advance"
          ? `${selectedProcess.name} has been advanced to the next stage`
          : `${selectedProcess.name} has been rejected from the process`,
      });
      
      setIsActionDialogOpen(false);
      loadWorkflows(); // Refresh the list
    } catch (error: any) {
      toast({
        title: "Action failed",
        description: error.message || "Failed to process the action",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const hrCallConducted = async (candidateId: string) => {
    try {
      setSubmitting(true);
      await hrCallConductedByHR(candidateId);
      toast({
        title: "HR Call Conducted",
        description: "You have successfully conducted the call.",
      });
      loadWorkflows(); // Refresh the list
    } catch (error: any) {
      toast({
        title: "Action failed",
        description: error.message || "Failed to accept the interview",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const candidateInOffice = async (candidateId: string) => {
    try {
      setSubmitting(true);
      await candidateInOfficeByHR(candidateId);
      toast({
        title: "Candidate Marked In Office",
        description: "You have successfully marked the candidate as in office.",
      });
      loadWorkflows(); // Refresh the list
    } catch (error: any) {
      toast({
        title: "Action failed",
        description: error.message || "Failed to mark the candidate as in office",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const candidateTestPassed = async (candidateId: string) => {
    try {
      setSubmitting(true);
      await candidateTestPassedByHR(candidateId);
      toast({
        title: "Candidate Test Passed",
        description: "You have successfully marked the candidate's test as passed.",
      });
      loadWorkflows(); // Refresh the list
    } catch (error: any) {
      toast({
        title: "Action failed",
        description: error.message || "Failed to mark the candidate's test as passed",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const hrRoundConfirmation = async (candidateId: string) => {
    try {
      setSubmitting(true);
      await hrRoundConfirmationByHR(candidateId);
      toast({
        title: "HR Round Passed",
        description: "You have successfully passed the hr round.",
      });
      loadWorkflows(); // Refresh the list
    } catch (error: any) {
      toast({
        title: "Action failed",
        description: error.message || "Failed to mark pass",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const rejectCandidate = async (candidateId: string) => {
    try {
      setSubmitting(true);
      await rejectCandidateByHR(candidateId);
      toast({
        title: "Candidate Rejected",
        description: "You have successfully rejected the candidate.",
      });
      loadWorkflows(); // Refresh the list
    } catch (error: any) {
      toast({
        title: "Action failed",
        description: error.message || "Failed to mark pass",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const calculateDuration = (processedAt: string | null) => {
    if (!processedAt) return "-";
    
    try {
      const now = new Date();
      const processed = new Date(processedAt);
      const diffMs = now.getTime() - processed.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      
      if (diffMins < 60) return `${diffMins}m`;
      if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ${diffMins % 60}m`;
      return `${Math.floor(diffMins / 1440)}d`;
    } catch {
      return "-";
    }
  };

  const activeWorkflows = filterWorkflowsByStatus(workflows, "active");
  const completedWorkflows = filterWorkflowsByStatus(workflows, "completed");

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Recruitment Workflows</h1>
          <p className="text-muted-foreground">
            Track and manage candidate progress through recruitment stages
          </p>
        </div>
        <Button onClick={loadWorkflows} variant="outline">
          <Loader2 className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Tabs defaultValue="active" className="space-y-4">
        <TabsList>
          <TabsTrigger value="active">
            Active ({activeWorkflows.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({completedWorkflows.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          {activeWorkflows.length === 0 ? (
            <Card>
              <CardContent className="flex items-center justify-center py-12">
                <div className="text-center">
                  <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No active workflows found</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            activeWorkflows.map((workflow) => {
              const progress = calculateWorkflowProgress(workflow);
              return (
                <Card key={workflow.candidate_id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="flex items-center gap-2">
                          {getStatusIcon(workflow.status)}
                          {workflow.name}
                        </CardTitle>
                        <CardDescription>
                          Current Stage: {workflow.current_stage} • Started {formatDate(workflow.created_at)}
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        {getStatusBadge(workflow.status)}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Overall Progress</span>
                        <span className="font-medium">{progress}%</span>
                      </div>
                      <div className="h-2 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {workflow.stages && workflow.stages.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-semibold">Recruitment Stages</h4>
                        <div className="space-y-2">
                          {workflow.stages.sort((stage1,stage2)=>{
                            // Sort by processed_at date "processed_at": "2025-12-26T18:01:27.789931",
                            const date1 = stage1.processed_at ? new Date(stage1.processed_at).getTime() : 0;
                            const date2 = stage2.processed_at ? new Date(stage2.processed_at).getTime() : 0;
                            return date1 - date2;
                          }).map((stage, index, stages) => (
                            <div
                              key={index}
                              className="p-3 rounded-lg border bg-card space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className="flex items-center gap-2">
                                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                    <span className="font-medium">{stage.stage_name}</span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <span className="text-sm text-muted-foreground">
                                    {calculateDuration(stage.processed_at)}
                                  </span>
                                  {getStageStatusBadge(stage.status)}
                                </div>
                              </div>
                              <div className="flex justify-between">
                              {stage.notes && (
                                <div className="ml-6 pl-3 border-l-2 border-muted">
                                  <div className="text-sm text-muted-foreground">
                                    <span className="font-medium">Notes: </span>
                                    {stage.notes}
                                  </div>
                                  {stage.processed_by && (
                                    <div className="text-xs text-muted-foreground mt-1">
                                      Processed by: {stage.processed_by}
                                    </div>
                                  )}
                                </div>
                              )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {workflow.current_stage == "INTERVIEW_SCHEDULED" && (
                      <div className="flex gap-2 pt-4 border-t">
                        <Button
                          size="sm"
                          onClick={() => hrCallConducted(workflow.candidate_id)}
                        >
                          HR Call Conducted
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => rejectCandidate(workflow.candidate_id)}
                        >
                          Reject Candidate
                        </Button>
                      </div>
                    )}
                    {workflow.current_stage == "HR_CALL_CONDUCTED" && (
                      <div className="flex gap-2 pt-4 border-t">
                        <Button
                          size="sm"
                          onClick={() => candidateInOffice(workflow.candidate_id)}
                        >
                          Candidate In Office
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => rejectCandidate(workflow.candidate_id)}
                        >
                          Reject Candidate
                        </Button>
                      </div>
                    )}
                    {workflow.current_stage == "IN_OFFICE" && (
                      <div className="flex gap-2 pt-4 border-t">
                        <Button
                          size="sm"
                          onClick={() => candidateTestPassed(workflow.candidate_id)}
                        >
                          Test Passed
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => rejectCandidate(workflow.candidate_id)}
                        >
                          Reject Candidate
                        </Button>
                      </div>
                    )}
                    {workflow.current_stage == "TEST_PASSED" && (
                      <div className="flex gap-2 pt-4 border-t">
                        <Button
                          size="sm"
                          onClick={() => hrRoundConfirmation(workflow.candidate_id)}
                        >
                          HR Round Pass
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => rejectCandidate(workflow.candidate_id)}
                        >
                          Reject Candidate
                        </Button>
                      </div>
                    )}
                    {workflow.current_stage == "HELL_WEEK" && (
                      <div className="flex gap-2 pt-4 border-t">
                        Currently, in hell week
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {completedWorkflows.length === 0 ? (
            <Card>
              <CardContent className="flex items-center justify-center py-12">
                <div className="text-center">
                  <CheckCircle2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No completed workflows found</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            completedWorkflows.map((workflow) => (
              <Card key={workflow.candidate_id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="flex items-center gap-2">
                        {getStatusIcon(workflow.status)}
                        {workflow.name}
                      </CardTitle>
                      <CardDescription>
                        Completed: {workflow.current_stage} • Duration: {formatDate(workflow.created_at)} - {formatDate(workflow.updated_at)}
                      </CardDescription>
                    </div>
                    {getStatusBadge(workflow.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {workflow.stages && workflow.stages.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold">Recruitment Journey</h4>
                      <div className="space-y-2">
                        {workflow.stages.map((stage, index) => (
                          <div
                            key={index}
                            className="p-3 rounded-lg border bg-card space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="flex items-center gap-2">
                                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                                  <span className="font-medium">{stage.stage_name}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="text-sm text-muted-foreground">
                                  {calculateDuration(stage.processed_at)}
                                </span>
                                {getStageStatusBadge(stage.status)}
                              </div>
                            </div>
                            {stage.notes && (
                              <div className="ml-6 pl-3 border-l-2 border-muted">
                                <div className="text-sm text-muted-foreground">
                                  <span className="font-medium">Notes: </span>
                                  {stage.notes}
                                </div>
                                {stage.processed_by && (
                                  <div className="text-xs text-muted-foreground mt-1">
                                    Processed by: {stage.processed_by}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={isActionDialogOpen} onOpenChange={setIsActionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === "advance" && "Advance Candidate"}
              {actionType === "reject" && "Reject Candidate"}
            </DialogTitle>
            <DialogDescription>
              Candidate: {selectedProcess?.name} • Current Stage: {selectedProcess?.current_stage}
              <br />
              <span className="text-xs">All decisions are logged for EEOC compliance</span>
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {actionType === "reject" && (
              <div className="space-y-2">
                <Label htmlFor="category">Rejection Category *</Label>
                <Select value={rejectionCategory} onValueChange={setRejectionCategory}>
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Select reason category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="qualifications">Qualifications Not Met</SelectItem>
                    <SelectItem value="technical">Technical Skills Insufficient</SelectItem>
                    <SelectItem value="experience">Experience Level Mismatch</SelectItem>
                    <SelectItem value="cultural">Not a Cultural Fit</SelectItem>
                    <SelectItem value="communication">Communication Issues</SelectItem>
                    <SelectItem value="assessment">Failed Assessment/Test</SelectItem>
                    <SelectItem value="background">Background Check Issues</SelectItem>
                    <SelectItem value="other">Other (Specify in reason)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="reason">
                {actionType === "reject" ? "Detailed Reason for Rejection *" : "Reason for Decision *"}
              </Label>
              <Textarea
                id="reason"
                placeholder={
                  actionType === "reject" 
                    ? "Provide a detailed, objective reason for not selecting this candidate. Be specific about job-related factors only."
                    : "Explain why you're taking this action. Include specific observations and job-related factors."
                }
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                rows={5}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                This information will be permanently logged for compliance and audit purposes
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsActionDialogOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmitAction}
              variant={actionType === "reject" ? "destructive" : "default"}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  {actionType === "advance" && "Advance Candidate"}
                  {actionType === "reject" && "Confirm Rejection"}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}