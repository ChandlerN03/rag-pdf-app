import io
from typing import List, Dict
from pypdf import PdfReader

def extract_text_from_pdf(file_bytes: bytes) -> List[Dict]:
    reader = PdfReader(io.BytesIO(file_bytes))
    pages = []
    for i, page in enumerate(reader.pages):
        text = page.extract_text() or ""
        pages.append({"page_num": i + 1, "text": text})
    return pages

def chunk_text(pages: List[Dict], chunk_size: int = 800, chunk_overlap: int = 200) -> List[Dict]:
    chunks = []
    for page in pages:
        txt = page["text"].strip()
        if not txt:
            continue
        start = 0
        while start < len(txt):
            end = start + chunk_size
            chunk = txt[start:end]
            chunks.append({
                "page_num": page["page_num"],
                "chunk_text": chunk
            })
            start += chunk_size - chunk_overlap
    return chunks
