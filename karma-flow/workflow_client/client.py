from workflows.recruitment_workflow import RecruitmentWorkflow
from temporalio.client import Client
import os
from typing import Dict

TEMPORAL_SERVER_URL = os.getenv("TEMPORAL_SERVER_URL")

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