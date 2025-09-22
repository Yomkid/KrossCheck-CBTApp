// components/ui/editorjs/editorjs-viewer.tsx
'use client'

import { useEffect, useRef } from 'react'
import Output from 'editorjs-react-renderer'

interface EditorJSViewerProps {
  data: any
  className?: string
}

export function EditorJSViewer({ data, className = '' }: EditorJSViewerProps) {
  if (!data || !data.blocks || data.blocks.length === 0) {
    return <p className="text-gray-500 italic">No content</p>
  }

  return (
    <div className={className}>
      <Output data={data} />
    </div>
  )
}