import io
from typing import Tuple
from docx import Document
from docx.shared import Inches
import pdfplumber
from PyPDF2 import PdfReader
from fastapi import UploadFile, HTTPException


async def extract_text_from_pdf(file: UploadFile) -> str:
    """Extract text from a PDF file."""
    try:
        content = await file.read()
        pdf_file = io.BytesIO(content)

        text_parts = []

        # Try pdfplumber first for better text extraction
        try:
            with pdfplumber.open(pdf_file) as pdf:
                for page in pdf.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text_parts.append(page_text)
        except Exception:
            # Fall back to PyPDF2
            pdf_file.seek(0)
            reader = PdfReader(pdf_file)
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text_parts.append(page_text)

        return "\n\n".join(text_parts)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error processing PDF: {str(e)}")


async def extract_text_from_docx(file: UploadFile) -> str:
    """Extract text from a DOCX file."""
    try:
        content = await file.read()
        docx_file = io.BytesIO(content)
        doc = Document(docx_file)

        text_parts = []
        for paragraph in doc.paragraphs:
            if paragraph.text.strip():
                text_parts.append(paragraph.text)

        # Also extract text from tables
        for table in doc.tables:
            for row in table.rows:
                row_text = []
                for cell in row.cells:
                    if cell.text.strip():
                        row_text.append(cell.text.strip())
                if row_text:
                    text_parts.append(" | ".join(row_text))

        return "\n\n".join(text_parts)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error processing DOCX: {str(e)}")


async def process_document(file: UploadFile) -> Tuple[str, str]:
    """Process an uploaded document and return its text content and file type."""
    filename = file.filename.lower()

    if filename.endswith(".pdf"):
        text = await extract_text_from_pdf(file)
        return text, "pdf"
    elif filename.endswith(".docx"):
        text = await extract_text_from_docx(file)
        return text, "docx"
    else:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a PDF or DOCX file.",
        )


def create_docx_from_text(text: str) -> io.BytesIO:
    """Create a DOCX file from text content."""
    doc = Document()

    # Split text into paragraphs and add them
    paragraphs = text.split("\n")
    for para_text in paragraphs:
        if para_text.strip():
            doc.add_paragraph(para_text)

    # Save to BytesIO
    docx_buffer = io.BytesIO()
    doc.save(docx_buffer)
    docx_buffer.seek(0)
    return docx_buffer
