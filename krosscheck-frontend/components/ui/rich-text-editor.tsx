'use client'

import * as React from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import { 
  Bold, Italic, Underline, Strikethrough,
  List, ListOrdered, Quote, Link as LinkIcon,
  Undo, Redo, ImageIcon
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  error?: boolean
  /** optional: upload handler */
  uploadImage?: (file: File) => Promise<string>
}

export function RichTextEditor({ 
  value,
  onChange,
  placeholder = "Write something...",
  className,
  error = false,
  uploadImage
}: RichTextEditorProps) {
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => setMounted(true), [])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        bulletList: { keepMarks: true },
        orderedList: { keepMarks: true },
      }),
      Link.configure({ openOnClick: false, autolink: true }),
      Image.configure({ inline: true }),
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose-base lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[150px] p-4',
      },
      handleDrop: (view, event, _slice, moved) => {
        // Handle file drops
        const files = event.dataTransfer?.files
        if (!files?.length || moved) return false

        // Check if any files are images
        const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'))
        if (imageFiles.length === 0) return false

        event.preventDefault()
        
        // Process image files asynchronously
        imageFiles.forEach(async (file) => {
          try {
            let imageUrl = ''
            if (uploadImage) {
              // Upload via user-provided function
              imageUrl = await uploadImage(file)
            } else {
              // Fallback: use local URL
              imageUrl = URL.createObjectURL(file)
            }

            // Get coordinates and insert image
            const coordinates = view.posAtCoords({ 
              left: event.clientX, 
              top: event.clientY 
            })
            
            if (coordinates) {
              view.dispatch(
                view.state.tr.insert(
                  coordinates.pos,
                  view.state.schema.nodes.image.create({ src: imageUrl })
                )
              )
            }
          } catch (error) {
            console.error('Failed to process dropped image:', error)
          }
        })

        return true
      },
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items
        if (!items) return false

        // Handle image paste
        const imageItems = Array.from(items).filter(item => item.type.startsWith('image/'))
        if (imageItems.length === 0) return false

        event.preventDefault()
        
        imageItems.forEach(async (item) => {
          const file = item.getAsFile()
          if (!file) return

          try {
            let imageUrl = ''
            if (uploadImage) {
              imageUrl = await uploadImage(file)
            } else {
              imageUrl = URL.createObjectURL(file)
            }

            view.dispatch(
              view.state.tr.replaceSelectionWith(
                view.state.schema.nodes.image.create({ src: imageUrl })
              )
            )
          } catch (error) {
            console.error('Failed to process pasted image:', error)
          }
        })

        return true
      },
    },
    immediatelyRender: false,
  })

  const toggleLink = () => {
    if (!editor) return
    const previousUrl = editor.getAttributes('link').href
    const url = window.prompt('Enter URL', previousUrl || '')
    if (url === null) return
    if (url === '') editor.chain().focus().unsetLink().run()
    else editor.chain().focus().setLink({ href: url }).run()
  }

  const handleImageUpload = async () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file || !editor) return

      try {
        let imageUrl = ''
        if (uploadImage) {
          imageUrl = await uploadImage(file)
        } else {
          imageUrl = URL.createObjectURL(file)
        }
        editor.chain().focus().setImage({ src: imageUrl }).run()
      } catch (error) {
        console.error('Failed to upload image:', error)
      }
    }
    input.click()
  }

  if (!mounted) {
    return (
      <div className={cn("min-h-[150px] border border-gray-300 rounded-md p-4", error && "border-red-500", className)}>
        Loading editor...
      </div>
    )
  }

  if (!editor) {
    return (
      <div className={cn("min-h-[150px] border border-gray-300 rounded-md p-4", error && "border-red-500", className)}>
        Editor initialization failed
      </div>
    )
  }

  return (
    <div className={cn("border border-gray-300 rounded-md overflow-hidden", error && "border-red-500", className)}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 border-b border-gray-200 bg-gray-50">
        <button onClick={() => editor.chain().focus().toggleBold().run()} className={cn("p-2 rounded hover:bg-gray-200", editor.isActive('bold') && "bg-gray-200")} title="Bold">
          <Bold className="h-4 w-4" />
        </button>
        <button onClick={() => editor.chain().focus().toggleItalic().run()} className={cn("p-2 rounded hover:bg-gray-200", editor.isActive('italic') && "bg-gray-200")} title="Italic">
          <Italic className="h-4 w-4" />
        </button>
        <button onClick={() => editor.chain().focus().toggleStrike().run()} className={cn("p-2 rounded hover:bg-gray-200", editor.isActive('strike') && "bg-gray-200")} title="Strike">
          <Strikethrough className="h-4 w-4" />
        </button>

        <div className="w-px h-6 bg-gray-300 mx-1"></div>

        <button onClick={() => editor.chain().focus().toggleBulletList().run()} className={cn("p-2 rounded hover:bg-gray-200", editor.isActive('bulletList') && "bg-gray-200")} title="Bullet List">
          <List className="h-4 w-4" />
        </button>
        <button onClick={() => editor.chain().focus().toggleOrderedList().run()} className={cn("p-2 rounded hover:bg-gray-200", editor.isActive('orderedList') && "bg-gray-200")} title="Numbered List">
          <ListOrdered className="h-4 w-4" />
        </button>

        <button onClick={() => editor.chain().focus().toggleBlockquote().run()} className={cn("p-2 rounded hover:bg-gray-200", editor.isActive('blockquote') && "bg-gray-200")} title="Blockquote">
          <Quote className="h-4 w-4" />
        </button>

        <button onClick={toggleLink} className={cn("p-2 rounded hover:bg-gray-200", editor.isActive('link') && "bg-gray-200")} title="Insert Link">
          <LinkIcon className="h-4 w-4" />
        </button>

        <button onClick={handleImageUpload} className="p-2 rounded hover:bg-gray-200" title="Upload Image">
          <ImageIcon className="h-4 w-4" />
        </button>

        <div className="w-px h-6 bg-gray-300 mx-1"></div>

        <button onClick={() => editor.chain().focus().undo().run()} className="p-2 rounded hover:bg-gray-200" title="Undo">
          <Undo className="h-4 w-4" />
        </button>
        <button onClick={() => editor.chain().focus().redo().run()} className="p-2 rounded hover:bg-gray-200" title="Redo">
          <Redo className="h-4 w-4" />
        </button>
      </div>

      {/* Editor Content */}
      <EditorContent editor={editor} className="min-h-[150px] p-4 prose prose-sm sm:prose-base lg:prose-lg xl:prose-2xl focus:outline-none" />
      <p className="text-xs text-gray-400 p-2">Drag & drop images or use the image button above</p>
    </div>
  )
}