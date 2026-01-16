import uvicorn
import socketio
import os
from uuid import uuid4
from fastapi import FastAPI, Depends, HTTPException, Body
from dotenv import load_dotenv
from temporalio.client import Client
from temporalio.service import RPCError
from models.schemas import CandidateInitial, WorkflowState, InterviewScheduleCreate 
from workflows.recruitment_workflow import RecruitmentWorkflow
from routes import workflow_route
from fastapi.middleware.cors import CORSMiddleware
from typing import List
from models.database import InterviewSchedule, SessionLocal, CandidateRecord
from fastapi.encoders import jsonable_encoder
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from models.database import InterviewSchedule, StageProgress 
from models.schemas import InterviewScheduleCreate, WorkflowStage, StageStatus  # Make sure this is also imported
from datetime import datetime
load_dotenv()

TEMPORAL_SERVER_URL = os.getenv("TEMPORAL_SERVER_URL")

async def get_temporal_client() -> Client:
    """FastAPI dependency to get a Temporal client."""
    client = await Client.connect(TEMPORAL_SERVER_URL)
    return client

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

sio = socketio.AsyncServer(cors_allowed_origins='*', async_mode='asgi')

socket_app = socketio.ASGIApp(sio, app)

app.include_router(
    router=workflow_route.router,
    prefix='/api/workflow'
)

@app.get("/")
def root():
    return {"message": "FastAPI + Socket.IO Server"}

@sio.on("connect")
async def connect(sid, environ):
    print(f"New Client Connected with ID: {sid}")

@sio.on("disconnect")
async def disconnect(sid):
    print(f"Client Disconnected: {sid}")
    
@app.post("/api/candidate", status_code=202)
async def create_candidate(
    candidate_data: CandidateInitial,
    client: Client = Depends(get_temporal_client),
):
    """
    Submits a new candidate and starts their recruitment workflow.
    """
    workflow_id = f"recruitment-{candidate_data.candidate_id}"
    
    try:
        await client.start_workflow(
            RecruitmentWorkflow.run,
            candidate_data,
            id=workflow_id,
            task_queue="recruitment-processing",
        )
        return {"workflow_id": workflow_id, "status": "Workflow started successfully"}
    except Exception as e:
        # This could catch errors like a duplicate workflow ID if a candidate is resubmitted
        raise HTTPException(status_code=400, detail=f"Failed to start workflow: {str(e)}")

