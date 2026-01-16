"https://docs.google.com/document/d/17luyzAcsAC_KV2X9pMjDVae11ZJJoQJ2fJ7pK36p7Ho/edit?usp=sharing"
from dotenv import load_dotenv
load_dotenv()
from pydantic import BaseModel, Field
from model import model
from parser import extract_resume_text


class ResumeInfo(BaseModel):
    name: str = Field(..., description="Full name of the candidate")
    email: str = Field(..., description="Email address of the candidate")
    phone: str = Field(..., description="Phone number of the candidate")
    location: str = Field(..., description="Current city or location of the candidate")
    is_final_year: bool = Field(..., description="True if the candidate is in their final year of college, else False")


resume_text = extract_resume_text("documents/vanshdubeyresume.pdf")
    
chain = model.with_structured_output(ResumeInfo)

prompt = f"""
You are a resume analysis assistant. Extract the following details:
- Candidate's full name
- Email address
- Phone number
- Current city i only need the city nothing else
- Whether the candidate is in their final year of college (True/False). 
  IMPORTANT: Always refer to latest education section dates and check the course details and then calculate their if he/she in final year of college .
  Look for year in format 2022-26 if passing in 2026 then he/she is in 4th year this is only for btech
- Use this resume text for analysis:

{resume_text}
"""

# Invoke the model
resume_info = chain.invoke(prompt)

print(resume_info)