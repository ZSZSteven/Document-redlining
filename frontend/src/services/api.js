import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: API_URL,
})

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const uploadDocument = async (file) => {
  const formData = new FormData()
  formData.append('file', file)
  const response = await api.post('/api/documents/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return response.data
}

export const reviewDocument = async (documentText, prompt, llmConfig) => {
  const response = await api.post('/api/documents/review', {
    document_text: documentText,
    prompt: prompt,
    llm_config: llmConfig,
  })
  return response.data
}

export const downloadDocument = async (content, filename) => {
  const response = await api.post(
    '/api/documents/download',
    {
      content: content,
      filename: filename,
      format: 'docx',
    },
    {
      responseType: 'blob',
    }
  )
  return response.data
}

export const getLLMProviders = async () => {
  const response = await api.get('/api/llm/providers')
  return response.data
}

export const getCurrentUser = async () => {
  const response = await api.get('/api/auth/me')
  return response.data
}

export default api
