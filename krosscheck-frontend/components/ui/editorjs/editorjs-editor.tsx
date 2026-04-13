// components/ui/editorjs/editorjs-editor.tsx
'use client'

import * as React from 'react'
import EditorJS, { OutputData } from '@editorjs/editorjs'
import { uploadService } from '@/lib/services/uploadService'
import { useAuth } from '@/contexts/AuthContext'
import { getTools } from './tools'

interface EditorJSEditorProps {
  value?: OutputData
  onChange?: (data: OutputData) => void
  placeholder?: string
  height?: number
}

export function EditorJSEditor({
  value,
  onChange,
  placeholder,
  height = 200,
}: EditorJSEditorProps) {
  const editorRef = React.useRef<EditorJS | null>(null)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const { org: activeOrg } = useAuth()

  React.useEffect(() => {
    const container = containerRef.current
    if (!container) return

    if (editorRef.current) {
      try {
        editorRef.current.destroy()
      } catch { }
      editorRef.current = null
    }
    container.innerHTML = ''

    if (!activeOrg?.id) return

    const tools = getTools(
      async (file: File) => {
        const uploaded = await uploadService.uploadFile(file, activeOrg.id)
        console.log('Uploaded response:', uploaded)
        return uploaded.file?.url || uploaded.file.url
      },
      activeOrg.id
    )

    const editor = new EditorJS({
      holder: container,
      placeholder: placeholder || 'Start writing...',
      data: value,
      autofocus: true,
      minHeight: height,
      tools: tools as any,

      onChange: async () => {
        try {
          const savedData = await editor.save()
          onChange?.(savedData)
        } catch (err) {
          console.error(err)
        }
      }
    })

    // ✅ Add paste handling to auto-detect code
    container.addEventListener('paste', (event) => {
      const pastedText = (event as ClipboardEvent).clipboardData?.getData('text');
      if (typeof pastedText === 'string') {
        // Check if pasted content looks like code
        const looksLikeCode = (
          pastedText.includes('{/*') || // JSX comment
          pastedText.includes('className=') || // React className
          pastedText.includes('function') || // JavaScript function
          pastedText.includes('const ') || // JavaScript const
          pastedText.includes('import ') || // JavaScript import
          pastedText.includes('export ') || // JavaScript export
          pastedText.includes('</') || // HTML tag
          pastedText.includes('<div') || // HTML div
          pastedText.includes('<span') || // HTML span
          (pastedText.includes('{') && pastedText.includes('}')) // JS/JSX braces
        );

        if (looksLikeCode && pastedText.length > 50) {
          // Show a prompt to convert to code block
          const shouldConvert = confirm('Pasted content looks like code. Would you like to convert it to a code block?');
          if (shouldConvert) {
            // Insert as code block instead of paragraph
            editor.blocks.insert('code', {
              code: pastedText,
              lang: detectLanguage(pastedText)
            });
          }
        }
      }
    })

    editorRef.current = editor

    return () => {
      if (editorRef.current) {
        try {
          editorRef.current.destroy()
        } catch { }
        editorRef.current = null
      }
    }
  }, [activeOrg?.id])

  return <div ref={containerRef} style={{ minHeight: height }} />
}

// Helper function to detect code language
function detectLanguage(code: string): string {
  if (code.includes('function') || code.includes('const ') || code.includes('=>')) {
    return 'javascript';
  }
  if (code.includes('className=') || code.includes('</div>')) {
    return 'jsx';
  }
  if (code.includes('import React')) {
    return 'jsx';
  }
  if (code.includes('<template')) {
    return 'html';
  }
  if (code.includes('{') && code.includes('}') && !code.includes('function')) {
    return 'json';
  }
  return 'javascript';
}

function stripHtml(html: string): string {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
}