@app.get("/api/workflows")
async def getCandidateData():
    db = SessionLocal()
    try:
        rows = (
            db.query(CandidateRecord, StageProgress)
            .outerjoin(
                StageProgress,
                CandidateRecord.candidate_id == StageProgress.candidate_id
            )
            .order_by(CandidateRecord.created_at.desc())
            .all()
        )

        if not rows:
            return {"message": "No Record Found"}

        candidates_map = {}

        for candidate, stage in rows:
            cid = candidate.candidate_id

            if cid not in candidates_map:
                candidates_map[cid] = {
                    "id": candidate.id,
                    "candidate_id": candidate.candidate_id,
                    "name": candidate.name,
                    "email": candidate.email,
                    "phone": candidate.phone,
                    "resume_data": candidate.resume_data,
                    "current_stage": candidate.current_stage,
                    "status": candidate.status,
                    "created_at": candidate.created_at,
                    "updated_at": candidate.updated_at,
                    "stages": []
                }

            if stage:
                candidates_map[cid]["stages"].append({
                    "stage_name": stage.stage_name,
                    "status": stage.status,
                    "notes": stage.notes,
                    "processed_at": stage.processed_at,
                    "processed_by": stage.processed_by
                })

        result = list(candidates_map.values())

        return {
            "Total": len(result),
            "candidates": result
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()


@app.get("/api/candidatelist")
async def getCandidateData():
    """Get Candidate Data"""
    
    db = SessionLocal()
    
    try:
        candidates = db.query(CandidateRecord).order_by(CandidateRecord.created_at.desc()).all()
        if not candidates:
            return {'message': 'No Record Found'}

        result = []
        for c in candidates:
            result.append({
                "id": c.id,
                "candidate_id": c.candidate_id,
                "name": c.name,
                "email": c.email,
                "phone": c.phone,
                "resume_data": c.resume_data,
                "current_stage": c.current_stage,
                "status": c.status,
                "created_at": c.created_at,
                "updated_at": c.updated_at
            })
        
        return {'Total':len(result),"candidates":result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail='Database error')
    
    finally:
        db.close()
        
# Dependency for DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/api/interviewSchedule/{candidate_id}")
async def interview_schedule(candidate_id: str, db: Session = Depends(get_db)):
    print("Received candidate_id:", candidate_id)
    try:
        candidate = db.query(CandidateRecord).filter(CandidateRecord.candidate_id == candidate_id).first()

        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found")

        return {
            # "message": "Candidate details fetched successfully",
            "candidate": {
                "candidate_id": candidate.candidate_id,
                "name": candidate.name,
                "email": candidate.email,
                "phone": candidate.phone,
            },
        }

    except SQLAlchemyError as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    
@app.post("/api/schedule-slot/{candidate_id}")
async def handleSubmit(
    candidate_id:str, schedule: InterviewScheduleCreate,
    # candidate_data: CandidateInitial,
    # client: Client = Depends(get_temporal_client),
    client: Client = Depends(get_temporal_client),
):
    workflow_id = schedule.candidate_id
    payload = {}
    db = SessionLocal()
    try:
        candidate = db.query(CandidateRecord).filter(
            CandidateRecord.candidate_id == candidate_id
        ).first()

        if candidate:
            candidate.status = "pending"
            candidate.current_stage = "INTERVIEW_SCHEDULED"
            candidate.updated_at = datetime.now()
        
        schedule_interview = InterviewSchedule(
            candidate_id=schedule.candidate_id,
            candidate_name=schedule.candidate_name,
            candidate_mail=schedule.candidate_mail,
            candidate_phone=schedule.candidate_phone,
            selected_date=schedule.selected_date,
            selected_time=schedule.selected_time,
        )
        print(schedule_interview)
        db.add(schedule_interview)
        db.commit()
        db.refresh(schedule_interview)

        # Add Stage Progress Entry
        stage_progress = StageProgress(
            candidate_id=candidate_id,
            stage_name=WorkflowStage.INTERVIEW_SCHEDULED,
            status=StageStatus.PASSED,
            notes="Interview scheduled successfully",
        )
        db.add(stage_progress)
        db.commit()

        try:
            handle = client.get_workflow_handle(workflow_id)
            await handle.signal(RecruitmentWorkflow.rsvp_received_signal, payload)
            return { "status": "RSVP signal sent successfully" }
        except RPCError as e:
        # Optionally inspect gRPC status
            status = getattr(e, "grpc_status", None)
            if status is not None:
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{workflow_id}' not found.")
            # fallback on message matching
            msg = str(e).lower()
            if "workflow not found" in msg or "not found" in msg:
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{workflow_id}' not found.")
            # otherwise internal error
            raise HTTPException(status_code=500, detail=f"Temporal RPC error: {str(e)}")
        
        return {
            'message':'details successfully DB me jaa chuki hai',
            'data': schedule_interview.id
        }
    
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        db.close()
    
# /api/signal/accept/${candidateId}
@app.post("/api/signal/hr-call-conducted/{candidate_id}")
async def hr_call_conducted(
    candidate_id: str,
    client: Client = Depends(get_temporal_client),
):
    """
    Signals the workflow that the candidate has accepted the interview invitation.
    """
    workflow_id = candidate_id
    db = SessionLocal()
    try:
        candidate = db.query(CandidateRecord).filter(
            CandidateRecord.candidate_id == candidate_id
        ).first()

        if candidate:
            candidate.status = "pending"
            candidate.current_stage = "HR_CALL_CONDUCTED"
            candidate.updated_at = datetime.now()

        stage_progress = StageProgress(
            candidate_id=candidate_id,
            stage_name=WorkflowStage.HR_CALL_CONDUCTED,
            status=StageStatus.PASSED,
            notes="HR call round conducted",
        )
        db.add(stage_progress)
        db.commit()
        try:
            handle = client.get_workflow_handle(workflow_id)
            await handle.signal(RecruitmentWorkflow.hr_round_conducted_signal, {
                "passed": True,
                "reason": "Can take from frontend",
                "candidate_id": candidate_id
            })
            return {"status": "Candidate acceptance signaled successfully"}
        except RPCError as e:
            # Optionally inspect gRPC status
            status = getattr(e, "grpc_status", None)
            if status is not None:
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{candidate_id}' not found.")
            # fallback on message matching
            msg = str(e).lower()
            if "workflow not found" in msg or "not found" in msg:
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{candidate_id}' not found.")
            # otherwise internal error
            raise HTTPException(status_code=500, detail=f"Temporal RPC error: {str(e)}")
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

@app.post("/api/signal/in-office/{candidate_id}")
async def in_office(
    candidate_id: str,
    client: Client = Depends(get_temporal_client),
):
    """
    Signals the workflow that the candidate has accepted the interview invitation.
    """
    workflow_id = candidate_id
    db = SessionLocal()
    try:
        candidate = db.query(CandidateRecord).filter(
            CandidateRecord.candidate_id == candidate_id
        ).first()

        if candidate:
            candidate.status = "pending"
            candidate.current_stage = "IN_OFFICE"
            candidate.updated_at = datetime.now()

        stage_progress = StageProgress(
            candidate_id=candidate_id,
            stage_name=WorkflowStage.OFFICE_VERIFICATION,
            status=StageStatus.PASSED,
            notes="In office verification completed",
        )
        db.add(stage_progress)
        db.commit()
        try:
            handle = client.get_workflow_handle(workflow_id)
            await handle.signal(RecruitmentWorkflow.office_reached_signal, {})
            return {"status": "Candidate acceptance signaled successfully"}
        except RPCError as e:
            # Optionally inspect gRPC status
            status = getattr(e, "grpc_status", None)
            if status is not None:
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{candidate_id}' not found.")
            # fallback on message matching
            msg = str(e).lower()
            if "workflow not found" in msg or "not found" in msg:
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{candidate_id}' not found.")
            # otherwise internal error
            raise HTTPException(status_code=500, detail=f"Temporal RPC error: {str(e)}")
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()


@app.post("/api/signal/test-passed/{candidate_id}")
async def in_office(
    candidate_id: str,
    client: Client = Depends(get_temporal_client),
):
    """
    Signals the workflow that the candidate has accepted the interview invitation.
    """
    workflow_id = candidate_id
    db = SessionLocal()
    try:
        candidate = db.query(CandidateRecord).filter(
            CandidateRecord.candidate_id == candidate_id
        ).first()

        if candidate:
            candidate.status = "pending"
            candidate.current_stage = "TEST_PASSED"
            candidate.updated_at = datetime.now()

        stage_progress = StageProgress(
            candidate_id=candidate_id,
            stage_name=WorkflowStage.TEST_STAGE,
            status=StageStatus.PASSED,
            notes="In test stage verification completed",
        )
        db.add(stage_progress)
        db.commit()
        try:
            handle = client.get_workflow_handle(workflow_id)
            await handle.signal(RecruitmentWorkflow.test_conducted_signal, {
                "passed": True,
                "reason": "Test passed successfully",
                "candidate_id": candidate_id
            })
            return {"status": "Candidate acceptance signaled successfully"}
        except RPCError as e:
            # Optionally inspect gRPC status
            status = getattr(e, "grpc_status", None)
            if status is not None:
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{candidate_id}' not found.")
            # fallback on message matching
            msg = str(e).lower()
            if "workflow not found" in msg or "not found" in msg:
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{candidate_id}' not found.")
            # otherwise internal error
            raise HTTPException(status_code=500, detail=f"Temporal RPC error: {str(e)}")
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

@app.post("/api/signal/hr-round-passed/{candidate_id}")
async def in_office(
    candidate_id: str,
    client: Client = Depends(get_temporal_client),
):
    """
    Signals the workflow that the candidate has accepted the interview invitation.
    """
    workflow_id = candidate_id
    db = SessionLocal()
    try:
        candidate = db.query(CandidateRecord).filter(
            CandidateRecord.candidate_id == candidate_id
        ).first()

        if candidate:
            candidate.status = "pending"
            candidate.current_stage = "HR_ROUND"
            candidate.updated_at = datetime.now()

        stage_progress = StageProgress(
            candidate_id=candidate_id,
            stage_name=WorkflowStage.HR_ROUND,
            status=StageStatus.PASSED,
            notes="HR Round completed",
        )
        db.add(stage_progress)
        db.commit()
        try:
            handle = client.get_workflow_handle(workflow_id)
            await handle.signal(RecruitmentWorkflow.hr_round_cleared_signal, {
                "passed": True,
                "reason": "HR round passed successfully",
                "candidate_id": candidate_id
            })
            return {"status": "Candidate acceptance signaled successfully"}
        except RPCError as e:
            # Optionally inspect gRPC status
            status = getattr(e, "grpc_status", None)
            if status is not None:
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{candidate_id}' not found.")
            # fallback on message matching
            msg = str(e).lower()
            if "workflow not found" in msg or "not found" in msg:
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{candidate_id}' not found.")
            # otherwise internal error
            raise HTTPException(status_code=500, detail=f"Temporal RPC error: {str(e)}")
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

@app.get("/api/candidate/{candidate_id}/status", response_model=WorkflowState)
async def get_candidate_status(
    candidate_id: str,
    client: Client = Depends(get_temporal_client),
):
    """
    Retrieves the current state of a candidate's recruitment workflow.
    """
    workflow_id = f"recruitment-{candidate_id}"
    try:
        handle = client.get_workflow_handle(workflow_id)
        
        # Assumes your workflow has a query method named 'get_workflow_state'
        # @workflow.query
        # def get_workflow_state(self) -> WorkflowState:
        #     return self.state
        
        state = await handle.query(RecruitmentWorkflow.get_workflow_state)
        return state
    except RPCError as e:
        # Optionally inspect gRPC status
        status = getattr(e, "grpc_status", None)
        if status is not None and status.code.name == "NOT_FOUND":
            raise HTTPException(status_code=404,
                                detail=f"Workflow for candidate '{candidate_id}' not found.")
        # fallback on message matching
        
        msg = str(e).lower()
        if "workflow not found" in msg or "not found" in msg:
            raise HTTPException(status_code=404,
                                detail=f"Workflow for candidate '{candidate_id}' not found.")
        # otherwise internal error
        raise HTTPException(status_code=500, detail=f"Temporal RPC error: {str(e)}")
    except Exception as e:
        # This catches if the query method doesn't exist or other issues
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/webhook/cal")
async def cal_webhook(
    # Note: You should create a Pydantic model for the Cal.com payload
    payload: dict, 
    client: Client = Depends(get_temporal_client),
):
    """
    Webhook endpoint to receive booking confirmations from Cal.com.
    """
    # IMPORTANT: You must get the workflow_id from the Cal.com payload.
    # Configure your Cal.com link to include it, e.g., in metadata or as a query parameter.
    # https://cal.com/your-link?workflowId=recruitment-some-uuid
    
    workflow_id = payload.get("payload", {}).get("metadata", {}).get("workflowId")
    if not workflow_id:
        raise HTTPException(status_code=400, detail="workflowId not found in Cal.com webhook payload")
    
    if payload.get("triggerEvent") == "BOOKING_CREATED":
        try:
            handle = client.get_workflow_handle(workflow_id)
            await handle.signal(RecruitmentWorkflow.rsvp_received_signal, payload)
            return {"status": "RSVP signal sent successfully"}
        except RPCError as e:
        # Optionally inspect gRPC status
            status = getattr(e, "grpc_status", None)
            if status is not None and status.code.name == "NOT_FOUND":
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{workflow_id}' not found.")
            # fallback on message matching
            msg = str(e).lower()
            if "workflow not found" in msg or "not found" in msg:
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{workflow_id}' not found.")
            # otherwise internal error
            raise HTTPException(status_code=500, detail=f"Temporal RPC error: {str(e)}")
    
    return {"status": "Event not handled"}


@app.post("/api/signal/hr-decision/{candidate_id}")
async def signal_hr_decision(
    candidate_id: str,
    decision: str = Body(..., embed=True, description="'accept' or 'reject'"),
    notes: str = Body(..., embed=True, description="Feedback or notes from the HR round"),
    client: Client = Depends(get_temporal_client),
):
    """
    Allows an HR user to manually signal the outcome of the interview round.
    """
    workflow_id = candidate_id
    try:
        handle = client.get_workflow_handle(workflow_id)
        await handle.signal(RecruitmentWorkflow.hr_decision_signal, decision, notes)
        return {"status": "HR decision signaled successfully"}
    except RPCError as e:
        # Optionally inspect gRPC status
        status = getattr(e, "grpc_status", None)
        if status is not None and status.code.name == "NOT_FOUND":
            raise HTTPException(status_code=404,
                                detail=f"Workflow for candidate '{candidate_id}' not found.")
        # fallback on message matching
        msg = str(e).lower()
        if "workflow not found" in msg or "not found" in msg:
            raise HTTPException(status_code=404,
                                detail=f"Workflow for candidate '{candidate_id}' not found.")
        # otherwise internal error
        raise HTTPException(status_code=500, detail=f"Temporal RPC error: {str(e)}")

@app.post("/api/signal/reject/{candidate_id}")
async def terminate_workflow(
    candidate_id: str,
    reason: str = Body("Manually terminated by admin", embed=True),
    client: Client = Depends(get_temporal_client),
):
    """
    Terminates a Temporal workflow immediately.
    """
    workflow_id = candidate_id
    db = SessionLocal()
    try:
        candidate = db.query(CandidateRecord).filter(
            CandidateRecord.candidate_id == candidate_id
        ).first()

        if candidate:
            candidate.status = "rejected"
            candidate.current_stage = "REJECTED"
            candidate.updated_at = datetime.now()
        db.commit()
        try:
            handle = client.get_workflow_handle(workflow_id)
            await handle.terminate(reason=reason)
            return {
                "workflow_id": workflow_id,
                "status": "terminated",
                "reason": reason,
            }

        except RPCError as e:
            # Optionally inspect gRPC status
            status = getattr(e, "grpc_status", None)
            if status is not None and status.code.name == "NOT_FOUND":
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{candidate_id}' not found.")
            # fallback on message matching
            msg = str(e).lower()
            if "workflow not found" in msg or "not found" in msg:
                raise HTTPException(status_code=404,
                                    detail=f"Workflow for candidate '{candidate_id}' not found.")
            # otherwise internal error
            raise HTTPException(status_code=500, detail=f"Temporal RPC error: {str(e)}")
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

@app.get("/api/interview-slot/{candidate_id}")
async def handleSubmit(
    candidate_id:str
):
    db = SessionLocal()
    try:
        interview_slot = db.query(InterviewSchedule).filter(
            InterviewSchedule.candidate_id == candidate_id
        ).first()

        if interview_slot:
            return {
                'message':'Interview slot fetched successfully',
                'data': {
                    "candidate_id": interview_slot.candidate_id,
                    "candidate_name": interview_slot.candidate_name,
                    "candidate_mail": interview_slot.candidate_mail,
                    "candidate_phone": interview_slot.candidate_phone,
                    "selected_date": interview_slot.selected_date,
                    "selected_time": interview_slot.selected_time,
                }
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

if __name__ == "__main__":
    # uvicorn.run("server:socket_app", host="0.0.0.0", port=7777, reload=True)
    uvicorn.run("server:app", host="0.0.0.0", port=7777, reload=True)