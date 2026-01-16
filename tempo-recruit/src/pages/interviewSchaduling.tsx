import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Calendar, Clock, User, Mail, Phone, CheckCircle2, ArrowRight } from "lucide-react";

export default function InterviewScheduling() {
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Mock candidate data
  const candidateInfo = {
    id: "CAND-2025-001",
    name: "Sarah Johnson",
    email: "sarah.j@email.com",
    mobile: "+1 (555) 123-4567"
  };

  const availableDates = [
    { date: "2025-11-08", displayDate: "Friday, Nov 8, 2025" },
    { date: "2025-11-11", displayDate: "Monday, Nov 11, 2025" },
    { date: "2025-11-12", displayDate: "Tuesday, Nov 12, 2025" },
    { date: "2025-11-13", displayDate: "Wednesday, Nov 13, 2025" },
    { date: "2025-11-15", displayDate: "Friday, Nov 15, 2025" }
  ];

  const timeSlots = [
    { id: "1", time: "09:00 AM - 10:00 AM", available: true },
    { id: "2", time: "10:30 AM - 11:30 AM", available: true },
    { id: "3", time: "11:30 AM - 12:30 PM", available: false },
    { id: "4", time: "02:00 PM - 03:00 PM", available: true },
    { id: "5", time: "03:30 PM - 04:30 PM", available: true },
    { id: "6", time: "04:30 PM - 05:30 PM", available: true }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedDate || !selectedSlot) {
      return;
    }

    setSubmitting(true);
    // Simulate API call
    setTimeout(() => {
      setSubmitting(false);
      alert("Interview scheduled successfully!");
    }, 2000);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Schedule Interview</h1>
        <p className="text-muted-foreground">
          Select your preferred date and time slot for the interview
        </p>
      </div>

      {/* Candidate Information Card */}
      <Card>
        <CardHeader>
          <CardTitle>Candidate Information</CardTitle>
          <CardDescription>
            Your details for this interview
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="rounded-full bg-primary/10 p-2">
                <User className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Candidate ID</p>
                <p className="font-medium">{candidateInfo.id}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="rounded-full bg-primary/10 p-2">
                <User className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Name</p>
                <p className="font-medium">{candidateInfo.name}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="rounded-full bg-primary/10 p-2">
                <Mail className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="font-medium text-sm">{candidateInfo.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="rounded-full bg-primary/10 p-2">
                <Phone className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Mobile</p>
                <p className="font-medium">{candidateInfo.mobile}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Date and Time Selection */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Select Interview Date
            </CardTitle>
            <CardDescription>
              Choose from the available dates below
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {availableDates.map((dateOption) => (
                <button
                  key={dateOption.date}
                  type="button"
                  onClick={() => {
                    setSelectedDate(dateOption.date);
                    setSelectedSlot("");
                  }}
                  className={`rounded-lg border-2 p-4 text-left transition-all hover:border-primary/50 ${
                    selectedDate === dateOption.date
                      ? "border-primary bg-primary/5"
                      : "border-border"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{dateOption.displayDate}</p>
                    </div>
                    {selectedDate === dateOption.date && (
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {selectedDate && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Select Time Slot
              </CardTitle>
              <CardDescription>
                Choose your preferred time for the interview
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {timeSlots.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => slot.available && setSelectedSlot(slot.id)}
                    disabled={!slot.available}
                    className={`rounded-lg border-2 p-4 text-left transition-all ${
                      !slot.available
                        ? "cursor-not-allowed border-border bg-muted/50 opacity-50"
                        : selectedSlot === slot.id
                        ? "border-primary bg-primary/5 hover:border-primary"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{slot.time}</p>
                        {!slot.available && (
                          <p className="text-xs text-muted-foreground mt-1">Unavailable</p>
                        )}
                      </div>
                      {selectedSlot === slot.id && (
                        <CheckCircle2 className="h-5 w-5 text-primary" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {selectedDate && selectedSlot && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
            <div className="flex gap-3">
              <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm">
                <p className="font-medium text-primary">Interview Confirmed</p>
                <p className="text-muted-foreground">
                  Your interview is scheduled for{" "}
                  <span className="font-medium">
                    {availableDates.find(d => d.date === selectedDate)?.displayDate}
                  </span>{" "}
                  at{" "}
                  <span className="font-medium">
                    {timeSlots.find(s => s.id === selectedSlot)?.time}
                  </span>
                </p>
              </div>
            </div>
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          className="w-full gap-2"
          disabled={!selectedDate || !selectedSlot || submitting}
        >
          {submitting ? (
            <>Processing...</>
          ) : (
            <>
              Confirm Interview Schedule
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>
    </div>
  );
}