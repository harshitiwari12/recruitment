from dotenv import load_dotenv
load_dotenv()
import asyncio
from temporalio.client import Client
from temporalio.worker import Worker
from workflows.recruitment_workflow import RecruitmentWorkflow
from activities.recruitment_activities import *
from models.database import create_tables
import os

TEMPORAL_SERVER_URL = os.getenv("TEMPORAL_SERVER_URL")


async def run_worker():
    """Run the Temporal worker"""
    create_tables()
    client = await Client.connect(TEMPORAL_SERVER_URL)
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
    
if __name__ == "__main__":
    asyncio.run(run_worker())