import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, File, Loader2, X } from 'lucide-react'

function FileUpload({ onFileSelect, isUploading, currentFile }) {
  const onDrop = useCallback(
    (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        onFileSelect(acceptedFiles[0])
      }
    },
    [onFileSelect]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxFiles: 1,
    disabled: isUploading,
  })

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Document
      </label>

      {currentFile ? (
        <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="flex items-center gap-3">
            <File className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-sm font-medium text-gray-900 truncate max-w-[200px]">
                {currentFile.filename}
              </p>
              <p className="text-xs text-gray-500 uppercase">{currentFile.fileType}</p>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onFileSelect(null)
            }}
            className="p-1 hover:bg-gray-200 rounded transition-colors"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      ) : (
        <div
          {...getRootProps()}
          className={`
            border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
            ${isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
            ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <input {...getInputProps()} />

          {isUploading ? (
            <div className="flex flex-col items-center">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-2" />
              <p className="text-sm text-gray-600">Processing document...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <Upload className="w-8 h-8 text-gray-400 mb-2" />
              {isDragActive ? (
                <p className="text-sm text-blue-600">Drop the file here</p>
              ) : (
                <>
                  <p className="text-sm text-gray-600">
                    Drag & drop or <span className="text-blue-600">browse</span>
                  </p>
                  <p className="text-xs text-gray-400 mt-1">PDF or DOCX files</p>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default FileUpload
