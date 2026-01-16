import asyncio
import os
from dotenv import load_dotenv
from temporalio.client import Client
from temporalio.worker import Worker
import sys
# Load environment variables
load_dotenv()

project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Add the project root to the Python path
sys.path.insert(0, project_root)
# Import your workflows and activities
# from workflows.recruitment_workflow import RecruitmentWorkflow
from workflows.recruitment_workflow import RecruitmentWorkflow
from activities.recruitment_activities import *
# from activities.recruitment_activities import (
#     parse_resume_activity,
#     reject_candidate_activity,
#     send_calendar_email_activity,
#     notify_hiring_manager_activity,
#     conduct_online_hr_round_activity,
#     update_hiring_manager_activity,
#     conduct_test_activity,
#     office_entry_verification_activity,
#     initiate_hell_week_activity,
#     send_rejection_email_activity,
#     log_hr_decision_activity,
# )
# from models.database import create_tables
from models.database import create_tables


TEMPORAL_SERVER_URL = os.getenv("TEMPORAL_SERVER_URL")

async def main():
    """Run the Temporal worker"""
    # Initialize database tables (can be done here or in a separate script)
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
            notify_hell_week_completed
        ],
    )

    print("Worker started. Waiting for workflows...")
    await worker.run()

if __name__ == "__main__":
    asyncio.run(main())