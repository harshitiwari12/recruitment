export interface Stage {
  stage_name: string;
  status: string;
  notes: string | null;
  processed_at: string | null;
  processed_by: string | null;
}

export interface WorkflowCandidate {
  id: number;
  candidate_id: string;
  name: string;
  email: string;
  phone: string;
  resume_data?: Record<string, any>;
  current_stage: string;
  status: string;
  created_at: string;
  updated_at: string;
  stages: Stage[];
}

export interface WorkflowsResponse {
  Total: number;
  candidates: WorkflowCandidate[];
}

export interface WorkflowState {
  candidate_id: string;
  name: string;
  email: string;
  current_stage: string;
  status: string;
  stages: Stage[];
}

export interface HRDecisionPayload {
  decision: "accept" | "reject";
  notes: string;
}

const API_BASE = import.meta.env.VITE_SERVER_URL;

/**
 * Fetch all workflows with candidate data and stage progress
 */
export const fetchWorkflows = async (): Promise<WorkflowCandidate[]> => {
  try {
    console.log("Fetching workflows from:", `${API_BASE}/api/workflows`);
    const response = await fetch(`${API_BASE}/api/workflows`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch workflows: ${response.statusText}`);
    }

    const data: WorkflowsResponse = await response.json();
    
    if (data && Array.isArray(data.candidates)) {
      return data.candidates;
    }

    console.warn("Unexpected API response:", data);
    return [];
  } catch (error: any) {
    console.error("Error fetching workflows:", error.message);
    throw error;
  }
};

export const hrCallConductedByHR = async (candidateId: string): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE}/api/signal/hr-call-conducted/${candidateId}`, {
      method: "POST",
    });
    if (!response.ok) {
      throw new Error(`Failed to accept candidate: ${response.statusText}`);
    }
    console.log(`Candidate ${candidateId} accepted successfully.`);
  } catch (error: any) {
    console.error(`Error accepting candidate ${candidateId}:`, error.message);
    throw error;
  }
};

export const candidateInOfficeByHR = async (candidateId: string): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE}/api/signal/in-office/${candidateId}`, {
      method: "POST",
    });
    if (!response.ok) {
      throw new Error(`Failed to mark candidate as in office: ${response.statusText}`);
    }
    console.log(`Candidate ${candidateId} marked as in office successfully.`);
  } catch (error: any) {
    console.error(`Error marking candidate ${candidateId} as in office:`, error.message);
    throw error;
  }
};

export const candidateTestPassedByHR = async (candidateId: string): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE}/api/signal/test-passed/${candidateId}`, {
      method: "POST",
    });
    if (!response.ok) {
      throw new Error(`Failed to mark candidate test as passed: ${response.statusText}`);
    }
    console.log(`Candidate ${candidateId} test marked as passed successfully.`);
  } catch (error: any) {
    console.error(`Error marking candidate ${candidateId} test as passed:`, error.message);
    throw error;
  }
};

export const hrRoundConfirmationByHR = async (candidateId: string): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE}/api/signal/hr-round-passed/${candidateId}`, {
      method: "POST",
    });
    if (!response.ok) {
      throw new Error(`Failed to mark hr round as passed: ${response.statusText}`);
    }
    console.log(`Candidate ${candidateId} hr round marked as passed successfully.`);
  } catch (error: any) {
    console.error(`Error marking candidate ${candidateId} hr round as passed:`, error.message);
    throw error;
  }
};

/**
 * Fetch workflow state for a specific candidate
 */
export const fetchCandidateWorkflowState = async (candidateId: string): Promise<WorkflowState> => {
  try {
    const response = await fetch(`${API_BASE}/api/candidate/${candidateId}/status`);
    
    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(`Workflow not found for candidate: ${candidateId}`);
      }
      throw new Error(`Failed to fetch workflow state: ${response.statusText}`);
    }

    const state: WorkflowState = await response.json();
    return state;
  } catch (error: any) {
    console.error(`Error fetching workflow state for ${candidateId}:`, error.message);
    throw error;
  }
};

/**
 * Send HR decision (accept/reject) signal to workflow
 */
export const sendHRDecision = async (
  candidateId: string,
  decision: "accept" | "reject",
  notes: string
): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE}/api/signal/hr-decision/${candidateId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, notes }),
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(`Workflow not found for candidate: ${candidateId}`);
      }
      throw new Error(`Failed to send HR decision: ${response.statusText}`);
    }

    const result = await response.json();
    console.log("HR decision sent successfully:", result);
  } catch (error: any) {
    console.error(`Error sending HR decision for ${candidateId}:`, error.message);
    throw error;
  }
};

/**
 * Send HR decision (accept/reject) signal to workflow
 */
export const rejectCandidateByHR = async (
  candidateId: string,
  notes: string
): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE}/api/signal/reject/${candidateId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(`Workflow not found for candidate: ${candidateId}`);
      }
      throw new Error(`Failed to reject candidate: ${response.statusText}`);
    }

    const result = await response.json();
  } catch (error: any) {
    console.error(`Error sending HR decision for ${candidateId}:`, error.message);
    throw error;
  }
};

/**
 * Filter workflows by status
 */
export const filterWorkflowsByStatus = (
  workflows: WorkflowCandidate[],
  status: "active" | "completed" | "rejected"
): WorkflowCandidate[] => {
  switch (status) {
    case "active":
      return workflows.filter(w => 
        w.status.toLowerCase() === "in_progress" || 
        w.status.toLowerCase() === "pending" ||
        w.status.toLowerCase() === "passed" ||
        w.status.toLowerCase() === "active"
      );
    case "completed":
      return workflows.filter(w => 
        w.status.toLowerCase() === "completed" || 
        w.status.toLowerCase() === "hired"
      );
    case "rejected":
      return workflows.filter(w => 
        w.status.toLowerCase() === "rejected" || 
        w.status.toLowerCase() === "failed"
      );
    default:
      return workflows;
  }
};

/**
 * Calculate workflow progress percentage
 */
export const calculateWorkflowProgress = (workflow: WorkflowCandidate): number => {
  if (!workflow.stages || workflow.stages.length === 0) return 0;
  
  const completedStages = workflow.stages.filter(
    stage => stage.status.toLowerCase() === "completed"
  ).length;
  
  return Math.round((completedStages / workflow.stages.length) * 100);
};

/**
 * Get the current active stage
 */
export const getCurrentStage = (workflow: WorkflowCandidate): Stage | null => {
  const runningStage = workflow.stages.find(
    stage => stage.status.toLowerCase() === "running" || stage.status.toLowerCase() === "in_progress"
  );
  
  if (runningStage) return runningStage;
  
  // If no running stage, find the first pending stage
  const pendingStage = workflow.stages.find(
    stage => stage.status.toLowerCase() === "pending"
  );
  
  return pendingStage || null;
};

/**
 * Format stage status for display
 */
export const formatStageStatus = (status: string): string => {
  const statusMap: Record<string, string> = {
    completed: "Completed",
    running: "Current Stage",
    in_progress: "Current Stage",
    pending: "Not Started",
    failed: "Failed",
    rejected: "Rejected"
  };
  
  return statusMap[status.toLowerCase()] || status;
};
