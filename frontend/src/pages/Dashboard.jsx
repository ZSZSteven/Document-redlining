import { useState, useEffect } from 'react'
import {
  FileText,
  Upload,
  Settings,
  LogOut,
  Send,
  Download,
  Eye,
  Edit3,
  RotateCcw,
  ChevronDown,
  X,
  Check,
  Loader2,
} from 'lucide-react'
import { uploadDocument, reviewDocument, downloadDocument, getLLMProviders } from '../services/api'
import DocumentViewer from '../components/DocumentViewer'
import RedlineViewer from '../components/RedlineViewer'
import FileUpload from '../components/FileUpload'
import LLMConfigModal from '../components/LLMConfigModal'

function Dashboard({ onLogout }) {
  // Document state
  const [originalDocument, setOriginalDocument] = useState(null)
  const [documentContent, setDocumentContent] = useState('')
  const [reviewedContent, setReviewedContent] = useState('')
  const [changes, setChanges] = useState([])
  const [reviewSummary, setReviewSummary] = useState('')

  // UI state
  const [viewMode, setViewMode] = useState('original') // 'original', 'redline', 'edit'
  const [isReviewing, setIsReviewing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [showLLMConfig, setShowLLMConfig] = useState(false)
  const [error, setError] = useState(null)

  // LLM configuration
  const [llmConfig, setLlmConfig] = useState(() => {
    const saved = localStorage.getItem('llm_config')
    return saved ? JSON.parse(saved) : null
  })
  const [llmProviders, setLlmProviders] = useState([])

  // Review prompt
  const [prompt, setPrompt] = useState('')

  // Editable content (for edit mode)
  const [editableContent, setEditableContent] = useState('')

  // Load LLM providers on mount
  useEffect(() => {
    const loadProviders = async () => {
      try {
        const data = await getLLMProviders()
        setLlmProviders(data.providers)
      } catch (err) {
        console.error('Failed to load LLM providers:', err)
      }
    }
    loadProviders()
  }, [])

  // Handle file upload
  const handleFileUpload = async (file) => {
    setIsUploading(true)
    setError(null)
    try {
      const result = await uploadDocument(file)
      setOriginalDocument({
        filename: result.filename,
        fileType: result.file_type,
      })
      setDocumentContent(result.content)
      setReviewedContent('')
      setChanges([])
      setReviewSummary('')
      setViewMode('original')
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to upload document')
    } finally {
      setIsUploading(false)
    }
  }

  // Handle document review
  const handleReview = async () => {
    if (!documentContent || !prompt) {
      setError('Please upload a document and enter a review prompt')
      return
    }

    if (!llmConfig) {
      setShowLLMConfig(true)
      return
    }

    setIsReviewing(true)
    setError(null)
    try {
      const result = await reviewDocument(documentContent, prompt, llmConfig)
      setReviewedContent(result.reviewed_text)
      setChanges(result.changes)
      setReviewSummary(result.summary)
      setViewMode('redline')
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to review document')
    } finally {
      setIsReviewing(false)
    }
  }

  // Handle LLM config save
  const handleSaveLLMConfig = (config) => {
    setLlmConfig(config)
    localStorage.setItem('llm_config', JSON.stringify(config))
    setShowLLMConfig(false)
  }

  // Handle entering edit mode
  const handleEnterEditMode = () => {
    setEditableContent(reviewedContent || documentContent)
    setViewMode('edit')
  }

  // Handle download
  const handleDownload = async () => {
    const contentToDownload = viewMode === 'edit' ? editableContent : reviewedContent || documentContent
    const filename = originalDocument?.filename || 'document'

    try {
      const blob = await downloadDocument(contentToDownload, filename)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename.replace(/\.[^/.]+$/, '') + '_edited.docx'
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to download document')
    }
  }

  // Reset to original
  const handleReset = () => {
    setReviewedContent('')
    setChanges([])
    setReviewSummary('')
    setEditableContent('')
    setViewMode('original')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Document Redlining</h1>
              <p className="text-sm text-gray-500">AI-powered document review</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* LLM Config Status */}
            <button
              onClick={() => setShowLLMConfig(true)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                llmConfig
                  ? 'bg-green-50 text-green-700 hover:bg-green-100'
                  : 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100'
              }`}
            >
              <Settings className="w-4 h-4" />
              {llmConfig ? `${llmConfig.provider} configured` : 'Configure LLM'}
            </button>

            <button
              onClick={onLogout}
              className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Left Panel - Prompt Input */}
        <div className="w-96 bg-white border-r border-gray-200 flex flex-col">
          {/* File Upload */}
          <div className="p-4 border-b border-gray-200">
            <FileUpload
              onFileSelect={handleFileUpload}
              isUploading={isUploading}
              currentFile={originalDocument}
            />
          </div>

          {/* Prompt Input */}
          <div className="flex-1 p-4 flex flex-col">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Review Instructions
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Enter your review instructions here...

Examples:
• Review for grammar and spelling errors
• Improve clarity and conciseness
• Check for legal compliance
• Make the tone more professional
• Simplify complex sentences"
              className="flex-1 w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              disabled={!documentContent}
            />

            {/* Review Button */}
            <button
              onClick={handleReview}
              disabled={!documentContent || !prompt || isReviewing}
              className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {isReviewing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Reviewing...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Review Document
                </>
              )}
            </button>

            {/* Error Message */}
            {error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* Review Summary */}
            {reviewSummary && (
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="text-sm font-medium text-blue-800 mb-1">Review Summary</h4>
                <p className="text-sm text-blue-700">{reviewSummary}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel - Document Viewer */}
        <div className="flex-1 flex flex-col">
          {/* View Mode Tabs */}
          {documentContent && (
            <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setViewMode('original')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    viewMode === 'original'
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  Original
                </button>

                {reviewedContent && (
                  <>
                    <button
                      onClick={() => setViewMode('redline')}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        viewMode === 'redline'
                          ? 'bg-blue-100 text-blue-700'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      Redline
                    </button>

                    <button
                      onClick={handleEnterEditMode}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        viewMode === 'edit'
                          ? 'bg-blue-100 text-blue-700'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <Edit3 className="w-4 h-4" />
                      Edit
                    </button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                {reviewedContent && (
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors text-sm"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset
                  </button>
                )}

                <button
                  onClick={handleDownload}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                >
                  <Download className="w-4 h-4" />
                  Download
                </button>
              </div>
            </div>
          )}

          {/* Document Content */}
          <div className="flex-1 p-6 overflow-auto">
            {!documentContent ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <Upload className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium">No document loaded</p>
                  <p className="text-sm">Upload a PDF or Word document to get started</p>
                </div>
              </div>
            ) : viewMode === 'original' ? (
              <DocumentViewer content={documentContent} />
            ) : viewMode === 'redline' ? (
              <RedlineViewer original={documentContent} reviewed={reviewedContent} />
            ) : (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 h-full">
                <textarea
                  value={editableContent}
                  onChange={(e) => setEditableContent(e.target.value)}
                  className="w-full h-full document-editor p-4 border border-gray-200 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* LLM Config Modal */}
      {showLLMConfig && (
        <LLMConfigModal
          providers={llmProviders}
          currentConfig={llmConfig}
          onSave={handleSaveLLMConfig}
          onClose={() => setShowLLMConfig(false)}
        />
      )}
    </div>
  )
}

export default Dashboard
