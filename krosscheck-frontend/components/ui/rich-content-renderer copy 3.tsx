// components/ui/rich-content-renderer.tsx
'use client';

import { JSX, useMemo } from 'react';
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
  proseClassName = 'prose prose-lg max-w-none prose-headings:font-bold prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl prose-a:text-blue-600 prose-code:bg-gray-100 prose-code:text-red-600 prose-code:px-1 prose-code:rounded prose-pre:bg-gray-900',
  maxHeight
}: RichContentRendererProps) {
  const renderedContent = useMemo(() => {
    // Handle null/undefined
    if (!content) return null;

    // Case 1: Content is a string (HTML or plain text)
    if (typeof content === 'string') {
      // Decode HTML entities
      let decoded = content
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ');

      // Check if it contains HTML tags
      if (decoded.includes('<') && decoded.includes('>')) {
        // Process code blocks in HTML
        decoded = processCodeBlocksInHtml(decoded);

        return (
          <div
            className="rich-content"
            dangerouslySetInnerHTML={{ __html: decoded }}
          />
        );
      }

      // Plain text - preserve line breaks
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

    // Case 3: Content has a blocks property that's a string (needs parsing)
    if (content.blocks && typeof content.blocks === 'string') {
      try {
        const parsed = JSON.parse(content.blocks);
        return parsed.map((block: any, index: number) => {
          return renderEditorJSBlock(block, index);
        });
      } catch (e) {
        console.error('Failed to parse blocks:', e);
      }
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

// Process code blocks in HTML strings
function processCodeBlocksInHtml(html: string): string {
  // Replace <code> tags with styled versions
  return html.replace(/<code>([^<]*)<\/code>/g, (match, code) => {
    return `<code class="bg-gray-100 text-red-600 px-1 rounded text-sm">${code}</code>`;
  }).replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/g, (match, code) => {
    return `<pre class="bg-gray-900 text-gray-100 rounded-lg p-4 overflow-x-auto"><code class="language-javascript">${code}</code></pre>`;
  });
}

function renderEditorJSBlock(block: any, index: number): React.ReactNode {
  switch (block.type) {
    case 'header':
      const HeaderTag = `h${block.data.level}` as keyof JSX.IntrinsicElements;
      return (
        <HeaderTag key={index} className="font-bold mt-8 mb-4">
          {decodeText(block.data.text)}
        </HeaderTag>
      );

    // In the paragraph case
    case 'paragraph':
      let paragraphText = decodeText(block.data.text);

      // Detect if this paragraph contains code (JSX, HTML, etc.)
      const looksLikeCode = (
        paragraphText.includes('{/*') ||
        paragraphText.includes('className=') ||
        (paragraphText.includes('<') && paragraphText.includes('>') && paragraphText.length > 100) ||
        paragraphText.includes('function ') ||
        paragraphText.includes('const ') ||
        paragraphText.includes('import ') ||
        paragraphText.includes('export ')
      );

      if (looksLikeCode) {
        // Decode HTML entities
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
      return (
        <ListTag key={index} className={`mb-4 pl-6 ${block.data.style === 'ordered' ? 'list-decimal' : 'list-disc'}`}>
          {items.map((item: any, i: number) => (
            <li key={i} className="mb-1">
              {decodeText(typeof item === 'string' ? item : item.text || '')}
            </li>
          ))}
        </ListTag>
      );

    // components/ui/rich-content-renderer.tsx - Update the code block renderer

    case 'code':
      const codeContent = block.data.code || '';
      const language = block.data.lang || 'javascript';

      // Check if it's actually HTML/JSX content
      const isHtmlCode = codeContent.includes('<') && codeContent.includes('>');

      function escapeHtmlForDisplay(codeContent: string): string {
        return codeContent
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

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

  // YouTube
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
              playerVars: {
                modestbranding: 1,
                rel: 0,
              },
            }}
          />
        </div>
      );
    }
  }

  // Vimeo
  if (url.includes('vimeo.com')) {
    const vimeoId = extractVimeoId(url);
    if (vimeoId) {
      return (
        <div key={index} className="relative pb-[56.25%] h-0 my-6">
          <Vimeo
            video={vimeoId}
            className="absolute top-0 left-0 w-full h-full"
            responsive
          />
        </div>
      );
    }
  }

  // Generic video player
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

  // Generic embed
  return (
    <div key={index} className="my-6">
      <iframe
        src={url}
        className="w-full min-h-[400px] rounded-lg"
        allowFullScreen
        title="Embedded content"
      />
      {data.caption && (
        <figcaption className="text-center text-sm text-gray-500 mt-2">
          {decodeText(data.caption)}
        </figcaption>
      )}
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