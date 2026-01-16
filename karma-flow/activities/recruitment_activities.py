from temporalio import activity
from models.database import (
    SessionLocal,
    CandidateRecord,
    InterviewSchedule,
    StageProgress,
    rejection_logger,
)
from models.schemas import *
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os
from resume_parser.parser import get_resume_info
from datetime import datetime

SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")
SMTP_PORT = os.getenv("SMTP_PORT")
SMTP_SERVER = os.getenv("SMTP_SERVER")
SERVER_URL = os.getenv("SERVER_URL")

@activity.defn
async def parse_resume_activity(candidate_data: CandidateInitial) -> ResumeParsingResult:
    """Parse resume and extract relevant information"""
    activity.logger.info(f"Parsing resume for candidate {candidate_data.candidate_id}")
    parsed_data = get_resume_info(candidate_data.resume_file_path)
    isShorlisted = "indore" in parsed_data.location.lower() and parsed_data.is_final_year

    db = SessionLocal()
    try:
        candidate_record = CandidateRecord(
            candidate_id=candidate_data.candidate_id,
            name=parsed_data.name,
            email=parsed_data.email,
            phone=parsed_data.phone,
            resume_data=parsed_data.model_dump(),
            current_stage=WorkflowStage.RESUME_PARSING,
        )
        db.add(candidate_record)

        stage_progress = StageProgress(
            candidate_id=candidate_data.candidate_id,
            stage_name=WorkflowStage.RESUME_PARSING,
            status=StageStatus.PASSED,
            notes="Lives in indore and a final year student",
        )
        
        db.add(stage_progress)
        db.commit()
        activity.logger.info("Candiadate recorded successfully")
        
    except Exception as e:
        db.rollback()
        print(e)
        
    finally:
        db.close()

    return ResumeParsingResult(
        candidate_id=candidate_data.candidate_id,
        parsed_data=parsed_data.model_dump(),
        lives_in_indore_itesher=bool(isShorlisted),
        skills=["skills"],
        experience_years=1,
        education=["education"],
    )

@activity.defn
async def reject_candidate_activity(
    candidate_id: str, stage: str, reason: str
) -> bool:
    """Reject candidate and log the rejection"""
    activity.logger.info(
        f"Rejecting candidate {candidate_id} at stage {stage}: {reason}"
    )

    # delete from database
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
    except Exception as e:
        db.rollback()
    finally:
        db.close()

    # Log rejection to append-only file
    await rejection_logger.log_rejection(candidate_id, stage, reason)

    return True


@activity.defn
async def send_calendar_email_activity(
    candidate_id: str, email: str, name: str
) -> bool:
    """Send email with calendar link and laptop reminder"""
    activity.logger.info(f"Sending calendar email to {email}")

    body = f"""
    Dear {name},
    
    Congratulations! Your resume has been shortlisted.
    
    Please click the link below to schedule your interview:
    {SERVER_URL}/{candidate_id}
    
    Important: Please bring your laptop for the technical assessment.
    
    Best regards,
    HR Team
    """

    msg = MIMEMultipart()
    msg["From"] = SMTP_USER
    msg["To"] = email
    msg["Subject"] = "Shortlisted Candidate -"

    msg.attach(MIMEText(body, "plain"))

    with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as smtp:
        smtp.starttls()
        smtp.login(SMTP_USER, SMTP_PASSWORD)
        smtp.send_message(msg)

    # Update stage progress
    db = SessionLocal()
    try:
        stage_progress = StageProgress(
            candidate_id=candidate_id,
            stage_name=WorkflowStage.EMAIL_SCHEDULING,
            status=StageStatus.PASSED,
            notes="Calendar email sent successfully",
        )
        db.add(stage_progress)
        db.commit()
    finally:
        db.close()

    return True


