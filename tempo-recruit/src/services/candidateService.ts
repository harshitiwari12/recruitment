// src/services/candidateService.ts

export interface Candidate {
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
}

const API_BASE = import.meta.env.VITE_SERVER_URL;

// ✅ Fetch all candidates
export const fetchCandidates = async (): Promise<Candidate[]> => {
  try {
    console.log("Fetching from:", `${API_BASE}/api/candidatelist`);
    const response = await fetch(`${API_BASE}/api/candidatelist`);
    if (!response.ok) {
      throw new Error("Failed to fetch candidate list");
    }

    const data = await response.json();
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.candidates)) return data.candidates;

    console.warn("Unexpected API response:", data);
    return [];
  } catch (error: any) {
    console.error("Error fetching candidates:", error.message);
    throw error;
  }
};


// ✅ Reject candidate (keep unchanged for now)
export const rejectCandidate = async (candidateId: string, reason: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/signal/hr-decision/${candidateId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      decision: "reject",
      notes: reason,
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to reject candidate");
  }
};

// ✅ Placeholder for resume download (no change)
export const downloadResume = async (candidateId: string): Promise<void> => {
  console.log(`Downloading resume for ${candidateId}`);
};
