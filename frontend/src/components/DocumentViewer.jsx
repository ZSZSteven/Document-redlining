function DocumentViewer({ content }) {
  // Split content into paragraphs and render
  const paragraphs = content.split('\n').filter((p) => p.trim())

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 max-w-4xl mx-auto">
      <div className="document-editor prose prose-slate max-w-none">
        {paragraphs.map((paragraph, index) => (
          <p key={index} className="mb-4 text-gray-800 leading-relaxed">
            {paragraph}
          </p>
        ))}
      </div>
    </div>
  )
}

export default DocumentViewer
