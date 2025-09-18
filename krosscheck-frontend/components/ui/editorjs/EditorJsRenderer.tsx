// components/editor/EditorJsRenderer.tsx
'use client';

import { useEffect, useRef } from 'react';

interface EditorJsRendererProps {
    data: any;
    className?: string;
}

export default function EditorJsRenderer({ data, className = '' }: EditorJsRendererProps) {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!data || !containerRef.current) return;

        const renderContent = async () => {
            try {
                // Clear previous content
                containerRef.current!.innerHTML = '';

                if (typeof data === 'string') {
                    // If it's already a string, just display it
                    containerRef.current!.textContent = data;
                    return;
                }

                if (data.blocks && Array.isArray(data.blocks)) {
                    // Render EditorJS blocks
                    for (const block of data.blocks) {
                        const element = document.createElement('div');
                        element.className = 'editorjs-block';

                        switch (block.type) {
                            case 'paragraph':
                                element.innerHTML = `<p>${block.data.text}</p>`;
                                break;

                            case 'header':
                                element.innerHTML = `<h${block.data.level}>${block.data.text}</h${block.data.level}>`;
                                break;

                            case 'list':
                                const tag = block.data.style === 'ordered' ? 'ol' : 'ul';
                                element.innerHTML = `
                  <${tag}>
                    ${block.data.items.map((item: string) => `<li>${item}</li>`).join('')}
                  </${tag}>
                `;
                                break;

                            case 'image':
                                element.innerHTML = `
                  <div class="editorjs-image">
                    <img src="${block.data.file.url}" alt="${block.data.caption || 'Image'}" style="max-width: 100%; height: auto;" />
                    ${block.data.caption ? `<div class="image-caption">${block.data.caption}</div>` : ''}
                  </div>
                `;
                                break;

                            case 'quote':
                                element.innerHTML = `
                  <blockquote>
                    <p>${block.data.text}</p>
                    <cite>${block.data.caption}</cite>
                  </blockquote>
                `;
                                break;

                            case 'code':
                                element.innerHTML = `
                  <pre><code>${block.data.code}</code></pre>
                `;
                                break;

                            default:
                                element.textContent = JSON.stringify(block.data);
                        }

                        containerRef.current!.appendChild(element);
                    }
                } else {
                    // Fallback for other data types
                    containerRef.current!.textContent = typeof data === 'object'
                        ? JSON.stringify(data)
                        : String(data);
                }
            } catch (error) {
                console.error('Error rendering EditorJS content:', error);
                containerRef.current!.textContent = 'Error rendering content';
            }
        };

        renderContent();
    }, [data]);

    return <div ref={containerRef} className={`editorjs-renderer ${className}`} />;
}