from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uuid

from pdf_utils import extract_text_from_pdf, chunk_text
from rag_logic import index_pdf_chunks, answer_question

app = FastAPI()

@app.get("/health")
def health():
    return{"status":"running"}

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QuestionRequest(BaseModel):
    doc_id: str
    question: str

class AnswerResponse(BaseModel):
    answer: str
    sources: list[int]

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Please upload a PDF")

    file_bytes = await file.read()
    pages = extract_text_from_pdf(file_bytes)
    chunks = chunk_text(pages)

    if not chunks:
        raise HTTPException(status_code=400, detail="No text found inside PDF")

    doc_id = str(uuid.uuid4())
    index_pdf_chunks(doc_id, chunks)

    return {"doc_id": doc_id, "chunks_indexed": len(chunks)}

@app.post("/ask", response_model=AnswerResponse)
async def ask_question(req: QuestionRequest):
    result = answer_question(req.doc_id, req.question)
    return result

@app.get("/health")
async def health():
    return {"status": "running"}
