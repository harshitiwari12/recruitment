import { FormEvent, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, User, Mail, Phone, CheckCircle2, ArrowRight } from "lucide-react";
import { getCandidateById } from "@/services/candidateService";
import { scheduleSlot, getInterviewSlotByCandidateId } from "@/services/interviewService";
import { useParams } from "react-router-dom";

type Candidate = {
      candidate_id: string;
      name: string;
      email: string;
      phone: string;
}

type InterviewSlot = {
      candidate_id: string;
      candidate_name: string;
      candidate_mail: string;
      candidate_phone: string;
      selected_date: string;
      selected_time: string;
}

export default function InterviewScheduling() {
  const [selectedDate, setSelectedDate] = useState("");
  const {candidateId=""} = useParams<{candidateId:string}>()
  const [selectedSlot, setSelectedSlot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [interviewSlot, setInterviewSlot] = useState<InterviewSlot | null>(null);
  const [candidate, setCandidate] = useState<Candidate|null>(null);

  useEffect(()=>{
    const fetchCandidate = async() => {
      const result = await getCandidateById(candidateId)
      if(result){
      setCandidate(result)
      }
    }
    fetchCandidate()
  },[])

  useEffect(()=>{
    const fetchInterviewSlot = async ()=>{
      const interviewSlot = await getInterviewSlotByCandidateId(candidateId);
      if(interviewSlot){
        setInterviewSlot(interviewSlot)
      }
    }
    fetchInterviewSlot();
  },[]);
  
  // Generate next 5 business days from today
  const getNextBusinessDays = (count: number) => {
    const dates = [];
    const today = new Date();
    let daysAdded = 0;
    let currentDate = new Date(today);

    while (daysAdded < count) {
      currentDate.setDate(currentDate.getDate() + 1);
      const dayOfWeek = currentDate.getDay();
      
      // Skip weekends (0 = Sunday, 6 = Saturday)
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        const dateStr = currentDate.toISOString().split('T')[0];
        const displayDate = currentDate.toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
        dates.push({ date: dateStr, displayDate });
        daysAdded++;
      }
    }
    return dates;
  };

  // Generate hourly time slots from 9 AM to 5 PM
  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 11; hour <= 16; hour++) {
      if (hour === 13) continue; // Skip 12 PM slot for lunch break
      const startTime = hour > 12 ? `${String(hour - 12).padStart(2, '0')}:00 PM` : `${String(hour).padStart(2, '0')}:00 AM`;
      const endHour = hour + 1;
      const endTime = endHour > 12 ? `${String(endHour - 12).padStart(2, '0')}:00 PM` : `${String(endHour).padStart(2, '0')}:00 AM`;
      slots.push({
        id: `${hour}`,
        time: `${startTime} - ${endTime}`,
        available: true
      });
    }
    return slots;
  };

  const availableDates = getNextBusinessDays(5);
  const timeSlots = generateTimeSlots();

  const handleSubmit = async (e:FormEvent) => {
    e.preventDefault();
    
    if (!selectedDate || !selectedSlot || !candidate) {
      return;
    }

    setSubmitting(true);
    await scheduleSlot(candidate.candidate_id, candidate.name,candidate.email, candidate.phone, selectedDate, selectedSlot);
    setTimeout(() => {
      setSubmitting(false);
      alert("Interview scheduled successfully!");
    }, 2000);
  };

if (!candidate)
  return null;

  // If candidate already has an interview slot, show message
  if (interviewSlot) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 p-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Interview Already Scheduled</h1>
          <p className="text-muted-foreground">
            You have already scheduled an interview slot
          </p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Interview Confirmed
            </CardTitle>
            <CardDescription>
              Your interview has been scheduled successfully
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-green-200 bg-green-50 p-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <User className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Candidate</p>
                    <p className="font-medium">{candidate.name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{candidate.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Phone</p>
                    <p className="font-medium">{candidate.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Scheduled Date</p>
                    <p className="font-medium">{new Date(interviewSlot.selected_date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Scheduled Time</p>
                    <p className="font-medium">{interviewSlot.selected_time}</p>
                  </div>
                </div>
                <div className="pt-4 border-t">
                  <p className="text-sm text-muted-foreground mb-2">
                    You cannot schedule another interview as you already have one scheduled. 
                    If you need to reschedule, please contact the administrator.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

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
                <p className="font-medium">{candidate.candidate_id}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="rounded-full bg-primary/10 p-2">
                <User className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Name</p>
                <p className="font-medium">{candidate.name}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="rounded-full bg-primary/10 p-2">
                <Mail className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="font-medium text-sm">{candidate.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="rounded-full bg-primary/10 p-2">
                <Phone className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Mobile</p>
                <p className="font-medium">{candidate.phone}</p>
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
                      ? "border-green-500 bg-green-100 hover:border-green-600"
                      : "border-border hover:border-primary/50"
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
                    onClick={() => slot.available && setSelectedSlot(slot.time)}
                    disabled={!slot.available}
                    className={`rounded-lg border-2 p-4 text-left transition-all ${
                      !slot.available
                        ? "cursor-not-allowed border-border bg-muted/50 opacity-50"
                        : selectedSlot === slot.time
                        ? "border-green-500 bg-green-100 hover:border-green-600"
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