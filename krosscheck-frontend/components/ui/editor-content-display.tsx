'use client'

import DOMPurify from 'dompurify'
import { useMemo } from 'react'

interface EditorContentDisplayProps {
  content: string | object
  format?: 'html' | 'editorjs' | 'auto-detect'
  maxLength?: number
  className?: string
  showTooltip?: boolean
  allowBasicFormatting?: boolean
}

export function EditorContentDisplay({
  content,
  format = 'auto-detect',
  maxLength,
  className = '',
  showTooltip = true,
  allowBasicFormatting = true
}: EditorContentDisplayProps) {
  const { plainText, fullHtml } = useMemo(() => {
    try {
      let html = ''
      let text = ''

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

      if (detectedFormat === 'editorjs') {
        const data = typeof content === 'string' ? JSON.parse(content) : content
        html = convertEditorJsToHtml(data, allowBasicFormatting)
        text = extractTextFromEditorJs(data)
      } else {
        html = typeof content === 'string' ? content : ''
        text = extractTextFromHtml(html)
      }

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

  const summary = useMemo(() => {
    if (!plainText) return ''
    if (!maxLength) return plainText

    let text = plainText
    if (text.length > maxLength) {
      text = text.substring(0, maxLength)
      const lastSentenceEnd = Math.max(
        text.lastIndexOf('.'),
        text.lastIndexOf('!'),
        text.lastIndexOf('?'),
        text.lastIndexOf(';')
      )
      if (lastSentenceEnd > maxLength * 0.5) {
        text = text.substring(0, lastSentenceEnd + 1)
      } else {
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

  const shouldShowTooltip = showTooltip && maxLength && plainText.length > maxLength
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

function extractTextFromHtml(html: string): string {
  try {
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')
    return doc.body.textContent || ''
  } catch {
    return html.replace(/<[^>]*>/g, ' ')
  }
}

function getTextFromValue(value: any): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) {
    return value.map(item => getTextFromValue(item)).join(' ');
  }
  if (typeof value === 'object') {
    if (value.text) return getTextFromValue(value.text);
    if (value.content) return getTextFromValue(value.content);
    if (value.items) return getTextFromValue(value.items);
    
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
              // ✅ Fix: Properly format list items with bullets/numbers
              const listType = block.data?.style === 'ordered' ? 'ordered' : 'unordered';
              return items
                .map((item: any, idx: number) => {
                  const itemText = getTextFromValue(item);
                  if (listType === 'ordered') {
                    return `${idx + 1}. ${itemText}`;
                  }
                  return `• ${itemText}`;
                })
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
              return tableContent.flat().map((cell: any) => getTextFromValue(cell)).join(' ');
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
          default:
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
              ? `<p class="mb-4">${escapeHtml(paragraphText)}</p>`
              : escapeHtml(paragraphText)
          
          case 'header':
            const headerText = getTextFromValue(block.data?.text || '');
            const level = Math.min(Math.max(block.data?.level || 2, 1), 6);
            const headerClass = `text-${level === 1 ? '3xl' : level === 2 ? '2xl' : level === 3 ? 'xl' : 'lg'} font-bold mt-6 mb-4`;
            return allowFormatting
              ? `<h${level} class="${headerClass}">${escapeHtml(headerText)}</h${level}>`
              : escapeHtml(headerText)
          
          case 'list':
            const items = block.data?.items || [];
            const tag = block.data?.style === 'ordered' ? 'ol' : 'ul';
            const listClass = block.data?.style === 'ordered' ? 'list-decimal' : 'list-disc';
            
            // ✅ Fix: Properly render list items with content
            const listItems = items
              .map((item: any) => {
                const itemText = getTextFromValue(item);
                return `<li class="mb-1 ml-4">${escapeHtml(itemText)}</li>`;
              })
              .join('');
            
            return allowFormatting
              ? `<${tag} class="${listClass} pl-6 mb-4">${listItems}</${tag}>`
              : items.map((item: any) => `• ${getTextFromValue(item)}`).join(' ')
          
          case 'checklist':
            const checklistItems = block.data?.items || [];
            const checklistHtml = checklistItems
              .map((item: any) => {
                const checked = item.checked ? 'checked' : '';
                const text = escapeHtml(getTextFromValue(item.text));
                return allowFormatting
                  ? `<div class="flex items-center gap-2 mb-2"><input type="checkbox" ${checked} disabled class="w-4 h-4" /> <span class="${checked ? 'line-through text-gray-500' : ''}">${text}</span></div>`
                  : `${item.checked ? '✓' : '○'} ${text}`;
              })
              .join('');
            return allowFormatting ? checklistHtml : checklistHtml;
          
          case 'table':
            const tableContent = block.data?.content || [];
            if (!allowFormatting) {
              return tableContent.flat().map((cell: any) => getTextFromValue(cell)).join(' ');
            }
            
            const tableRows = tableContent
              .map((row: any[]) => {
                const cells = row
                  .map((cell: any) => `<td class="border border-gray-300 px-4 py-2">${escapeHtml(getTextFromValue(cell))}</td>`)
                  .join('');
                return `<tr>${cells}</tr>`;
              })
              .join('');
            return `<div class="overflow-x-auto mb-4"><table class="min-w-full border-collapse border border-gray-300">${tableRows}</table></div>`;
          
          case 'code':
            const codeText = getTextFromValue(block.data?.code || '');
            const language = block.data?.lang || 'javascript';
            return allowFormatting
              ? `<div class="relative mb-4 group"><pre class="bg-gray-900 text-gray-100 rounded-lg p-4 overflow-x-auto"><code class="language-${language}">${escapeHtml(codeText)}</code></pre><button class="absolute top-2 right-2 bg-gray-700 hover:bg-gray-600 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity copy-btn" data-code="${escapeHtml(codeText)}">Copy</button></div>`
              : escapeHtml(codeText)
          
          case 'quote':
            const quoteText = getTextFromValue(block.data?.text || '');
            const quoteCaption = getTextFromValue(block.data?.caption || '');
            return allowFormatting
              ? `<blockquote class="border-l-4 border-blue-500 pl-4 my-4 italic text-gray-700"><p>${escapeHtml(quoteText)}</p>${quoteCaption ? `<footer class="text-sm text-gray-500 mt-2">— ${escapeHtml(quoteCaption)}</footer>` : ''}</blockquote>`
              : `"${escapeHtml(quoteText)}"${quoteCaption ? ` — ${escapeHtml(quoteCaption)}` : ''}`
          
          case 'delimiter':
            return allowFormatting ? '<hr class="my-6 border-t border-gray-300" />' : '---';
          
          default:
            if (block.data?.text) {
              const extracted = getTextFromValue(block.data.text);
              return allowFormatting ? `<div class="mb-4">${escapeHtml(extracted)}</div>` : escapeHtml(extracted);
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

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}