from temporalio import workflow
from temporalio.common import RetryPolicy
from datetime import timedelta
from models.schemas import *
from models.database import (
    SessionLocal,
    CandidateRecord,
    StageProgress,
    rejection_logger,
)

# Import signals separately
from workflows.recruitment_signals import RecruitmentSignals

with workflow.unsafe.imports_passed_through():
    from activities.recruitment_activities import *
import asyncio

@workflow.defn
class RecruitmentWorkflow(RecruitmentSignals):
    def __init__(self):
        super().__init__()  # initialize signal states from parent
        self.state = None

    @workflow.run
    async def run(self, candidate_data: CandidateInitial) -> str:
        """
        Main recruitment workflow run logic
        """
        self.state = WorkflowState(
            candidate_id=candidate_data.candidate_id,
            current_stage=WorkflowStage.RESUME_PARSING,
            created_at=workflow.now(),
            last_updated=workflow.now(),
        )

        workflow.logger.info(
            f"Starting recruitment workflow for candidate {self.state.candidate_id}"
        )

        try:
            # ---------------- Stage 1: Resume Parsing ----------------
            resume_result = await workflow.execute_activity(
                activity=parse_resume_activity,
                args=[candidate_data],
                schedule_to_close_timeout=timedelta(minutes=5),
                retry_policy=RetryPolicy(maximum_attempts=1),
            )

            self.email = resume_result.parsed_data.get("email")
            self.name = resume_result.parsed_data.get("name")
            self.phone = resume_result.parsed_data.get("phone")
            self.state.current_stage = WorkflowStage.LOCATION_CHECK

            if not resume_result.lives_in_indore_itesher:
                await workflow.execute_activity(
                    activity=reject_candidate_activity,
                    args=[
                        self.state.candidate_id,
                        WorkflowStage.LOCATION_CHECK,
                        "Does not live in Indore or Fresher",
                    ],
                    schedule_to_close_timeout=timedelta(minutes=2),
                )
                return f"Candidate {self.state.candidate_id} rejected - Location requirements not met"

            # ---------------- Stage 2: Email Scheduling ----------------
            self.state.current_stage = WorkflowStage.EMAIL_SCHEDULING
            await workflow.execute_activity(
                activity=send_calendar_email_activity,
                args=[self.state.candidate_id, self.email, self.name],
                schedule_to_close_timeout=timedelta(minutes=3),
            )

            await workflow.execute_activity(
                activity=notify_hiring_manager_shortlisted,
                args=[self.state.candidate_id, self.email, self.name],
                schedule_to_close_timeout=timedelta(minutes=3),
            )

            # ---------------- Stage 3: Wait for RSVP ----------------
            self.state.current_stage = WorkflowStage.RSVP_WAIT
            workflow.logger.info(
                f"Waiting for RSVP from candidate {self.state.candidate_id}"
            )

            try:
                await asyncio.wait_for(
                    workflow.wait_condition(lambda: self.rsvp_received),
                    timeout=timedelta(hours=10).total_seconds(),
                )
            except asyncio.TimeoutError:
                await workflow.execute_activity(
                    activity=notify_hiring_manager_RSVP,
                    args=[self.state.candidate_id, self.email, self.name, self.phone],
                    schedule_to_close_timeout=timedelta(minutes=2),
                )

                try:
                    await asyncio.wait_for(
                        workflow.wait_condition(lambda: self.hr_accepted_post_rsvp),
                        timeout=timedelta(hours=24).total_seconds(),
                    )
                except asyncio.TimeoutError:
                    await workflow.execute_activity(
                        activity=reject_candidate_activity,
                        args=[
                            self.state.candidate_id,
                            WorkflowStage.RSVP_WAIT,
                            "RSVP timeout",
                        ],
                        schedule_to_close_timeout=timedelta(minutes=2),
                    )
                    return f"Candidate {self.state.candidate_id} rejected - No RSVP received"

            await workflow.execute_activity(
                activity=notify_hiring_manager_RSVP_Accepted,
                args=[
                    self.state.candidate_id,
                    self.email,
                    self.name,
                    self.phone,
                ],
                schedule_to_close_timeout=timedelta(minutes=3),
            )

            # ---------------- Stage 4: HR Call Conducted ----------------
            self.state.current_stage = WorkflowStage.HR_CALL_CONDUCTED
            await workflow.wait_condition(lambda: self.hr_call_conducted)

            # ---------------- Stage 5: Office Verification ----------------
            self.state.current_stage = WorkflowStage.OFFICE_VERIFICATION
            workflow.logger.info(
                f"Waiting for candidate {self.state.candidate_id} to reach office"
            )

            try:
                await asyncio.wait_for(
                    workflow.wait_condition(lambda: self.office_reached),
                    timeout=timedelta(hours=24).total_seconds(),
                )
            except asyncio.TimeoutError:
                await workflow.execute_activity(
                    activity=reject_candidate_activity,
                    args=[
                        self.state.candidate_id,
                        WorkflowStage.RSVP_WAIT,
                        "Rejected due to no response",
                    ],
                    schedule_to_close_timeout=timedelta(minutes=2),
                )
                return f"Candidate {self.state.candidate_id} rejected - No RSVP received"

            # ---------------- Stage 6: Test Stage ----------------
            try:
                await asyncio.wait_for(
                    workflow.wait_condition(lambda: self.test_conducted),
                    timeout=timedelta(weeks=1).total_seconds(),
                )
            except asyncio.TimeoutError:
                await workflow.execute_activity(
                    activity=reject_candidate_activity,
                    args=[
                        self.state.candidate_id,
                        WorkflowStage.TEST_STAGE,
                        "Test not conducted",
                    ],
                )
                return "Rejected at test stage"

            await workflow.execute_activity(
                activity=notify_hiring_manager_test_completed,
                args=[self.state.candidate_id, self.email, self.name, self.phone],
                schedule_to_close_timeout=timedelta(minutes=3),
            )

            # ---------------- Stage 7: HR Round ----------------
            try:
                await asyncio.wait_for(
                    workflow.wait_condition(lambda: self.hr_round_cleared),
                    timeout=timedelta(days=4).total_seconds(),
                )
            except asyncio.TimeoutError:
                await workflow.execute_activity(
                    activity=reject_candidate_activity,
                    args=[
                        self.state.candidate_id,
                        WorkflowStage.TEST_STAGE,
                        "HR Round not conducted",
                    ],
                )
                return "Rejected at hr round stage"

            # ---------------- Stage 8: Hell Week ----------------
            self.state.current_stage = WorkflowStage.HELL_WEEK
            await workflow.execute_activity(
                activity=initiate_hell_week_activity,
                args=[self.state.candidate_id],
                schedule_to_close_timeout=timedelta(minutes=2),
            )

            await workflow.sleep(timedelta(minutes=2)) # change weeks = 1

            await workflow.execute_activity(
                activity=notify_hell_week_completed,
                args=[self.state.candidate_id, self.email, self.name, self.phone],
                schedule_to_close_timeout=timedelta(minutes=3), 
            )

            return f"Candidate {self.state.candidate_id} successfully completed recruitment - Hell week initiated!"

        except Exception as e:
            workflow.logger.error(
                f"Workflow failed for candidate {self.state.candidate_id}: {str(e)}"
            )
            await workflow.execute_activity(
                activity=reject_candidate_activity,
                args=[
                    self.state.candidate_id,
                    WorkflowStage.ERROR,
                    "Workflow error",
                ],
                schedule_to_close_timeout=timedelta(minutes=2),
            )
