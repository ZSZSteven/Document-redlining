from pydantic import BaseModel, EmailStr
from typing import Optional, List
from enum import Enum


class LLMProvider(str, Enum):
    OPENAI = "openai"
    ANTHROPIC = "anthropic"


class User(BaseModel):
    email: EmailStr
    name: str
    picture: Optional[str] = None


class TokenData(BaseModel):
    email: Optional[str] = None


class Token(BaseModel):
    access_token: str
    token_type: str


class GoogleAuthRequest(BaseModel):
    code: str


class LLMConfig(BaseModel):
    provider: LLMProvider
    api_key: str
    model: Optional[str] = None


class DocumentReviewRequest(BaseModel):
    document_text: str
    prompt: str
    llm_config: LLMConfig


class Change(BaseModel):
    type: str  # "insert", "delete", "replace"
    original_text: Optional[str] = None
    new_text: Optional[str] = None
    position: int
    length: Optional[int] = None


class ReviewResult(BaseModel):
    original_text: str
    reviewed_text: str
    changes: List[Change]
    summary: str


class DocumentUploadResponse(BaseModel):
    filename: str
    content: str
    file_type: str


class SaveDocumentRequest(BaseModel):
    content: str
    filename: str
    format: str  # "docx" or "pdf"