@activity.defn
async def notify_hiring_manager_shortlisted(
    candidate_id: str, email: str, name: str
) -> bool:
    """Notify hiring manager about Shortlisted candidate"""
    activity.logger.info(f"Notifying hiring manager about candidate {candidate_id}")

    selected_date = datetime.now().strftime("%Y-%m-%d")
    selected_time = datetime.now().strftime("%H:%M:%S")
    db = SessionLocal()
    try:
        interview_schedule = db.query(InterviewSchedule).filter(
            InterviewSchedule.candidate_id == candidate_id
        ).first()

        if interview_schedule:
            selected_date = interview_schedule.selected_date
            selected_time = interview_schedule.selected_time
    finally:
        db.close()

    msg = MIMEMultipart()
    msg["From"] = SMTP_USER
    msg["To"] = "harshittiwari0312@gmail.com"  # HR's email
    msg["Subject"] = f"Shortlisted Candidate Notification — {name}"

    # --- Email body ---
    body = f"""
    Dear HR Team,

    We are pleased to inform you that the following candidate has been shortlisted for the next stage of the recruitment process:

    Name: {name}
    Email: {email}
    Scheduled Interview Date: {selected_date}
    Scheduled Interview Time: {selected_time}

    Please proceed with the necessary next steps, including scheduling the interview and verifying the required documents.

    Regards,
    Recruitment Automation System
    KarmaFlow
    """

    msg.attach(MIMEText(body, "plain"))

    # --- Send email ---
    with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as smtp:
        smtp.starttls()
        smtp.login(SMTP_USER, SMTP_PASSWORD)
        smtp.send_message(msg)

    notification_sent = True

    db = SessionLocal()
    try:
        candidate = db.query(CandidateRecord).filter(
            CandidateRecord.candidate_id == candidate_id
        ).first()

        if not candidate:
            raise ValueError(f"Candidate not found: {candidate_id}")

        candidate.status = "pending"
        candidate.current_stage = "SHORTLISTED"
        candidate.updated_at = datetime.now()

        db.commit()
        return notification_sent
    except Exception as e:
        db.rollback()
    finally:
        db.close()
    return False


@activity.defn
async def notify_hiring_manager_RSVP(
    candidate_id: str, email: str, name: str, phone_number: str
) -> bool:
    """Notify hiring manager about RSVP"""
    activity.logger.info(f"Notifying hiring manager about candidate {candidate_id} didn't accepted slot")

    msg = MIMEMultipart()
    msg["From"] = SMTP_USER
    msg["To"] = "tiwari11.harshit@gmail.com"
    msg["Subject"] = f"Shortlisted Candidate Not Accepted Time Slot — {name}"

    # --- Email body ---
    body = f"""
    Dear HR Team,

    We would like to inform you that the following candidate has not accepted the proposed interview time slot:

    Name: {name}
    Email: {email}
    Phone Number: {phone_number}

    Please reach out to the candidate to discuss alternative scheduling options and proceed with the necessary follow-up steps.

    Regards,
    Recruitment Automation System
    KarmaFlow
    """

    msg.attach(MIMEText(body, "plain"))

    # --- Send email ---
    with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as smtp:
        smtp.starttls()
        smtp.login(SMTP_USER, SMTP_PASSWORD)
        smtp.send_message(msg)

    notification_sent = True
    return notification_sent

@activity.defn
async def notify_hiring_manager_RSVP_Accepted(
    candidate_id: str, email: str, name: str, phone_number: str
) -> bool:
    """Notify hiring manager about RSVP"""
    activity.logger.info(f"Notifying hiring manager about candidate {candidate_id} didn't accepted slot")

    msg = MIMEMultipart()
    msg["From"] = SMTP_USER
    msg["To"] = "tiwari11.harshit@gmail.com"
    msg["Subject"] = f"Shortlisted Candidate Accepted Time Slot — {name}"

    # --- Email body ---
    body = f"""
    Dear HR Team,

    We would like to inform you that the following candidate has  accepted the proposed interview time slot:

    Name: {name}
    Email: {email}
    Phone Number: {phone_number}
    

    Please reach out to the candidate and remind a day before interview.

    Regards,
    Recruitment Automation System
    KarmaFlow
    """

    msg.attach(MIMEText(body, "plain"))

    # --- Send email ---
    with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as smtp:
        smtp.starttls()
        smtp.login(SMTP_USER, SMTP_PASSWORD)
        smtp.send_message(msg)

    notification_sent = True
    
    return notification_sent

@activity.defn
async def notify_hiring_manager_test_completed(
    candidate_id: str, email: str, name: str, phone_number: str
) -> bool:
    """Notify hiring manager about RSVP"""
    activity.logger.info(f"Notifying hiring manager about candidate {candidate_id} didn't accepted slot")

    msg = MIMEMultipart()
    msg["From"] = SMTP_USER
    msg["To"] = "tiwari11.harshit@gmail.com"
    msg["Subject"] = f"Test conducted  — {name}"

    # --- Email body ---
    body = f"""
    Dear HR Team,

    We would like to inform you that the following candidate have successfully cleared the offline test:

    Name: {name}
    Email: {email}
    Phone Number: {phone_number}

    Please reach out to the candidate for the hr round

    Regards,
    Recruitment Automation System
    KarmaFlow
    """

    msg.attach(MIMEText(body, "plain"))

    # --- Send email ---
    with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as smtp:
        smtp.starttls()
        smtp.login(SMTP_USER, SMTP_PASSWORD)
        smtp.send_message(msg)

    notification_sent = True

    return notification_sent

