import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import InterviewScheduling from './pages/interviewScheduling.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path = "/:candidateId" element = {<InterviewScheduling/>}/>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
