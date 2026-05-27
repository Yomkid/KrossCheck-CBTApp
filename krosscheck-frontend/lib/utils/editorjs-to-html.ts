// lib/utils/editorjs-to-html.ts

export function convertEditorJsToHtml(data: any, p0: boolean): string {
  if (!data?.blocks) return ''
  
  return data.blocks
    .map((block: any) => {
      switch (block.type) {
        case 'paragraph':
          return `<p style="margin-bottom: 12px;">${block.data.text}</p>`
        case 'header':
          const level = Math.min(Math.max(block.data.level || 2, 1), 6)
          const sizes: Record<number, string> = { 1: '28px', 2: '24px', 3: '20px', 4: '18px', 5: '16px', 6: '14px' }
          return `<h${level} style="font-size: ${sizes[level]}; font-weight: 700; margin: 24px 0 12px; color: #1a1a2e;">${block.data.text}</h${level}>`
        case 'list':
          const tag = block.data.style === 'ordered' ? 'ol' : 'ul'
          const items = (block.data.items || [])
            .map((item: string) => `<li style="margin-bottom: 6px;">${item}</li>`)
            .join('')
          return `<${tag} style="padding-left: 24px; margin-bottom: 12px;">${items}</${tag}>`
        case 'code':
          return `<pre style="background: #1a1a2e; color: #e0e0e0; padding: 16px; border-radius: 8px; overflow-x: auto; margin-bottom: 12px; font-size: 13px;"><code>${block.data.code}</code></pre>`
        case 'quote':
          return `<blockquote style="border-left: 4px solid #667eea; padding-left: 16px; margin: 16px 0; color: #666; font-style: italic;">${block.data.text}</blockquote>`
        case 'delimiter':
          return '<hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">'
        default:
          return block.data.text ? `<p style="margin-bottom: 12px;">${block.data.text}</p>` : ''
      }
    })
    .join('')
}