'use client'

import * as React from 'react'
import EditorJS, { OutputData } from '@editorjs/editorjs'
import { uploadService } from '@/lib/services/uploadService'

interface EditorJSEditorProps {
    value?: OutputData
    onChange?: (data: OutputData) => void
    placeholder?: string
    height?: number
    orgId: string           // add this
}


export function EditorJSEditor({
    value,
    onChange,
    placeholder,
    height = 200,
    orgId,       // add this
}: EditorJSEditorProps) {
    const editorRef = React.useRef<EditorJS | null>(null)
    const containerRef = React.useRef<HTMLDivElement>(null)

    React.useEffect(() => {
        if (!containerRef.current || editorRef.current) return

        const editor = new EditorJS({
            holder: containerRef.current,
            placeholder: placeholder || '',
            data: value,
            autofocus: true,
            minHeight: height,
            onChange: async () => {
                if (editorRef.current) {
                    try {
                        const savedData = await editorRef.current.save()
                        onChange?.(savedData)
                    } catch (err) {
                        console.error('Failed to save EditorJS data', err)
                    }
                }
            },
            tools: {
                header: {
                    class: require('@editorjs/header'),
                    inlineToolbar: true,
                },
                list: {
                    class: require('@editorjs/list'),
                    inlineToolbar: true,
                },
                image: {
                    class: require('@editorjs/image'),
                    config: {
                        uploader: {
                            uploadByFile: async (file: File) => {
                                try {
                                    const uploaded = await uploadService.uploadFile(file, orgId)
                                    return { success: 1, file: { url: uploaded.file.url } }
                                } catch (err) {
                                    console.error('EditorJS image upload failed:', err)
                                    return { success: 0 }
                                }
                            },
                            uploadByUrl: async (url: string) => {
                                return { success: 1, file: { url } }
                            },
                        },
                    },
                },
            },
        })

        editorRef.current = editor

        return () => {
            if (editorRef.current && typeof editorRef.current.destroy === 'function') {
                editorRef.current.destroy()
            }
            editorRef.current = null
        }
    }, [orgId]) // include orgId so effect re-runs if it changes

    return <div ref={containerRef} style={{ minHeight: height }} />
}
