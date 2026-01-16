from fastapi import APIRouter, File, UploadFile, Form
from pathlib import Path
from typing import Annotated, Dict
from uuid import uuid4
from models.schemas import CandidateInitial
import shutil
from fastapi.exceptions import HTTPException

router = APIRouter()

UPLOAD_DIR = Path("documents")
UPLOAD_DIR.mkdir(exist_ok=True)

@router.post("/start")
async def upload_resume(
    resume: Annotated[UploadFile, File()],
    name: Annotated[str, Form()],
    email: Annotated[str,Form()],
    phone: Annotated[str,Form()],
    notes: Annotated[str,Form()],
):
    try:
        if not resume:
            raise HTTPException(status_code=400, detail="No file provided")
        
        candidate_id = str(uuid4())
        
        file_extension = ""
        if resume.filename:
            file_extension = Path(resume.filename).suffix 
            
        resume_filename = f"{candidate_id}{file_extension}"
        resume_path = (UPLOAD_DIR / resume_filename).resolve()
        
        with open(resume_path, "wb") as buffer:
            shutil.copyfileobj(resume.file, buffer)
        
        candidate_info = CandidateInitial(
            candidate_id=candidate_id,
            resume_file_path=str(resume_path)
        )
        
        from workflow_client.client import start_recruitment_workflow
        handle = await start_recruitment_workflow(candidate_data=candidate_info)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to start workflow: {str(e)}")