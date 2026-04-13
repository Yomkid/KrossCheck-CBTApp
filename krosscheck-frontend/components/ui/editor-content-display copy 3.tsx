'use client'

import DOMPurify from 'dompurify'
import { useMemo } from 'react'

interface EditorContentDisplayProps {
  content: string | object // Can be HTML string or Editor.js JSON
  format?: 'html' | 'editorjs' | 'auto-detect'
  maxLength?: number // Make it optional - no default value
  className?: string
  showTooltip?: boolean
  allowBasicFormatting?: boolean
}

export function EditorContentDisplay({
  content,
  format = 'auto-detect',
  maxLength, // Remove default value (was = 100)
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

  // Generate summary - ONLY when maxLength is provided
  const summary = useMemo(() => {
    if (!plainText) return ''

    // If maxLength is not provided, return full text without truncation
    if (!maxLength) return plainText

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

  // Determine if we should show tooltip
  const shouldShowTooltip = showTooltip && maxLength && plainText.length > maxLength

  // Determine if we should show full HTML or summary
  const shouldShowFullHtml = allowBasicFormatting && fullHtml && (!maxLength || plainText.length <= maxLength)

  return (
    <span
      className={`${className} ${shouldShowTooltip ? 'cursor-help' : ''}`}
      title={shouldShowTooltip ? plainText : undefined}
      dangerouslySetInnerHTML={shouldShowFullHtml ? { __html: fullHtml } : undefined}
    >
      {shouldShowFullHtml ? null : summary}
    </span>
  )
}

// Helper functions remain the same...
function extractTextFromHtml(html: string): string {
  try {
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')
    return doc.body.textContent || ''
  } catch {
    return html.replace(/<[^>]*>/g, ' ')
  }
}



// Helper function to safely extract text from any value
function getTextFromValue(value: any): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) {
    return value.map(item => getTextFromValue(item)).join(' ');
  }
  if (typeof value === 'object') {
    // Handle common EditorJS structures
    if (value.text) return getTextFromValue(value.text);
    if (value.content) return getTextFromValue(value.content);
    if (value.items) return getTextFromValue(value.items);

    // Recursively extract all string values
    const strings: string[] = [];
    for (const key in value) {
      if (typeof value[key] === 'string') {
        strings.push(value[key]);
      } else if (typeof value[key] === 'object') {
        const extracted = getTextFromValue(value[key]);
        if (extracted) strings.push(extracted);
      }
    }
    return strings.join(' ');
  }
  return String(value);
}

function extractTextFromEditorJs(data: any): string {
  try {
    if (!data || !data.blocks || !Array.isArray(data.blocks)) return ''

    return data.blocks
      .map((block: any) => {
        switch (block.type) {
          case 'paragraph':
          case 'header':
            return getTextFromValue(block.data?.text || '')

          case 'list':
            const items = block.data?.items || [];
            if (Array.isArray(items)) {
              return items
                .map((item: any) => `• ${getTextFromValue(item)}`)
                .join(' ');
            }
            return ''

          case 'checklist':
            const checklistItems = block.data?.items || [];
            if (Array.isArray(checklistItems)) {
              return checklistItems
                .map((item: any) => `${item.checked ? '✓' : '○'} ${getTextFromValue(item.text)}`)
                .join(' ');
            }
            return ''

          case 'table':
            const tableContent = block.data?.content || [];
            if (Array.isArray(tableContent)) {
              return tableContent
                .flat()
                .map((cell: any) => getTextFromValue(cell))
                .join(' ');
            }
            return ''

          case 'quote':
            return `"${getTextFromValue(block.data?.text || '')}"`

          case 'code':
            return getTextFromValue(block.data?.code || '')

          case 'embed':
          case 'image':
            return getTextFromValue(block.data?.caption || '')

          case 'warning':
            const title = getTextFromValue(block.data?.title || '');
            const message = getTextFromValue(block.data?.message || '');
            return `${title} ${message}`.trim()

          case 'delimiter':
            return '---'

          case 'linkTool':
            return getTextFromValue(block.data?.link || block.data?.meta?.title || '')

          case 'attaches':
            return getTextFromValue(block.data?.title || block.data?.name || '')

          default:
            // For unknown block types, try to extract any text
            if (block.data && typeof block.data === 'object') {
              return getTextFromValue(block.data);
            }
            return ''
        }
      })
      .filter(Boolean)
      .join(' ')
  } catch (error) {
    console.error('Error extracting text from EditorJS:', error);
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
            const paragraphText = getTextFromValue(block.data?.text || '');
            return allowFormatting 
              ? `<p>${escapeHtml(paragraphText)}</p>`
              : escapeHtml(paragraphText)
          
          case 'header':
            const headerText = getTextFromValue(block.data?.text || '');
            const level = Math.min(Math.max(block.data?.level || 2, 1), 6);
            return allowFormatting
              ? `<h${level}>${escapeHtml(headerText)}</h${level}>`
              : escapeHtml(headerText)
          
          case 'list':
            const items = block.data?.items || [];
            const tag = block.data?.style === 'ordered' ? 'ol' : 'ul';
            const listItems = items
              .map((item: any) => `<li>${escapeHtml(getTextFromValue(item))}</li>`)
              .join('');
            return allowFormatting
              ? `<${tag}>${listItems}</${tag}>`
              : listItems.replace(/<\/?li>/g, ' • ')
          
          case 'checklist':
            const checklistItems = block.data?.items || [];
            const checklistHtml = checklistItems
              .map((item: any) => {
                const checked = item.checked ? 'checked' : '';
                const text = escapeHtml(getTextFromValue(item.text));
                return allowFormatting
                  ? `<div class="checklist-item"><input type="checkbox" ${checked} disabled /> ${text}</div>`
                  : `${item.checked ? '✓' : '○'} ${text}`;
              })
              .join(allowFormatting ? '' : ' ');
            return allowFormatting ? checklistHtml : checklistHtml;
          
          case 'table':
            const tableContent = block.data?.content || [];
            if (!allowFormatting) {
              return tableContent.flat().map((cell: any) => getTextFromValue(cell)).join(' ');
            }
            
            const tableRows = tableContent
              .map((row: any[]) => {
                const cells = row
                  .map((cell: any) => `<td>${escapeHtml(getTextFromValue(cell))}</td>`)
                  .join('');
                return `<tr>${cells}</tr>`;
              })
              .join('');
            return `<table class="table-auto border">${tableRows}</table>`;
          
          case 'quote':
            const quoteText = getTextFromValue(block.data?.text || '');
            const quoteCaption = getTextFromValue(block.data?.caption || '');
            return allowFormatting
              ? `<blockquote><p>${escapeHtml(quoteText)}</p>${quoteCaption ? `<footer>${escapeHtml(quoteCaption)}</footer>` : ''}</blockquote>`
              : `"${escapeHtml(quoteText)}"${quoteCaption ? ` — ${escapeHtml(quoteCaption)}` : ''}`
          
          case 'code':
            const codeText = getTextFromValue(block.data?.code || '');
            return allowFormatting
              ? `<pre><code>${escapeHtml(codeText)}</code></pre>`
              : escapeHtml(codeText)
          
          case 'image':
            const imageUrl = block.data?.file?.url || block.data?.url || '';
            const imageCaption = getTextFromValue(block.data?.caption || '');
            if (!allowFormatting) return imageCaption || 'Image';
            return `<figure><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(imageCaption)}" /><figcaption>${escapeHtml(imageCaption)}</figcaption></figure>`;
          
          case 'embed':
            const embedUrl = block.data?.embed || block.data?.url || '';
            const embedCaption = getTextFromValue(block.data?.caption || '');
            if (!allowFormatting) return embedCaption || 'Embedded content';
            return `<figure><iframe src="${escapeHtml(embedUrl)}" frameborder="0"></iframe><figcaption>${escapeHtml(embedCaption)}</figcaption></figure>`;
          
          case 'warning':
            const warningTitle = getTextFromValue(block.data?.title || '');
            const warningMessage = getTextFromValue(block.data?.message || '');
            if (!allowFormatting) return `${warningTitle}: ${warningMessage}`;
            return `<div class="warning"><strong>${escapeHtml(warningTitle)}</strong><p>${escapeHtml(warningMessage)}</p></div>`;
          
          case 'delimiter':
            return allowFormatting ? '<hr />' : '---';
          
          default:
            // For unknown block types, try to extract any text
            if (block.data && typeof block.data === 'object') {
              const extracted = getTextFromValue(block.data);
              return allowFormatting ? `<div>${escapeHtml(extracted)}</div>` : escapeHtml(extracted);
            }
            return ''
        }
      })
      .filter(Boolean)
      .join('')
  } catch (error) {
    console.error('Error converting EditorJS to HTML:', error);
    return ''
  }
}

// Keep escapeHtml function as is
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}