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
    if (!content || !content.blocks) return null;

    return content.blocks.map((block: any, index: number) => {
      return renderBlock(block, index);
    });
  }, [content]);

  if (!renderedContent || renderedContent.length === 0) {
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

function renderBlock(block: any, index: number): React.ReactNode {
  switch (block.type) {
    case 'header':
      const HeaderTag = `h${block.data.level}` as keyof JSX.IntrinsicElements;
      const headerSizes: Record<number, string> = {
        1: 'text-3xl',
        2: 'text-2xl',
        3: 'text-xl',
        4: 'text-lg',
        5: 'text-base',
        6: 'text-sm'
      };
      return (
        <HeaderTag 
          key={index} 
          className={`font-bold mt-8 mb-4 ${headerSizes[block.data.level] || ''}`}
        >
          {processInlineContent(block.data.text)}
        </HeaderTag>
      );

    case 'paragraph':
      return (
        <p key={index} className="mb-4 leading-relaxed">
          {processInlineContent(block.data.text)}
        </p>
      );

    case 'list':
      const ListTag = block.data.style === 'ordered' ? 'ol' : 'ul';
      return (
        <ListTag key={index} className={`mb-4 pl-6 ${block.data.style === 'ordered' ? 'list-decimal' : 'list-disc'}`}>
          {block.data.items.map((item: any, i: number) => (
            <li key={i} className="mb-1">
              {processInlineContent(typeof item === 'string' ? item : item.text || item.content || '')}
            </li>
          ))}
        </ListTag>
      );

    case 'checklist':
      return (
        <div key={index} className="mb-4 space-y-2">
          {block.data.items.map((item: any, i: number) => (
            <label key={i} className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                defaultChecked={item.checked}
                className="w-4 h-4 rounded border-gray-300"
                disabled
              />
              <span className={item.checked ? 'line-through text-gray-500' : ''}>
                {processInlineContent(item.text)}
              </span>
            </label>
          ))}
        </div>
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
              {block.data.caption}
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
                      {processInlineContent(typeof cell === 'string' ? cell : cell?.text || '')}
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
          <p>{block.data.text}</p>
          {block.data.caption && (
            <footer className="text-sm text-gray-500 mt-2">
              — {block.data.caption}
            </footer>
          )}
        </blockquote>
      );

    case 'warning':
      return (
        <div key={index} className="bg-yellow-50 border-l-4 border-yellow-400 p-4 my-4 rounded">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                <strong>{block.data.title}</strong>
              </p>
              <p className="text-sm text-yellow-700 mt-1">
                {block.data.message}
              </p>
            </div>
          </div>
        </div>
      );

    case 'delimiter':
      return <hr key={index} className="my-6 border-t border-gray-300" />;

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

    default:
      if (block.data?.text) {
        return <p key={index}>{processInlineContent(block.data.text)}</p>;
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
        <p className="text-center text-sm text-gray-500 mt-2">{data.caption}</p>
      )}
    </div>
  );
}

function processInlineContent(text: string): React.ReactNode {
  if (!text) return text;
  
  // Process code inline
  const parts = text.split(/(`[^`]+`)/g);
  
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      const code = part.slice(1, -1);
      return (
        <code key={i} className="bg-gray-100 text-red-600 px-1 rounded text-sm">
          {code}
        </code>
      );
    }
    
    // Process links
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    let lastIndex = 0;
    const linkParts: React.ReactNode[] = [];
    let match;
    
    while ((match = linkRegex.exec(part)) !== null) {
      if (match.index > lastIndex) {
        linkParts.push(part.slice(lastIndex, match.index));
      }
      linkParts.push(
        <a key={`link-${i}-${match.index}`} href={match[2]} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
          {match[1]}
        </a>
      );
      lastIndex = match.index + match[0].length;
    }
    
    if (lastIndex < part.length) {
      linkParts.push(part.slice(lastIndex));
    }
    
    return linkParts.length > 0 ? linkParts : part;
  });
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