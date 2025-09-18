// components/ui/editorjs/editorjs-editor.tsx
'use client'

import * as React from 'react'
import EditorJS, { OutputData } from '@editorjs/editorjs'
import { uploadService } from '@/lib/services/uploadService'
import { useAuth } from '@/contexts/AuthContext'
import { getTools } from './tools' // ✅ fixed import path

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

    // cleanup before init
    if (editorRef.current) {
      try {
        editorRef.current.destroy()
      } catch {}
      editorRef.current = null
    }
    container.innerHTML = ''

    if (!activeOrg?.id) return

    // ✅ pass both uploader and orgId
    const tools = getTools(
      async (file: File) => {
        const uploaded = await uploadService.uploadFile(file, activeOrg.id)
        console.log('Uploaded response:', uploaded)
        return uploaded.file?.url || uploaded.file.url // normalize response
      },
      activeOrg.id
    )

    const editor = new EditorJS({
      holder: container,
      placeholder: placeholder || 'Start writing...',
      data: value,
      autofocus: true,
      minHeight: height,
      tools: tools as any, // 👈 bypass strict typing
      onChange: async () => {
        try {
          const savedData = await editor.save()
          onChange?.(savedData)
        } catch (err) {
          console.error(err)
        }
      },
    })

    editorRef.current = editor

    return () => {
      if (editorRef.current) {
        try {
          editorRef.current.destroy()
        } catch {}
        editorRef.current = null
      }
    }
  }, [activeOrg?.id]) // re-init editor when org changes

  return <div ref={containerRef} style={{ minHeight: height }} />
}
