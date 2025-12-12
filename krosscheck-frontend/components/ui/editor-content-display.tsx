'use client'

import DOMPurify from 'dompurify'
import { useMemo } from 'react'

interface EditorContentDisplayProps {
  content: string | object // Can be HTML string or Editor.js JSON
  format?: 'html' | 'editorjs' | 'auto-detect'
  maxLength?: number
  className?: string
  showTooltip?: boolean
  allowBasicFormatting?: boolean
}

export function EditorContentDisplay({
  content,
  format = 'auto-detect',
  maxLength = 100,
  className = '',
  showTooltip = true,
  allowBasicFormatting = true
}: EditorContentDisplayProps) {
  // Convert content to plain text
  const { plainText, fullHtml } = useMemo(() => {
    try {
      let html = ''
      let text = ''
      
      // Auto-detect format
      let detectedFormat = format
      if (format === 'auto-detect') {
        if (typeof content === 'string' && content.trim().startsWith('<')) {
          detectedFormat = 'html'
        } else if (typeof content === 'object' || (typeof content === 'string' && content.includes('blocks'))) {
          detectedFormat = 'editorjs'
        } else {
          detectedFormat = 'html'
        }
      }
      
      // Process based on format
      if (detectedFormat === 'editorjs') {
        // Parse Editor.js JSON
        const data = typeof content === 'string' ? JSON.parse(content) : content
        html = convertEditorJsToHtml(data, allowBasicFormatting)
        text = extractTextFromEditorJs(data)
      } else {
        // HTML format (Tiptap, Quill, etc.)
        html = typeof content === 'string' ? content : ''
        text = extractTextFromHtml(html)
      }
      
      // Sanitize HTML
      const sanitizedHtml = DOMPurify.sanitize(html, {
        ALLOWED_TAGS: allowBasicFormatting 
          ? ['p', 'br', 'b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'code', 'pre', 'span', 'div']
          : [],
        ALLOWED_ATTR: allowBasicFormatting 
          ? ['class', 'style', 'href', 'target', 'rel']
          : [],
        FORBID_TAGS: ['script', 'iframe', 'object', 'embed'],
        FORBID_ATTR: ['onclick', 'onload', 'onerror']
      })
      
      return {
        plainText: text,
        fullHtml: sanitizedHtml
      }
      
    } catch (error) {
      console.warn('Error processing editor content:', error)
      return {
        plainText: typeof content === 'string' ? content : '',
        fullHtml: ''
      }
    }
  }, [content, format, allowBasicFormatting])
  
  // Generate summary
  const summary = useMemo(() => {
    if (!plainText) return ''
    
    let text = plainText
    
    if (text.length > maxLength) {
      text = text.substring(0, maxLength)
      // Try to end at sentence boundary
      const lastSentenceEnd = Math.max(
        text.lastIndexOf('.'),
        text.lastIndexOf('!'),
        text.lastIndexOf('?'),
        text.lastIndexOf(';')
      )
      
      if (lastSentenceEnd > maxLength * 0.5) {
        text = text.substring(0, lastSentenceEnd + 1)
      } else {
        // Try to end at word boundary
        const lastSpace = text.lastIndexOf(' ')
        if (lastSpace > maxLength * 0.7) {
          text = text.substring(0, lastSpace)
        }
        text = text.trim() + '...'
      }
    }
    
    return text
  }, [plainText, maxLength])
  
  if (!plainText) {
    return (
      <span className={`text-gray-400 italic ${className}`}>
        No content
      </span>
    )
  }
  
  return (
    <span 
      className={`${className} ${showTooltip && plainText.length > maxLength ? 'cursor-help' : ''}`}
      title={showTooltip && plainText.length > maxLength ? plainText : undefined}
      dangerouslySetInnerHTML={
        allowBasicFormatting && fullHtml && plainText.length <= maxLength
          ? { __html: fullHtml }
          : undefined
      }
    >
      {allowBasicFormatting && fullHtml && plainText.length <= maxLength 
        ? null 
        : summary
      }
    </span>
  )
}

// Helper functions
function extractTextFromHtml(html: string): string {
  try {
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')
    return doc.body.textContent || ''
  } catch {
    return html.replace(/<[^>]*>/g, ' ')
  }
}

function extractTextFromEditorJs(data: any): string {
  try {
    if (!data || !data.blocks || !Array.isArray(data.blocks)) return ''
    
    return data.blocks
      .map((block: any) => {
        switch (block.type) {
          case 'paragraph':
          case 'header':
            return block.data?.text || ''
          case 'list':
            return block.data?.items?.map((item: string) => `• ${item}`).join(' ') || ''
          case 'quote':
            return `"${block.data?.text || ''}"`
          case 'code':
            return block.data?.code || ''
          case 'table':
            return block.data?.content?.flat().join(' ') || ''
          default:
            return ''
        }
      })
      .filter(Boolean)
      .join(' ')
  } catch {
    return ''
  }
}

function convertEditorJsToHtml(data: any, allowFormatting: boolean): string {
  try {
    if (!data || !data.blocks || !Array.isArray(data.blocks)) return ''
    
    return data.blocks
      .map((block: any) => {
        switch (block.type) {
          case 'paragraph':
            return allowFormatting 
              ? `<p>${escapeHtml(block.data?.text || '')}</p>`
              : escapeHtml(block.data?.text || '')
          
          case 'header':
            const level = Math.min(Math.max(block.data?.level || 2, 1), 6)
            return allowFormatting
              ? `<h${level}>${escapeHtml(block.data?.text || '')}</h${level}>`
              : escapeHtml(block.data?.text || '')
          
          case 'list':
            const tag = block.data?.style === 'ordered' ? 'ol' : 'ul'
            const items = (block.data?.items || [])
              .map((item: string) => `<li>${escapeHtml(item)}</li>`)
              .join('')
            return allowFormatting
              ? `<${tag}>${items}</${tag}>`
              : items.replace(/<\/?li>/g, ' • ')
          
          case 'quote':
            return allowFormatting
              ? `<blockquote><p>${escapeHtml(block.data?.text || '')}</p></blockquote>`
              : `"${escapeHtml(block.data?.text || '')}"`
          
          case 'code':
            return allowFormatting
              ? `<pre><code>${escapeHtml(block.data?.code || '')}</code></pre>`
              : escapeHtml(block.data?.code || '')
          
          default:
            return ''
        }
      })
      .filter(Boolean)
      .join('')
  } catch {
    return ''
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}



// ########## Test cases ##########// The following test cases can be used in a React testing environment to verify the functionality of the EditorContentDisplay component.
// import { EditorContentDisplay } from '@/components/ui/editor-content-display'

// // If you know the format:
// {/* Tiptap output (HTML) */}
// <EditorContentDisplay 
//   content={exam.description}
//   format="html"
//   maxLength={80}
//   className="text-sm text-gray-500"
//   showTooltip={true}
//   allowBasicFormatting={false} // For table view, no formatting
// />

// {/* Editor.js output (JSON) */}
// <EditorContentDisplay 
//   content={exam.description} // This would be JSON string
//   format="editorjs"
//   maxLength={80}
//   className="text-sm text-gray-500"
//   showTooltip={true}
//   allowBasicFormatting={false}
// />

// {/* Auto-detect (recommended) */}
// <EditorContentDisplay 
//   content={exam.description}
//   format="auto-detect"
//   maxLength={80}
//   className="text-sm text-gray-500"
//   showTooltip={true}
//   allowBasicFormatting={false}
// />