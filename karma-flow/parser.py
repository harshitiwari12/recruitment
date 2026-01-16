from langchain_community.document_loaders import PyPDFLoader

def extract_resume_text(file_path: str):
    loader = PyPDFLoader(file_path=file_path)
    documents = loader.load()
    return documents[0].page_content