@activity.defn
async def initiate_hell_week_activity(candidate_id: str) -> bool:
    """Initiate hell week workflow for the candidate"""
    activity.logger.info(f"Initiating hell week for candidate {candidate_id}")

    # Update final status
    db = SessionLocal()
    try:
        candidate = (
            db.query(CandidateRecord)
            .filter(CandidateRecord.candidate_id == candidate_id)
            .first()
        )
        if candidate:
            candidate.status = "pending"
            candidate.current_stage = "HELL_WEEK"

        stage_progress = StageProgress(
            candidate_id=candidate_id,
            stage_name=WorkflowStage.HELL_WEEK,
            status=StageStatus.IN_PROGRESS,
            notes="Hell week initiated successfully",
            processed_by="System",
        )
        db.add(stage_progress)
        db.commit()
    finally:
        db.close()

    return True


@activity.defn
async def log_hr_decision_activity(
    candidate_id: str, decision: str, reason: str
) -> bool:
    """Log HR decision"""
    activity.logger.info(f"Logging HR decision for {candidate_id}: {decision}")

    db = SessionLocal()
    try:
        stage_progress = StageProgress(
            candidate_id=candidate_id,
            stage_name="hr_decision_logging",
            status=StageStatus.PASSED if decision == "accept" else StageStatus.FAILED,
            notes=f"HR Decision: {decision}. Reason: {reason}",
            processed_by="HR System",
        )
        db.add(stage_progress)
        db.commit()
    finally:
        db.close()

    return True


@activity.defn
async def notify_hell_week_completed(
    candidate_id: str, email: str, name: str, phone_number: str
) -> bool:
    """Notify candidate and HR about successful Hell Week completion and hiring"""
    activity.logger.info(f"Notifying candidate and HR about Hell Week completion for {candidate_id}")

    # --- Send email to candidate ---
    candidate_msg = MIMEMultipart()
    candidate_msg["From"] = SMTP_USER
    candidate_msg["To"] = email
    candidate_msg["Subject"] = f"Congratulations! You're Hired — {name}"

    candidate_body = f"""
    Dear {name},

    Congratulations! 🎉

    We are thrilled to inform you that you have successfully completed Hell Week and have been selected to join our team!

    Your dedication, skills, and performance throughout the recruitment process have been exceptional. We are excited to welcome you aboard.

    Our HR team will reach out to you shortly with the next steps, including:
    - Onboarding details
    - Offer letter
    - Start date and orientation schedule

    Once again, congratulations on this achievement!

    Best regards,
    Recruitment Team
    KarmaFlow
    """

    candidate_msg.attach(MIMEText(candidate_body, "plain"))

    # --- Send email to HR ---
    hr_msg = MIMEMultipart()
    hr_msg["From"] = SMTP_USER
    hr_msg["To"] = "tiwari11.harshit@gmail.com"
    hr_msg["Subject"] = f"Hell Week Completed - Candidate Hired Successfully — {name}"

    hr_body = f"""
    Dear HR Team,

    We are pleased to inform you that the following candidate has successfully completed Hell Week and has been hired:

    Name: {name}
    Email: {email}
    Phone Number: {phone_number}

    The candidate has demonstrated excellent performance and is ready to join the team.

    Please proceed with:
    - Preparing the offer letter
    - Scheduling onboarding
    - Initiating background verification (if applicable)

    Regards,
    Recruitment Automation System
    KarmaFlow
    """

    hr_msg.attach(MIMEText(hr_body, "plain"))

    # --- Send both emails ---
    try:
        with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as smtp:
            smtp.starttls()
            smtp.login(SMTP_USER, SMTP_PASSWORD)
            smtp.send_message(candidate_msg)
            smtp.send_message(hr_msg)

        # Update database
        db = SessionLocal()
        try:
            candidate = (
                db.query(CandidateRecord)
                .filter(CandidateRecord.candidate_id == candidate_id)
                .first()
            )
            if candidate:
                candidate.status = "hired"
                candidate.current_stage = "HIRED"
                candidate.updated_at = datetime.now()

            stage_progress = StageProgress(
                candidate_id=candidate_id,
                stage_name="HELL_WEEK_COMPLETED",
                status=StageStatus.PASSED,
                notes="Hell Week completed successfully. Candidate hired.",
                processed_by="System",
            )
            db.add(stage_progress)
            db.commit()
            activity.logger.info(f"Hell Week completion notifications sent successfully for {candidate_id}")
        except Exception as e:
            db.rollback()
            activity.logger.error(f"Database error: {e}")
        finally:
            db.close()

        return True

    except Exception as e:
        activity.logger.error(f"Failed to send Hell Week completion emails: {e}")
        return False
