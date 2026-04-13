// components/ui/rich-content-renderer.tsx - Complete updated version

'use client';

import { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';
import rehypeKatex from 'rehype-katex';
import 'highlight.js/styles/github-dark.css';
import 'katex/dist/katex.min.css';
import YouTube from 'react-youtube';
import Vimeo from '@u-wave/react-vimeo';

interface RichContentRendererProps {
  content: any;
  className?: string;
  proseClassName?: string;
  maxHeight?: string;
}

export function RichContentRenderer({
  content,
  className = '',
  proseClassName = 'prose prose-lg max-w-none',
  maxHeight
}: RichContentRendererProps) {
  const renderedContent = useMemo(() => {
    if (!content) return null;

    // Case 1: Content is a string (HTML or plain text)
    if (typeof content === 'string') {
      let decoded = content
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ');

      if (decoded.includes('<') && decoded.includes('>')) {
        decoded = processCodeBlocksInHtml(decoded);
        return (
          <div
            className="rich-content"
            dangerouslySetInnerHTML={{ __html: decoded }}
          />
        );
      }

      // Convert plain text with bullet points to HTML
      const htmlWithLists = convertPlainTextToHtml(decoded);
      if (htmlWithLists !== decoded) {
        return (
          <div
            className="rich-content"
            dangerouslySetInnerHTML={{ __html: htmlWithLists }}
          />
        );
      }

      return (
        <div className="whitespace-pre-wrap">
          {decoded}
        </div>
      );
    }

    // Case 2: Content is EditorJS JSON format
    if (content.blocks && Array.isArray(content.blocks)) {
      return content.blocks.map((block: any, index: number) => {
        return renderEditorJSBlock(block, index);
      });
    }

    return null;
  }, [content]);

  if (!renderedContent) {
    return <p className="text-gray-500 italic">No content available</p>;
  }

  return (
    <div
      className={`${className} ${proseClassName}`}
      style={maxHeight ? { maxHeight, overflowY: 'auto' } : undefined}
    >
      {renderedContent}
    </div>
  );
}

// Convert plain text bullet points to HTML lists
function convertPlainTextToHtml(text: string): string {
  const lines = text.split('\n');
  let inList = false;
  let listType: 'ul' | 'ol' = 'ul';
  let htmlLines: string[] = [];
  let listItems: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for bullet points (•, -, *, ✓, ✔, ✅, →, 👉, etc.)
    const bulletMatch = line.match(/^[\s]*[•\-*✓✔✅→👉]\s+(.*)$/);
    // Check for numbered lists (1., 2., etc.)
    const numberMatch = line.match(/^[\s]*(\d+)\.\s+(.*)$/);

    if (bulletMatch || numberMatch) {
      const isNumbered = !!numberMatch;
      const itemText = bulletMatch ? bulletMatch[1] : numberMatch![2];

      if (!inList) {
        inList = true;
        listType = isNumbered ? 'ol' : 'ul';
        listItems = [];
      }

      listItems.push(`<li style="margin-bottom: 0.25rem;">${escapeHtmlForDisplay(itemText)}</li>`);
    } else {
      if (inList) {
        // Close the list
        const listTag = listType === 'ul' ? 'ul' : 'ol';
        const listStyle = listType === 'ul' ? 'list-disc' : 'list-decimal';
        htmlLines.push(`<${listTag} class="${listStyle} pl-6 mb-4" style="padding-left: 1.5rem; margin-bottom: 1rem;">${listItems.join('')}</${listTag}>`);
        inList = false;
        listItems = [];
      }

      // Handle empty lines and regular text
      if (line.trim() === '') {
        htmlLines.push('<br/>');
      } else if (line.includes('##') || line.includes('**') || line.includes('*')) {
        // Process markdown-like formatting
        let formattedLine = line
          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          .replace(/\*(.*?)\*/g, '<em>$1</em>')
          .replace(/## (.*)/, '<h2 class="text-2xl font-bold mt-6 mb-4">$1</h2>');
        htmlLines.push(`<p class="mb-4">${formattedLine}</p>`);
      } else {
        htmlLines.push(`<p class="mb-4">${escapeHtmlForDisplay(line)}</p>`);
      }
    }
  }

  // Close any open list
  if (inList) {
    const listTag = listType === 'ul' ? 'ul' : 'ol';
    const listStyle = listType === 'ul' ? 'list-disc' : 'list-decimal';
    htmlLines.push(`<${listTag} class="${listStyle} pl-6 mb-4" style="padding-left: 1.5rem; margin-bottom: 1rem;">${listItems.join('')}</${listTag}>`);
  }

  return htmlLines.join('');
}

function processCodeBlocksInHtml(html: string): string {
  return html.replace(/<code>([^<]*)<\/code>/g, (match, code) => {
    return `<code class="bg-gray-100 text-red-600 px-1 rounded text-sm">${code}</code>`;
  }).replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/g, (match, code) => {
    return `<pre class="bg-gray-900 text-gray-100 rounded-lg p-4 overflow-x-auto"><code class="language-javascript">${code}</code></pre>`;
  });
}

