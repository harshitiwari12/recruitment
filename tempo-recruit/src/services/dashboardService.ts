export interface DashboardStats {
  title: string;
  value: string;
  icon: string;
  description: string;
  trend: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  stage: string;
  status: string;
  appliedDate: string;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:7777";

/**
 * Fetch dashboard summary stats (total candidates, workflows, etc.)
 */
export async function fetchDashboardStats(): Promise<DashboardStats[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/workflow/dashboard-stats`);
    if (!response.ok) throw new Error("Failed to fetch dashboard stats");
    return await response.json();
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return [];
  }
}

/**
 * Fetch recently applied candidates (limit 3)
 */
export async function fetchRecentCandidates(): Promise<Candidate[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/workflow/recent-candidates`);
    if (!response.ok) throw new Error("Failed to fetch recent candidates");
    return await response.json();
  } catch (error) {
    console.error("Error fetching recent candidates:", error);
    return [];
  }
}
