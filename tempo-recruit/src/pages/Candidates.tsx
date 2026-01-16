import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Filter, Eye, MoreVertical, Download, Workflow } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  Candidate,
  fetchCandidates,
  rejectCandidate,
  downloadResume,
} from "@/services/candidateService";

export default function Candidates() {
  const [searchTerm, setSearchTerm] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isRejectionDialogOpen, setIsRejectionDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const loadCandidates = async () => {
      try {
        const data = await fetchCandidates();
        setCandidates(data);
      } catch (error: any) {
        toast({
          title: "Error fetching candidates",
          description: error.message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
    loadCandidates();
  }, [toast]);

  // ✅ Filters
  const filteredCandidates = candidates.filter((candidate) => {
    const matchesSearch =
      candidate.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      candidate.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStage = stageFilter === "all" || candidate.current_stage.toLowerCase().includes(stageFilter);
    const matchesStatus = statusFilter === "all" || candidate.status === statusFilter;
    return matchesSearch && matchesStage && matchesStatus;
  });

  // ✅ Badge helpers
  const getStatusBadge = (status: string) => {
    const variants: Record<string, { className: string; label: string }> = {
      "in-progress": { className: "bg-status-in-progress text-white", label: "In Progress" },
      pending: { className: "bg-status-pending text-white", label: "Pending" },
      passed: { className: "bg-status-passed text-white", label: "Passed" },
      scheduled: { className: "bg-status-scheduled text-white", label: "Scheduled" },
    };
    const variant = variants[status] || variants.pending;
    return <Badge className={variant.className}>{variant.label}</Badge>;
  };

  const getStageBadge = (stage: string) => <Badge variant="outline">{stage}</Badge>;

  // ✅ Handlers
  const handleViewDetails = (candidate: Candidate) => {
    setSelectedCandidate(candidate);
    setIsDetailsOpen(true);
  };

  const handleViewWorkflow = (candidate: Candidate) => {
    navigate(`/workflows?id=${candidate.candidate_id}`);
    toast({
      title: "Navigating to workflow",
      description: `Opening workflow ${candidate.candidate_id}`,
    });
  };

  // const handleDownloadResume = async (candidate: Candidate) => {
  //   await downloadResume(candidate.id);
  //   toast({
  //     title: "Downloading resume",
  //     description: `Downloading resume for ${candidate.name}`,
  //   });
  // };

  const handleRejectCandidate = (candidate: Candidate) => {
    setSelectedCandidate(candidate);
    setRejectionReason("");
    setIsRejectionDialogOpen(true);
  };

  const handleConfirmRejection = async () => {
    if (!rejectionReason.trim() || !selectedCandidate) {
      toast({
        title: "Reason required",
        description: "Please provide a reason for rejection",
        variant: "destructive",
      });
      return;
    }

    // try {
    //   await rejectCandidate(selectedCandidate.id, rejectionReason);
    //   toast({
    //     title: "Rejection process started",
    //     description: `${selectedCandidate.name} has been rejected.`,
    //     variant: "destructive",
    //   });
    // } catch (error: any) {
    //   toast({
    //     title: "Error rejecting candidate",
    //     description: error.message,
    //     variant: "destructive",
    //   });
    // } finally {
    //   setIsRejectionDialogOpen(false);
    //   setRejectionReason("");
    // }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">All Candidates</h1>
        <p className="text-muted-foreground">View and manage all candidates in the recruitment pipeline</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Candidate List</CardTitle>
          <CardDescription>Filter and search through active candidates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 mb-6 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name, email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              <Select value={stageFilter} onValueChange={setStageFilter}>
                <SelectTrigger className="w-[180px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by stage" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Stages</SelectItem>
                  <SelectItem value="parsing">Resume Parsing</SelectItem>
                  <SelectItem value="screening">Screening</SelectItem>
                  <SelectItem value="interview">Interview</SelectItem>
                  <SelectItem value="hr-round">HR Round</SelectItem>
                  <SelectItem value="test">Test</SelectItem>
                  <SelectItem value="verification">Verification</SelectItem>
                  <SelectItem value="hell-week">Hell Week</SelectItem>
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="passed">Passed</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Applied Date</TableHead>
                  <TableHead>Workflow ID</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      Loading candidates...
                    </TableCell>
                  </TableRow>
                ) : filteredCandidates.length > 0 ? (
                  filteredCandidates.map((candidate) => (
                    <TableRow key={candidate.id}>
                      <TableCell className="font-medium">{candidate.name}</TableCell>
                      <TableCell>
                        <div className="space-y-1 text-sm">
                          <div>{candidate.email}</div>
                          <div className="text-muted-foreground">{candidate.phone}</div>
                        </div>
                      </TableCell>
                      <TableCell>{getStageBadge(candidate.current_stage)}</TableCell>
                      <TableCell>{getStatusBadge(candidate.status)}</TableCell>
                      <TableCell>{candidate.created_at}</TableCell>
                      <TableCell>
                        <code className="text-xs">{}</code>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleViewDetails(candidate)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleViewWorkflow(candidate)}>
                              <Workflow className="mr-2 h-4 w-4" />
                              View Workflow
                            </DropdownMenuItem>
                            {/* <DropdownMenuItem onClick={() => handleDownloadResume(candidate)}>
                              <Download className="mr-2 h-4 w-4" />
                              Download Resume
                            </DropdownMenuItem> */}
                            <DropdownMenuSeparator />
                            {/*<DropdownMenuItem
                              className="text-destructive"
                              onClick={() => handleRejectCandidate(candidate)}
                            >
                              Reject Candidate
                            </DropdownMenuItem>*/}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      No candidates found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 text-sm text-muted-foreground">
            Showing {filteredCandidates.length} candidates
          </div>
        </CardContent>
      </Card>

      {/* View Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Candidate Details</DialogTitle>
            <DialogDescription>
              Full information for {selectedCandidate?.name}
            </DialogDescription>
          </DialogHeader>
          {selectedCandidate && (
            <div className="space-y-4">
              <div><label className="text-sm font-medium">Name</label><p className="text-sm text-muted-foreground">{selectedCandidate.name}</p></div>
              <div><label className="text-sm font-medium">Email</label><p className="text-sm text-muted-foreground">{selectedCandidate.email}</p></div>
              <div><label className="text-sm font-medium">Phone</label><p className="text-sm text-muted-foreground">{selectedCandidate.phone}</p></div>
              <div><label className="text-sm font-medium">Current Stage</label><div className="mt-1">{getStageBadge(selectedCandidate.current_stage)}</div></div>
              <div><label className="text-sm font-medium">Status</label><div className="mt-1">{getStatusBadge(selectedCandidate.status)}</div></div>
              <div><label className="text-sm font-medium">Applied Date</label><p className="text-sm text-muted-foreground">{selectedCandidate.created_at}</p></div>
              <div><label className="text-sm font-medium">Workflow ID</label><p className="text-sm text-muted-foreground"><code className="text-xs">{selectedCandidate.candidate_id}</code></p></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Rejection Reason Dialog */}
      <Dialog open={isRejectionDialogOpen} onOpenChange={setIsRejectionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Candidate</DialogTitle>
            <DialogDescription>
              Provide a reason for rejecting {selectedCandidate?.name}
            </DialogDescription>
          </DialogHeader>
          {selectedCandidate && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Candidate</label>
                <p className="text-sm text-muted-foreground">{selectedCandidate.name}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rejection-reason">Reason for Rejection *</Label>
                <Textarea
                  id="rejection-reason"
                  placeholder="Please provide a detailed reason for rejecting this candidate..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  This information will be recorded for compliance purposes
                </p>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsRejectionDialogOpen(false)}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={handleConfirmRejection}>
                  Confirm Rejection
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