function renderEditorJSBlock(block: any, index: number): React.ReactNode {
  switch (block.type) {
    case 'header': {
      const level = block.data.level || 2;
      const headerSizes: Record<number, string> = {
        1: 'text-3xl',
        2: 'text-2xl',
        3: 'text-xl',
        4: 'text-lg',
        5: 'text-base',
        6: 'text-sm'
      };
      const headerClass = `font-bold mt-8 mb-4 ${headerSizes[level] || ''}`;
      const content = decodeText(block.data.text);

      // Use a map for cleaner rendering
      const headers: Record<number, React.ReactElement> = {
        1: <h1 key={index} className={headerClass}>{content}</h1>,
        2: <h2 key={index} className={headerClass}>{content}</h2>,
        3: <h3 key={index} className={headerClass}>{content}</h3>,
        4: <h4 key={index} className={headerClass}>{content}</h4>,
        5: <h5 key={index} className={headerClass}>{content}</h5>,
        6: <h6 key={index} className={headerClass}>{content}</h6>,
      };

      return headers[level] || headers[2];
    }

    case 'paragraph':
      let paragraphText = decodeText(block.data.text);

      // Check if paragraph contains bullet points
      if (paragraphText.includes('•') || paragraphText.includes('✅') || paragraphText.includes('✔') || paragraphText.includes('👉')) {
        const htmlWithLists = convertPlainTextToHtml(paragraphText);
        if (htmlWithLists !== paragraphText) {
          return (
            <div key={index} dangerouslySetInnerHTML={{ __html: htmlWithLists }} />
          );
        }
      }

      const looksLikeCode = (
        paragraphText.includes('{/*') ||
        paragraphText.includes('className=') ||
        (paragraphText.includes('<') && paragraphText.includes('>') && paragraphText.length > 100)
      );

      if (looksLikeCode) {
        const cleanCode = paragraphText
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&amp;/g, '&')
          .replace(/&quot;/g, '"');

        return (
          <div key={index} className="relative mb-4 group">
            <div className="flex items-center justify-between bg-gray-800 text-gray-200 text-xs px-3 py-1 rounded-t-lg">
              <span className="font-mono">code</span>
              <button
                onClick={() => navigator.clipboard.writeText(cleanCode)}
                className="hover:text-white transition-colors"
              >
                Copy
              </button>
            </div>
            <pre className="bg-gray-900 text-gray-100 rounded-b-lg p-4 overflow-x-auto">
              <code className="language-jsx">{cleanCode}</code>
            </pre>
          </div>
        );
      }

      return (
        <p key={index} className="mb-4 leading-relaxed">
          {paragraphText}
        </p>
      );

    case 'list':
      const ListTag = block.data.style === 'ordered' ? 'ol' : 'ul';
      const items = block.data.items || [];
      const listStyleType = block.data.style === 'ordered' ? 'decimal' : 'disc';

      return (
        <ListTag
          key={index}
          style={{
            paddingLeft: '1.5rem',
            marginBottom: '1rem',
            marginTop: '0.5rem',
            listStyleType: listStyleType
          }}
          className={`${block.data.style === 'ordered' ? 'list-decimal' : 'list-disc'} pl-6 mb-4`}
        >
          {items.map((item: any, i: number) => {
            let itemText = '';
            if (typeof item === 'string') {
              itemText = item;
            } else if (typeof item === 'object') {
              itemText = item.text || item.content || item.value || '';
            }

            return (
              <li key={i} style={{ marginBottom: '0.25rem' }}>
                {decodeText(itemText)}
              </li>
            );
          })}
        </ListTag>
      );

    // ... rest of your cases (code, image, embed, table, quote, delimiter, markdown)
    // Keep them the same as before
    case 'code':
      const codeContent = block.data.code || '';
      const language = block.data.lang || 'javascript';
      const isHtmlCode = codeContent.includes('<') && codeContent.includes('>');

      return (
        <div key={index} className="relative mb-4 group">
          <div className="flex items-center justify-between bg-gray-800 text-gray-200 text-xs px-3 py-1 rounded-t-lg">
            <span className="font-mono">{language}</span>
            <button
              onClick={() => navigator.clipboard.writeText(codeContent)}
              className="hover:text-white transition-colors"
            >
              Copy
            </button>
          </div>
          <pre className="bg-gray-900 text-gray-100 rounded-b-lg p-4 overflow-x-auto">
            <code className={`language-${language}`}>
              {isHtmlCode ? escapeHtmlForDisplay(codeContent) : codeContent}
            </code>
          </pre>
        </div>
      );

    case 'markdown':
      return (
        <div key={index} className="mb-4">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeHighlight, rehypeRaw, rehypeKatex]}
            components={{
              code({ node, className, children, ...props }: any) {
                const match = /language-(\w+)/.exec(className || '');
                return match ? (
                  <pre className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
                    <code className={className} {...props}>
                      {children}
                    </code>
                  </pre>
                ) : (
                  <code className="bg-gray-100 text-red-600 px-1 rounded" {...props}>
                    {children}
                  </code>
                );
              },
              a({ href, children }) {
                return (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                    {children}
                  </a>
                );
              },
            }}
          >
            {block.data.content}
          </ReactMarkdown>
        </div>
      );

    case 'image':
      const imageUrl = block.data.file?.url || block.data.url;
      if (!imageUrl) return null;
      return (
        <figure key={index} className="my-6">
          <img
            src={imageUrl}
            alt={block.data.caption || block.data.title || 'Image'}
            className="rounded-lg shadow-md w-full"
            loading="lazy"
          />
          {block.data.caption && (
            <figcaption className="text-center text-sm text-gray-500 mt-2">
              {decodeText(block.data.caption)}
            </figcaption>
          )}
        </figure>
      );

    case 'embed':
      return renderEmbed(block.data, index);

    case 'table':
      if (!block.data.content || !Array.isArray(block.data.content)) return null;
      return (
        <div key={index} className="overflow-x-auto mb-4">
          <table className="min-w-full border-collapse border border-gray-300">
            <tbody>
              {block.data.content.map((row: any[], rowIndex: number) => (
                <tr key={rowIndex}>
                  {row.map((cell: any, cellIndex: number) => (
                    <td key={cellIndex} className="border border-gray-300 px-4 py-2">
                      {decodeText(typeof cell === 'string' ? cell : cell?.text || '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'quote':
      return (
        <blockquote key={index} className="border-l-4 border-blue-500 pl-4 my-4 italic text-gray-700">
          <p>{decodeText(block.data.text)}</p>
          {block.data.caption && (
            <footer className="text-sm text-gray-500 mt-2">
              — {decodeText(block.data.caption)}
            </footer>
          )}
        </blockquote>
      );

    case 'delimiter':
      return <hr key={index} className="my-6 border-t border-gray-300" />;

    default:
      if (block.data?.text) {
        return <p key={index}>{decodeText(block.data.text)}</p>;
      }
      return null;
  }
}

function renderEmbed(data: any, index: number): React.ReactNode {
  const url = data.embed || data.url;
  if (!url) return null;

  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    const videoId = extractYouTubeId(url);
    if (videoId) {
      return (
        <div key={index} className="relative pb-[56.25%] h-0 my-6">
          <YouTube
            videoId={videoId}
            className="absolute top-0 left-0 w-full h-full"
            opts={{
              width: '100%',
              height: '100%',
              playerVars: { modestbranding: 1, rel: 0 },
            }}
          />
        </div>
      );
    }
  }

  if (url.includes('vimeo.com')) {
    const vimeoId = extractVimeoId(url);
    if (vimeoId) {
      return (
        <div key={index} className="relative pb-[56.25%] h-0 my-6">
          <Vimeo video={vimeoId} className="absolute top-0 left-0 w-full h-full" responsive />
        </div>
      );
    }
  }

  if (url.match(/\.(mp4|webm|ogg)$/i)) {
    return (
      <div key={index} className="my-6">
        <video controls className="w-full rounded-lg">
          <source src={url} />
          Your browser does not support the video tag.
        </video>
      </div>
    );
  }

  return (
    <div key={index} className="my-6">
      <iframe src={url} className="w-full min-h-[400px] rounded-lg" allowFullScreen title="Embedded content" />
      {data.caption && <figcaption className="text-center text-sm text-gray-500 mt-2">{decodeText(data.caption)}</figcaption>}
    </div>
  );
}

function decodeText(text: string): string {
  if (!text) return '';
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function escapeHtmlForDisplay(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractYouTubeId(url: string): string | null {
  const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = url.match(regex);
  return match ? match[1] : null;
}

function extractVimeoId(url: string): string | null {
  const regex = /vimeo\.com\/(?:channels\/|groups\/[^\/]+\/|video\/|)(\d+)(?:[\/\?]|$)/;
  const match = url.match(regex);
  return match ? match[1] : null;
}