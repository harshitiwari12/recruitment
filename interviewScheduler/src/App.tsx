import React from "react";
import InterviewScheduling from "./pages/interviewScheduling";

function App() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b bg-card py-4 shadow-sm">
        <div className="mx-auto max-w-5xl px-4">
          <h1 className="text-2xl font-semibold">Recruitment Portal</h1>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <InterviewScheduling />
      </main>

      <footer className="border-t bg-card py-4 mt-12">
        <div className="text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} Recruitment Portal — All Rights Reserved
        </div>
      </footer>
    </div>
  );
}

export default App;
