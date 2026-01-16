# workflows/recruitment_signals.py
from temporalio import workflow
from datetime import datetime
from models.database import SessionLocal, CandidateRecord, StageProgress, rejection_logger
from models.schemas import WorkflowStage, StageStatus


class RecruitmentSignals:
    def __init__(self):
        self.rsvp_received = False
        self.hr_accepted_post_rsvp = False
        self.hr_round_cleared = False
        self.hr_call_conducted = False
        self.hr_decision_made = False
        self.hr_decision = None
        self.test_conducted = False
        self.office_reached = False
        self.email = None
        self.name = None
        self.phone = None
        self.state = None

    @workflow.signal
    async def hr_round_cleared_signal(self, payload: dict):
        """Handle HR round clearance"""
        workflow.logger.info(f"Payload received: {payload}")
        self.hr_round_cleared = True

    @workflow.signal
    async def rsvp_received_signal(self, rsvp_data: dict):
        """Handle RSVP confirmation"""
        workflow.logger.info(f"RSVP received: {rsvp_data}")
        self.rsvp_received = True
    
    @workflow.signal
    async def hr_round_conducted_signal(self, hr_round_data: dict):
        """Handle HR round result"""
        # if hr_round_data["passed"]:
        self.hr_call_conducted = True
        # else:
        #     await rejection_logger.log_rejection(
        #         hr_round_data["candidate_id"],
        #         "hr_round",
        #         hr_round_data.reason,
        #         "couldn't pass test",
        #     )
        #     self.hr_call_conducted = False

    @workflow.signal
    async def post_rspv_call_signal(self):
        """Handle post RSVP call confirmation"""
        self.hr_call_conducted = True

    @workflow.signal
    async def test_conducted_signal(self, test_data: dict):
        """Handle test stage result"""
        # if test_data["passed"]:
        self.test_conducted = True
        # else:
        #     await rejection_logger.log_rejection(
        #         test_data["candidate_id"],
        #         "test_stage",
        #         test_data["reason"],
        #         "couldn't pass test",
        #     )

    @workflow.signal
    async def office_reached_signal(self, arrival_data: dict):
        """Handle candidate arrival at office"""
        workflow.logger.info(f"Candidate reached office: {arrival_data}")
        self.office_reached = True
