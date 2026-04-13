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
    // Handle string content (HTML or plain text)
    if (typeof content === 'string') {
      // Check if it contains HTML tags
      if (content.includes('<') && content.includes('>')) {
        // Return raw HTML with proper decoding
        return (
          <div 
            dangerouslySetInnerHTML={{ 
              __html: decodeHtmlEntities(content) 
            }} 
          />
        );
      }
      // Plain text - convert line breaks to paragraphs
      return (
        <div className="whitespace-pre-wrap">
          {decodeHtmlEntities(content)}
        </div>
      );
    }
    
    // Handle EditorJS JSON format
    if (content && content.blocks && Array.isArray(content.blocks)) {
      return content.blocks.map((block: any, index: number) => {
        return renderBlock(block, index);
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

// Helper to decode HTML entities
function decodeHtmlEntities(text: string): string {
  const entities: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&nbsp;': ' ',
    '&#x27;': "'",
    '&#x2F;': '/',
  };
  
  return text.replace(/&amp;|&lt;|&gt;|&quot;|&#39;|&nbsp;|&#x27;|&#x2F;/g, (match) => {
    return entities[match] || match;
  });
}

function renderBlock(block: any, index: number): React.ReactNode {
  switch (block.type) {
    case 'header':
      const HeaderTag = `h${block.data.level}` as keyof JSX.IntrinsicElements;
      return (
        <HeaderTag key={index} className="font-bold mt-8 mb-4">
          {decodeHtmlEntities(block.data.text)}
        </HeaderTag>
      );

    case 'paragraph':
      // Check if paragraph contains code
      const paragraphText = decodeHtmlEntities(block.data.text);
      if (paragraphText.includes('<code>')) {
        return (
          <div key={index} className="mb-4" dangerouslySetInnerHTML={{ __html: paragraphText }} />
        );
      }
      return (
        <p key={index} className="mb-4 leading-relaxed">
          {paragraphText}
        </p>
      );

    case 'list':
      const ListTag = block.data.style === 'ordered' ? 'ol' : 'ul';
      return (
        <ListTag key={index} className={`mb-4 pl-6 ${block.data.style === 'ordered' ? 'list-decimal' : 'list-disc'}`}>
          {block.data.items.map((item: any, i: number) => (
            <li key={i} className="mb-1">
              {decodeHtmlEntities(typeof item === 'string' ? item : item.text || '')}
            </li>
          ))}
        </ListTag>
      );

    case 'code':
      return (
        <div key={index} className="relative mb-4 group">
          <pre className="bg-gray-900 text-gray-100 rounded-lg p-4 overflow-x-auto">
            <code className={`language-${block.data.lang || 'javascript'}`}>
              {block.data.code}
            </code>
          </pre>
          <button
            onClick={() => navigator.clipboard.writeText(block.data.code)}
            className="absolute top-2 right-2 bg-gray-700 hover:bg-gray-600 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
          >
            Copy
          </button>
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
              {decodeHtmlEntities(block.data.caption)}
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
                      {decodeHtmlEntities(typeof cell === 'string' ? cell : cell?.text || '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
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
            }}
          >
            {block.data.content}
          </ReactMarkdown>
        </div>
      );

    default:
      if (block.data?.text) {
        return <p key={index}>{decodeHtmlEntities(block.data.text)}</p>;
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
      {data.caption && <figcaption className="text-center text-sm text-gray-500 mt-2">{data.caption}</figcaption>}
    </div>
  );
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