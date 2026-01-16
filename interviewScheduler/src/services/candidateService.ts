import { SERVER_URL } from "@/config";

export interface CandidateInfo {
  candidate_id: string;
  name: string;
  email: string;
  phone: string;
}

export async function getCandidateById(candidateId: string): Promise<CandidateInfo | null> {
  //const SERVER_URL = import.meta.env.VITE_SERVER_URL; 
  // Example backend: http://localhost:8000/api/candidate/:id

  try {
    const res = await fetch(`${SERVER_URL}/api/interviewSchedule/${candidateId}`);

    if (!res.ok) {
      throw new Error(`Failed to fetch candidate: ${res.status}`);
    }
    const data = await res.json();
    return data?.candidate;
  } catch (err) {
    console.error("Error fetching candidate:", err);
    return null;
  }
}
