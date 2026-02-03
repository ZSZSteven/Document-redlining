from fastapi import FastAPI, UploadFile, File, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, RedirectResponse
from datetime import timedelta
import urllib.parse

from .config import settings
from .models import (
    DocumentReviewRequest,
    ReviewResult,
    DocumentUploadResponse,
    SaveDocumentRequest,
    Token,
    GoogleAuthRequest,
)
from .auth import (
    create_access_token,
    get_current_user,
    get_google_user_info,
    exchange_google_code,
    TokenData,
)
from .document_processor import process_document, create_docx_from_text
from .llm_service import review_document

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered document review platform with redlining capabilities",
    version="1.0.0",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        settings.FRONTEND_URL,
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """Root endpoint."""
    return {"message": "Document Redlining API", "version": "1.0.0"}


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# ============== Authentication Routes ==============


@app.get("/api/auth/google/login")
async def google_login():
    """Redirect to Google OAuth login page."""
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=500,
            detail="Google OAuth not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.",
        )

    google_auth_url = "https://accounts.google.com/o/oauth2/v2/auth"
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "offline",
        "prompt": "consent",
    }
    url = f"{google_auth_url}?{urllib.parse.urlencode(params)}"
    return RedirectResponse(url=url)


@app.get("/api/auth/google/callback")
async def google_callback(code: str):
    """Handle Google OAuth callback."""
    try:
        # Exchange code for tokens
        token_data = await exchange_google_code(code)
        google_access_token = token_data.get("access_token")

        # Get user info from Google
        user = await get_google_user_info(google_access_token)

        # Create our own JWT token
        access_token = create_access_token(
            data={"sub": user.email, "name": user.name, "picture": user.picture},
            expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
        )

        # Redirect to frontend with token
        redirect_url = f"{settings.FRONTEND_URL}/auth/callback?token={access_token}"
        return RedirectResponse(url=redirect_url)
    except Exception as e:
        error_url = f"{settings.FRONTEND_URL}/auth/error?message={urllib.parse.quote(str(e))}"
        return RedirectResponse(url=error_url)


@app.post("/api/auth/google/token", response_model=Token)
async def google_token(request: GoogleAuthRequest):
    """Exchange Google auth code for JWT token (for frontend flow)."""
    try:
        # Exchange code for tokens
        token_data = await exchange_google_code(request.code)
        google_access_token = token_data.get("access_token")

        # Get user info from Google
        user = await get_google_user_info(google_access_token)

        # Create our own JWT token
        access_token = create_access_token(
            data={"sub": user.email, "name": user.name, "picture": user.picture},
            expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
        )

        return Token(access_token=access_token, token_type="bearer")
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))


@app.get("/api/auth/me")
async def get_me(current_user: TokenData = Depends(get_current_user)):
    """Get current user info."""
    return {"email": current_user.email}


# ============== Document Routes ==============


@app.post("/api/documents/upload", response_model=DocumentUploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    current_user: TokenData = Depends(get_current_user),
):
    """Upload and process a document (PDF or DOCX)."""
    content, file_type = await process_document(file)
    return DocumentUploadResponse(
        filename=file.filename,
        content=content,
        file_type=file_type,
    )


@app.post("/api/documents/review", response_model=ReviewResult)
async def review_document_endpoint(
    request: DocumentReviewRequest,
    current_user: TokenData = Depends(get_current_user),
):
    """Review a document using the configured LLM."""
    try:
        result = await review_document(
            document_text=request.document_text,
            prompt=request.prompt,
            llm_config=request.llm_config,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reviewing document: {str(e)}")


@app.post("/api/documents/download")
async def download_document(
    request: SaveDocumentRequest,
    current_user: TokenData = Depends(get_current_user),
):
    """Download the edited document as DOCX."""
    try:
        docx_buffer = create_docx_from_text(request.content)

        filename = request.filename
        if not filename.endswith(".docx"):
            filename = filename.rsplit(".", 1)[0] + "_edited.docx"

        return StreamingResponse(
            docx_buffer,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={"Content-Disposition": f"attachment; filename={filename}"},
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating document: {str(e)}")


# ============== LLM Configuration Routes ==============


@app.get("/api/llm/providers")
async def get_llm_providers(current_user: TokenData = Depends(get_current_user)):
    """Get available LLM providers and their models."""
    return {
        "providers": [
            {
                "id": "openai",
                "name": "OpenAI",
                "models": [
                    {"id": "gpt-4o", "name": "GPT-4o (Recommended)"},
                    {"id": "gpt-4o-mini", "name": "GPT-4o Mini"},
                    {"id": "gpt-4-turbo", "name": "GPT-4 Turbo"},
                    {"id": "gpt-3.5-turbo", "name": "GPT-3.5 Turbo"},
                ],
            },
            {
                "id": "anthropic",
                "name": "Anthropic",
                "models": [
                    {"id": "claude-sonnet-4-20250514", "name": "Claude Sonnet 4 (Recommended)"},
                    {"id": "claude-3-5-sonnet-20241022", "name": "Claude 3.5 Sonnet"},
                    {"id": "claude-3-opus-20240229", "name": "Claude 3 Opus"},
                    {"id": "claude-3-haiku-20240307", "name": "Claude 3 Haiku"},
                ],
            },
        ]
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
