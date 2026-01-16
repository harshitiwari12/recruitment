// src/services/workflowService.ts

export interface CandidateInfo {
  name: string;
  email: string;
  phone: string;
  notes: string;
}

export async function uploadResumeAndStartWorkflow(
  file: File,
  candidateInfo: CandidateInfo
): Promise<{ success: boolean; message: string }> {
  const SERVER_URL = import.meta.env.VITE_SERVER_URL;
  const formdata = new FormData();

  formdata.append("resume", file);
  formdata.append("name", candidateInfo.name);
  formdata.append("email", candidateInfo.email);
  formdata.append("phone", candidateInfo.phone);
  formdata.append("notes", candidateInfo.notes);

  try {
    const response = await fetch(`${SERVER_URL}/api/workflow/start/`, {
      method: "POST",
      body: formdata,
    });

    const result = await response.json();

    if (response.ok) {
      return { success: true, message: result?.message || "Workflow started successfully" };
    } else {
      return { success: false, message: result?.message || "Upload failed. Please try again." };
    }
  } catch (error) {
    console.error("Error uploading resume:", error);
    return { success: false, message: "Network error. Please check your connection." };
  }
}
