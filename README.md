# Document Redlining Platform

An AI-powered document review platform that allows users to upload documents, review them using LLM models (OpenAI GPT or Anthropic Claude), and view suggested changes with track-changes style redlining.

## Features

- **Document Upload**: Support for PDF and Word (.docx) documents
- **AI-Powered Review**: Use GPT-4, Claude, or other models to review documents based on custom prompts
- **Track Changes View**: See suggested changes with strikethrough for deletions and underline/highlight for additions
- **Edit Mode**: Further edit the reviewed document
- **Download**: Export the final document as a Word file
- **Google OAuth**: Secure authentication with Google account

## Architecture

```
Document-redlining/
├── backend/                 # FastAPI Python backend
│   ├── app/
│   │   ├── main.py         # Main API routes
│   │   ├── auth.py         # Google OAuth authentication
│   │   ├── config.py       # Configuration settings
│   │   ├── models.py       # Pydantic models
│   │   ├── document_processor.py  # PDF/DOCX processing
│   │   └── llm_service.py  # OpenAI/Anthropic integration
│   └── requirements.txt
├── frontend/               # React Vite frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   └── services/       # API service
│   └── package.json
└── README.md
```

## Prerequisites

- Python 3.9+
- Node.js 18+
- Google Cloud Console project (for OAuth)
- OpenAI or Anthropic API key

## Setup Instructions

### 1. Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API
4. Go to **Credentials** > **Create Credentials** > **OAuth client ID**
5. Select **Web application**
6. Add authorized redirect URI: `http://localhost:8000/api/auth/google/callback`
7. Copy the Client ID and Client Secret

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env

# Edit .env with your credentials
# GOOGLE_CLIENT_ID=your-client-id
# GOOGLE_CLIENT_SECRET=your-client-secret
# SECRET_KEY=your-secret-key

# Run the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env file (optional)
cp .env.example .env

# Run development server
npm run dev
```

### 4. Access the Application

Open your browser and navigate to `http://localhost:5173`

## Usage

1. **Sign In**: Click "Sign in with Google" to authenticate
2. **Configure LLM**: Click the settings button to enter your OpenAI or Anthropic API key
3. **Upload Document**: Drag and drop or browse for a PDF/DOCX file
4. **Enter Review Instructions**: Provide instructions for how the AI should review the document
   - Example: "Review for grammar and spelling errors"
   - Example: "Make the tone more professional"
   - Example: "Simplify complex sentences"
5. **Review**: Click "Review Document" to send to the AI
6. **View Changes**: Switch to "Redline" view to see track changes
7. **Edit**: Switch to "Edit" view to make additional changes
8. **Download**: Click "Download" to save the final document

## API Endpoints

### Authentication
- `GET /api/auth/google/login` - Initiate Google OAuth flow
- `GET /api/auth/google/callback` - OAuth callback handler
- `GET /api/auth/me` - Get current user info

### Documents
- `POST /api/documents/upload` - Upload and parse a document
- `POST /api/documents/review` - Review document with AI
- `POST /api/documents/download` - Download edited document

### LLM
- `GET /api/llm/providers` - Get available LLM providers and models

## Environment Variables

### Backend (.env)
```
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:8000/api/auth/google/callback
SECRET_KEY=your-secret-key
FRONTEND_URL=http://localhost:5173
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:8000
```

## Security Notes

- API keys are stored in browser localStorage, not on the server
- All API requests require JWT authentication
- Google OAuth tokens are exchanged for application-specific JWTs

## Tech Stack

### Backend
- FastAPI - Modern Python web framework
- python-docx - Word document processing
- PyPDF2/pdfplumber - PDF processing
- OpenAI SDK - GPT integration
- Anthropic SDK - Claude integration
- python-jose - JWT handling
- diff-match-patch - Text diffing

### Frontend
- React 18 - UI framework
- Vite - Build tool
- TailwindCSS - Styling
- React Router - Routing
- Axios - HTTP client
- diff - Text diffing for redline view
- Lucide React - Icons

## License

MIT
