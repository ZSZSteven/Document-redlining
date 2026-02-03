import { useMemo } from 'react'
import * as Diff from 'diff'

function RedlineViewer({ original, reviewed }) {
  // Compute diff between original and reviewed text
  const diffResult = useMemo(() => {
    if (!original || !reviewed) return []

    // Use word-level diff for better readability
    const diff = Diff.diffWords(original, reviewed)
    return diff
  }, [original, reviewed])

  // Count changes
  const changeStats = useMemo(() => {
    let additions = 0
    let deletions = 0

    diffResult.forEach((part) => {
      if (part.added) {
        additions += part.value.split(/\s+/).filter(Boolean).length
      } else if (part.removed) {
        deletions += part.value.split(/\s+/).filter(Boolean).length
      }
    })

    return { additions, deletions }
  }, [diffResult])

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 max-w-4xl mx-auto">
      {/* Stats Header */}
      <div className="px-8 py-4 border-b border-gray-200 bg-gray-50 rounded-t-lg">
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-green-500"></span>
            <span className="text-gray-600">
              <span className="font-medium text-green-700">{changeStats.additions}</span> words added
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500"></span>
            <span className="text-gray-600">
              <span className="font-medium text-red-700">{changeStats.deletions}</span> words removed
            </span>
          </div>
        </div>
      </div>

      {/* Redlined Content */}
      <div className="p-8">
        <div className="document-editor prose prose-slate max-w-none">
          {diffResult.map((part, index) => {
            if (part.added) {
              return (
                <span
                  key={index}
                  className="bg-green-100 text-green-800 underline decoration-green-600 decoration-2"
                  title="Added"
                >
                  {part.value}
                </span>
              )
            } else if (part.removed) {
              return (
                <span
                  key={index}
                  className="bg-red-100 text-red-800 line-through decoration-red-600 decoration-2"
                  title="Removed"
                >
                  {part.value}
                </span>
              )
            } else {
              return <span key={index}>{part.value}</span>
            }
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="px-8 py-4 border-t border-gray-200 bg-gray-50 rounded-b-lg">
        <div className="flex items-center gap-6 text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <span className="px-2 py-1 bg-green-100 text-green-800 underline rounded">Added text</span>
            <span>Inserted content</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-1 bg-red-100 text-red-800 line-through rounded">Removed text</span>
            <span>Deleted content</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RedlineViewer
