'use client'

import * as React from 'react'
import EditorJS, { OutputData } from '@editorjs/editorjs'
import { uploadService } from '@/lib/services/uploadService'
import { useAuth } from '@/contexts/AuthContext'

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

    // Destroy old instance
    if (editorRef.current) {
      try {
        editorRef.current.destroy()
      } catch {}
      editorRef.current = null
    }

    // Clear container to avoid duplicate DOM nodes
    container.innerHTML = ''

    if (!activeOrg?.id) return

    const editor = new EditorJS({
      holder: container,
      placeholder: placeholder || 'Start writing...',
      data: value,
      autofocus: true,
      minHeight: height,
      onChange: async () => {
        try {
          const savedData = await editor.save()
          onChange?.(savedData)
        } catch (err) {
          console.error(err)
        }
      },
      tools: {
        header: { class: require('@editorjs/header'), inlineToolbar: true },
        list: { class: require('@editorjs/list'), inlineToolbar: true },
        image: {
          class: require('@editorjs/image'),
          config: {
            uploader: {
              uploadByFile: async (file: File) => {
                if (!activeOrg?.id) return { success: 0 }
                try {
                  const uploaded = await uploadService.uploadImage(file, activeOrg.id)
                  return { success: 1, file: { url: uploaded.file.url } }
                } catch {
                  return { success: 0 }
                }
              },
              uploadByUrl: async (url: string) => ({ success: 1, file: { url } }),
            },
          },
        },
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
  }, [activeOrg?.id])

  return <div ref={containerRef} style={{ minHeight: height }} />
}
