from pydantic import BaseModel, Field
from resume_parser.model import model
# from resume_parser.parser import extract_resume_text
from langchain_community.document_loaders import PyPDFLoader

def extract_resume_text(file_path: str):
    loader = PyPDFLoader(file_path=file_path)
    documents = loader.load()
    return documents[0].page_content

class ResumeInfo(BaseModel):
    name: str = Field(..., description="Full name of the candidate")
    email: str = Field(..., description="Email address of the candidate")
    phone: str = Field(..., description="Phone number of the candidate")
    location: str = Field(..., description="Current city or location of the candidate")
    is_final_year: bool = Field(..., description="True if the candidate is in their final year of college, else False")

def get_resume_info(resume_path: str):  
  resume_text = extract_resume_text(resume_path)
  chain = model.with_structured_output(ResumeInfo)
  prompt = f"""
  You are a resume analysis assistant. Extract the following details:
  - Candidate's full name
  - Email address
  - Phone number
  - Current city i only need the city nothing else city should be from the latest information like if you have city from 2022 2025 2020 choose 2025's
  - Whether the candidate is in their final year of college (True/False). 
    IMPORTANT: Always refer to latest education section dates and check the course details and then calculate their if he/she in final year of college .
    Look for year in format 2022-26 if passing in 2026 then he/she is in 4th year this is only for btech
  - Use this resume text for analysis:
  {resume_text}
  """
  resume_info = chain.invoke(prompt)
  return resume_info