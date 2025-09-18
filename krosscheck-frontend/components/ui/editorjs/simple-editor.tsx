'use client'

import { useState, useEffect, useCallback } from "react"
import { OutputData } from "@editorjs/editorjs"
import { EditorJSEditor } from "./editorjs-editor"

interface Props {
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  className?: string
  error?: boolean
  height?: number
  uploadImage?: (file: File) => Promise<string>
}

export function SimpleEditorJSEditor({
  value,
  onChange,
  ...props
}: Props) {
  const [data, setData] = useState<OutputData>({ blocks: [] })

  useEffect(() => {
    if (!value) return setData({ blocks: [] })
    try {
      setData(JSON.parse(value))
    } catch {
      setData({ blocks: [{ type: "paragraph", data: { text: value } }] })
    }
  }, [value])

  const handleChange = useCallback(
    (newData: OutputData) => {
      setData(newData)
      onChange?.(JSON.stringify(newData))
    },
    [onChange]
  )

  return <EditorJSEditor value={data} onChange={handleChange} {...props} />
}
