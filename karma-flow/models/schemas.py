# models/schemas.py
from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any, List
from datetime import datetime
from enum import Enum

class StageStatus(str, Enum):
    PENDING = "pending"
    PASSED = "passed"
    FAILED = "failed"
    IN_PROGRESS = "in_progress"


class WorkflowStage(str, Enum):
    RESUME_PARSING = "resume_parsing"
    LOCATION_CHECK = "location_check"
    HR_ROUND = "hr_round"
    EMAIL_SCHEDULING = "email_scheduling"
    INTERVIEW_SCHEDULED = "interview_scheduled"
    RSVP_WAIT = "rsvp_wait"
    HR_CALL_CONDUCTED = "hr_call_conducted"       # interview call schedule accept/reject
    OFFICE_VERIFICATION = "office_verification"   # office reached or not
    TEST_STAGE = "test_stage"                     # Test pass/fail, hr round clear or not
    HELL_WEEK = "hell_week"                       # hell week work 
    ERROR = "error"                                 


class CandidateData(BaseModel):
    candidate_id: str
    name: str
    email: EmailStr
    phone: Optional[str] = None
    resume_file_path: str
    location: Optional[str] = None

    
class CandidateInitial(BaseModel):
    candidate_id: str
    resume_file_path: str


class ResumeParsingResult(BaseModel):
    candidate_id: str
    parsed_data: Dict[str, Any]
    lives_in_indore_itesher: bool
    skills: List[str]
    experience_years: float
    education: List[str]
    
    
class InterviewScheduleCreate(BaseModel):
    candidate_id : str
    candidate_name: str
    candidate_mail: str
    candidate_phone: str
    selected_date: str
    selected_time: str


class StageResult(BaseModel):
    stage: WorkflowStage
    status: StageStatus
    notes: Optional[str] = None
    processed_by: Optional[str] = None
    next_action: Optional[str] = None


class WorkflowState(BaseModel):
    candidate_id: str
    current_stage: WorkflowStage
    stage_results: Dict[str, StageResult] = {}
    rsvp_received: bool = False
    hr_round_passed: bool = False
    test_passed: bool = False
    office_verified: bool = False
    hell_week_ready: bool = False
    created_at: datetime
    last_updated: datetime
