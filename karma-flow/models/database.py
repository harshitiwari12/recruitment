from sqlalchemy import create_engine, Column, Integer, String, DateTime, Boolean, Text, JSON, func
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import aiofiles
import json
import os
from sqlalchemy_utils import database_exists, create_database
# from sqlalchemy_utils import Date, Time

POSTGRES_DB_PASSWORD=os.getenv("POSTGRES_DB_PASSWORD")
POSTGRES_USER=os.getenv("POSTGRES_USER")
POSTGRES_DB=os.getenv("POSTGRES_DB")
DATABASE_URL=os.getenv("DATABASE_URL")

Base = declarative_base()

class CandidateRecord(Base):
    __tablename__ = 'candidates'
    
    id = Column(Integer, primary_key=True)
    candidate_id = Column(String(50), unique=True, nullable=False)
    name = Column(String(100), nullable=False)
    email = Column(String(100), nullable=False)
    phone = Column(String(20))
    resume_data = Column(JSON)
    current_stage = Column(String(50), default='resume_parsing')
    status = Column(String(20), default='active')
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())


class StageProgress(Base):
    __tablename__ = 'stage_progress'
    id = Column(Integer, primary_key=True)
    candidate_id = Column(String(50), nullable=False)
    stage_name = Column(String(50), nullable=False)
    status = Column(String(20))
    notes = Column(Text)
    processed_at = Column(DateTime, default=func.now())
    processed_by = Column(String(100))

class InterviewSchedule(Base):
    __tablename__ = 'interview_schedule'
    id = Column(Integer, primary_key=True)
    candidate_id = Column(String(50), nullable=False)
    candidate_name = Column(String(50), nullable = False)
    candidate_mail = Column(String(50), nullable = False)
    candidate_phone = Column(String(20), nullable = False)
    selected_date = Column(String(30), nullable=False)
    selected_time = Column(String(30), nullable=False)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def create_tables():
    if not database_exists(engine.url):
        create_database(engine.url)
    Base.metadata.create_all(bind=engine)

class RejectionLogger:
    def __init__(self, log_file_path="./logs/rejections.jsonl"):
        self.log_file_path = log_file_path
        os.makedirs(os.path.dirname(log_file_path), exist_ok=True)
    
    async def log_rejection(self, candidate_id: str, stage: str, reason: str, details: dict = None):
        rejection_entry = {
            "candidate_id": candidate_id,
            "stage": stage,
            "reason": reason,
            "timestamp": datetime.now().isoformat(),
            "workflow_id": details.get("workflow_id") if details else None
        }
        
        async with aiofiles.open(self.log_file_path, 'a') as f:
            await f.write(json.dumps(rejection_entry) + '\n')
    
    async def search_rejections(self, candidate_id: str = None, stage: str = None):
        results = []
        if not os.path.exists(self.log_file_path):
            return results
            
        async with aiofiles.open(self.log_file_path, 'r') as f:
            async for line in f:
                if line.strip():
                    entry = json.loads(line.strip())
                    if candidate_id and entry.get('candidate_id') != candidate_id:
                        continue
                    if stage and entry.get('stage') != stage:
                        continue
                    results.append(entry)
        return results

rejection_logger = RejectionLogger()
