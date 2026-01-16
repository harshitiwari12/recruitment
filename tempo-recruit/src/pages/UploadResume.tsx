import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Upload, FileText, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { uploadResumeAndStartWorkflow } from "@/services/uploadResumeService";

export default function UploadResume() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [candidateInfo, setCandidateInfo] = useState({
    name: "",
    email: "",
    phone: "",
    notes: "",
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) {
      toast.error("Please select a resume file");
      return;
    }

    setUploading(true);
    const result = await uploadResumeAndStartWorkflow(file, candidateInfo);

    if (result.success) {
      toast.success("Workflow started successfully!");
      setFile(null);
      setCandidateInfo({ name: "", email: "", phone: "", notes: "" });
      setError("");
    } else {
      setError(result.message);
    }

    setTimeout(() => setUploading(false), 2000);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Upload Resume</h1>
        <p className="text-muted-foreground">
          Start a new recruitment workflow by uploading a candidate's resume
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Candidate Information</CardTitle>
          <CardDescription>
            Provide basic details to initiate the Temporal workflow
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Candidate Name</Label>
                <Input
                  id="name"
                  placeholder="Enter candidate name"
                  value={candidateInfo.name}
                  onChange={(e) =>
                    setCandidateInfo({ ...candidateInfo, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="candidate@email.com"
                  value={candidateInfo.email}
                  onChange={(e) =>
                    setCandidateInfo({ ...candidateInfo, email: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={candidateInfo.phone}
                  onChange={(e) =>
                    setCandidateInfo({ ...candidateInfo, phone: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional information about the candidate..."
                  value={candidateInfo.notes}
                  onChange={(e) =>
                    setCandidateInfo({ ...candidateInfo, notes: e.target.value })
                  }
                  rows={4}
                />
              </div>
            </div>

            <div className="space-y-4">
              <Label htmlFor="resume">Resume File</Label>
              <div className="flex items-center gap-4">
                <Input
                  id="resume"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileChange}
                  className="flex-1"
                  required
                />
                {file && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="h-4 w-4" />
                    {file.name}
                  </div>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Accepted formats: PDF, DOC, DOCX.
              </p>
            </div>

            <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
              <div className="flex gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <p className="font-medium text-primary">Workflow Process</p>
                  <p className="text-muted-foreground">
                    Upon submission, a Temporal workflow will be initiated with the following stages:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-2">
                    <li>Resume parsing and validation</li>
                    <li>Candidate screening</li>
                    <li>Interview scheduling (Calendly integration)</li>
                    <li>HR round evaluation</li>
                    <li>Technical test</li>
                    <li>Document verification</li>
                    <li>Hell week initiation (for successful candidates)</li>
                  </ul>
                </div>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full gap-2" disabled={uploading}>
              {uploading ? (
                <>Processing...</>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Upload & Start Workflow
                </>
              )}
            </Button>
          </form>
            {error && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4">
              <div className="flex gap-3">
                <div className="space-y-1 text-sm">
                  <p className="font-medium text-destructive">Upload Error</p>
                  <p className="text-muted-foreground">{error}</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
