// export async function scheduleSlot(candidateId:string, candidateName:string, mail:string, phone:string, selectedDate: string, selectedSlot:string): Promise<null> {
//   //const SERVER_URL = import.meta.env.VITE_SERVER_URL; 
//   // Example backend: http://localhost:8000/api/candidate/:id

import { SERVER_URL } from "@/config";

//   try {
//     const res = await fetch(`http://localhost:7777/api/handleSubmit/${candidateId}`, {
//       method: "POST",
//       headers: {
//         'Content-Type':'application/json'
//       },
//       body: {
//         candidate_id:candidateId,
//         candidate_name:candidateName,
//         candidate_mail:mail,
//         candidate_phone:phone,
//         selected_date: selectedDate,
//         selected_slot: selectedSlot
//       }
//     });

//     if (!res.ok) {
//       throw new Error(`Failed to fetch candidate: ${res.status}`);
//     }
//     const data = await res.json();
//     return data;
//   } catch (err) {
//     console.error("Error fetching candidate:", err);
//     return null;
//   }
// }
export async function scheduleSlot(
  candidateId: string, 
  candidateName: string, 
  mail: string, 
  phone: string, 
  selectedDate: string, 
  selectedTime: string
): Promise<any> {
  try {
    const res = await fetch(`${SERVER_URL}/api/schedule-slot/${candidateId}`, {
      method: "POST",
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({  
        candidate_id: candidateId,
        candidate_name: candidateName,
        candidate_mail: mail,
        candidate_phone: phone,
        selected_date: selectedDate,
        selected_time: selectedTime // Note: your backend expects "selected_time" not "selected_slot"
      })
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error('Error response:', errorText);
      throw new Error(`Failed to schedule slot: ${res.status}`);
    }
    
    const data = await res.json();
    return data;
  } catch (err) {
    console.error("Error scheduling slot:", err);
    throw err; // Re-throw instead of returning null so errors can be handled
  }
}

export async function getInterviewSlotByCandidateId(candidateId:string):Promise<any> {
  try {
    const res = await fetch(`${SERVER_URL}/api/interview-slot/${candidateId}`, {
      method: "GET"
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error('Error response:', errorText);
      throw new Error(`Failed to schedule slot: ${res.status}`);
    }
    
    const data = await res.json();
    if(data.data) {
      return data.data;
    }
    return data;
  } catch (err) {
    console.error("Error scheduling slot:", err);
    throw err; // Re-throw instead of returning null so errors can be handled
  }
}