# main.py
from dotenv import load_dotenv
load_dotenv()
import asyncio
from temporalio.client import Client
from temporalio.worker import Worker
from workflows.recruitment_workflow import RecruitmentWorkflow
from activities.recruitment_activities import *
from models.database import create_tables
from models.schemas import CandidateInitial
import os
from uuid import uuid4
TEMPORAL_SERVER_URL = os.getenv("TEMPORAL_SERVER_URL")

async def run_worker():
    """Run the Temporal worker"""
    # Initialize database
    create_tables()

    # Connect to Temporal server
    client = await Client.connect(TEMPORAL_SERVER_URL)

    # Create worker
    worker = Worker(
        client,
        task_queue="recruitment-processing",
        workflows=[RecruitmentWorkflow],
        activities=[
            parse_resume_activity,
            reject_candidate_activity,
            send_calendar_email_activity,
            notify_hiring_manager_shortlisted,
            notify_hiring_manager_RSVP,
            notify_hiring_manager_RSVP_Accepted,
            notify_hiring_manager_test_completed,
            initiate_hell_week_activity,
            log_hr_decision_activity,
            notify_hell_week_completed,
        ],
    )

    print("Worker started. Waiting for workflows...")
    await worker.run()

async def start_recruitment_workflow(candidate_data: Dict):
    """Start a new recruitment workflow for a candidate"""
    client = await Client.connect(TEMPORAL_SERVER_URL)

    workflow_id = candidate_data.candidate_id

    handle = await client.start_workflow(
        workflow=RecruitmentWorkflow.run,
        args=[candidate_data],
        id=workflow_id,
        task_queue="recruitment-processing",
    )

    print(f"Started recruitment workflow for {candidate_data.candidate_id}")
    print(f"Workflow ID: {workflow_id}")

    return handle


async def send_signals_example():
    """Example of sending signals to recruitment workflow"""
    client = await Client.connect(TEMPORAL_SERVER_URL)

    workflow_id = "recruitment-CAND123"
    handle = client.get_workflow_handle(workflow_id)

    # Send RSVP signal
    await handle.signal(
        RecruitmentWorkflow.rsvp_received_signal,
        {"confirmed": True, "preferred_time": "10:00 AM"},
    )

    # Send HR decision signal
    await handle.signal(
        RecruitmentWorkflow.hr_decision_signal,
        "accept", 
        "Good communication skills and technical knowledge",
    )

    # Send office arrival signal
    await handle.signal(
        RecruitmentWorkflow.office_reached_signal,
        {"arrival_time": "09:30 AM", "documents_verified": True},
    )


# CLI Interface
if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1 and sys.argv[1] == "worker":
        # Run worker
        asyncio.run(run_worker())
    elif len(sys.argv) > 1 and sys.argv[1] == "start":
        # Start example workflow
        cand_id = str(uuid4())
        candidate = CandidateInitial(
            candidate_id=cand_id,
            resume_file_path="/home/vanshdubey/projects/karmaFlow/documents/resume_sanyam28s.pdf",
        )
        handle = asyncio.run(start_recruitment_workflow(candidate))
        print("Workflow started successfully!")
    else:
        print("Usage:")
        print("python main.py worker     # Run worker")
        print("python main.py start      # Start example workflow")
