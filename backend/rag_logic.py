import os
import uuid
from typing import List, Dict

import lancedb
from sentence_transformers import SentenceTransformer
from groq import Groq

from dotenv import load_dotenv
load_dotenv()

# Embedding model
embedder = SentenceTransformer("all-MiniLM-L6-v2")

# LanceDB setup
DB_PATH = "./lancedb_data"
db = lancedb.connect(DB_PATH)

if "pdf_chunks" not in db.table_names():
    dummy_vec = [0.0] * embedder.get_sentence_embedding_dimension()
    tbl = db.create_table(
        "pdf_chunks",
        data=[{
            "id": "dummy",
            "doc_id": "dummy",
            "page_num": 0,
            "chunk_text": "",
            "vector": dummy_vec,
        }],
        mode="overwrite",
    )
    tbl.delete("id == 'dummy'")

table = db.open_table("pdf_chunks")

# --- Replace OpenAI client with Groq client ---
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

def embed_texts(texts: List[str]) -> List[List[float]]:
    vectors = embedder.encode(texts, convert_to_numpy=True)
    return vectors.tolist()


def index_pdf_chunks(doc_id: str, chunks: List[Dict]):
    texts = [c["chunk_text"] for c in chunks]
    vectors = embed_texts(texts)
    rows = []
    for c, v in zip(chunks, vectors):
        rows.append({
            "id": str(uuid.uuid4()),
            "doc_id": doc_id,
            "page_num": c["page_num"],
            "chunk_text": c["chunk_text"],
            "vector": v,
        })
    table.add(rows)

def search_relevant_chunks(doc_id: str, question: str, k: int = 5) -> List[Dict]:
    q_vec = embed_texts([question])[0]

    query = (
        table.search(q_vec)
        .where(f"doc_id == '{doc_id}'")
        .limit(k)
    )

    results = query.to_arrow().to_pydict()

    chunks = []
    n = len(results["id"])
    for i in range(n):
        chunks.append({
            "id": results["id"][i],
            "doc_id": results["doc_id"][i],
            "page_num": results["page_num"][i],
            "chunk_text": results["chunk_text"][i],
        })
    return chunks

def build_prompt(question: str, chunks: List[Dict]) -> str:
    context_parts = []
    for c in chunks:
        context_parts.append(
            f"[Page {c['page_num']}]\n{c['chunk_text']}\n"
        )
    context = "\n\n---\n\n".join(context_parts)
    prompt = f"""
You are a helpful assistant answering questions based ONLY on the PDF content below.

PDF EXCERPTS:
{context}

RULES:
- Answer using only this content.
- If you cannot find the answer, say "I couldn't find that in the PDF."
- Mention page numbers if helpful.

QUESTION: {question}
"""
    return prompt.strip()

def answer_question(doc_id: str, question: str) -> Dict:
    chunks = search_relevant_chunks(doc_id, question)
    if not chunks:
        return {
            "answer": "I couldn't find anything related to that in the PDF.",
            "sources": [],
        }

    prompt = build_prompt(question, chunks)

    # --- Groq Chat Completion ---
    completion = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": "You are a PDF question-answering assistant."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.1,
    )

    answer = completion.choices[0].message["content"]
    sources = sorted({c["page_num"] for c in chunks})

    return {"answer": answer, "sources": sources}
