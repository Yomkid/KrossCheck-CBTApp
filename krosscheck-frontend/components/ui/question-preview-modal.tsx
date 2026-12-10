'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/system/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Eye, Check, X } from 'lucide-react'
import type { OutputData } from '@editorjs/editorjs'
import type { ElementType } from 'react'

type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'OPEN_ENDED'
type Difficulty = 'EASY' | 'MEDIUM' | 'HARD'

interface Option {
  key: string
  value: OutputData | undefined
}

interface PreviewModalProps {
  isOpen: boolean
  onClose: () => void
  questionText: OutputData | undefined
  explanation: OutputData | undefined
  options: Option[]
  correctAnswer: string
  type: QuestionType
  difficulty: Difficulty
  tags?: string[]
}

const getDifficultyColor = (diff: Difficulty) => {
  switch (diff) {
    case 'EASY': return 'text-green-600 bg-green-50 border-green-200'
    case 'MEDIUM': return 'text-yellow-600 bg-yellow-50 border-yellow-200'
    case 'HARD': return 'text-red-600 bg-red-50 border-red-200'
    default: return 'text-gray-600 bg-gray-50 border-gray-200'
  }
}

const getQuestionTypeIcon = (qType: QuestionType) => {
  switch (qType) {
    case 'MULTIPLE_CHOICE': return '⚡'
    case 'TRUE_FALSE': return '🎯'
    case 'OPEN_ENDED': return '📝'
    default: return '📝'
  }
}

const renderEditorContent = (data: OutputData | undefined) => {
  if (!data || !data.blocks) return <p className="text-gray-500 italic">No content</p>
  
  return (
    <div className="space-y-4">
      {data.blocks.map((block: any, index: number) => {
        if (block.type === 'paragraph') {
          return (
            <p 
              key={index} 
              className="text-gray-700"
              dangerouslySetInnerHTML={{ __html: block.data?.text || '' }}
            />
          )
        }
        if (block.type === 'header') {
          const level = Math.min(6, Math.max(1, Number(block.data?.level) || 3))
          const Tag = `h${level}` as ElementType
          return (
            <Tag key={index} className={`font-bold ${level === 1 ? 'text-2xl' : level === 2 ? 'text-xl' : 'text-lg'}`}>
              {block.data?.text}
            </Tag>
          )
        }
        if (block.type === 'image') {
          return (
            <div key={index} className="my-4">
              <img 
                src={block.data?.url} 
                alt={block.data?.caption || 'Image'} 
                className="max-w-full h-auto rounded-lg"
              />
              {block.data?.caption && (
                <p className="text-sm text-gray-500 mt-2 text-center">{block.data.caption}</p>
              )}
            </div>
          )
        }
        if (block.type === 'code') {
          return (
            <pre key={index} className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
              <code>{block.data?.code}</code>
            </pre>
          )
        }
        if (block.type === 'list') {
          const ListTag = block.data?.style === 'ordered' ? 'ol' : 'ul'
          return (
            <ListTag key={index} className={`ml-4 ${block.data?.style === 'ordered' ? 'list-decimal' : 'list-disc'}`}>
              {block.data?.items?.map((item: string, i: number) => (
                <li key={i} dangerouslySetInnerHTML={{ __html: item }} />
              ))}
            </ListTag>
          )
        }
        return null
      })}
    </div>
  )
}

export function PreviewModal({ 
  isOpen, 
  onClose, 
  questionText, 
  explanation, 
  options, 
  correctAnswer, 
  type, 
  difficulty,
  tags 
}: PreviewModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden p-0">
        <div className="flex flex-col h-full">
          <DialogHeader className="px-6 py-4 border-b">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-xl flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Question Preview
                </DialogTitle>
                <DialogDescription>
                  Preview how your question will appear to students
                </DialogDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className={getDifficultyColor(difficulty)}>
                  {difficulty}
                </Badge>
                <Badge variant="outline" className="gap-1">
                  <span>{getQuestionTypeIcon(type)}</span>
                  <span>{type.replace('_', ' ')}</span>
                </Badge>
              </div>
            </div>
          </DialogHeader>
          
          <ScrollArea className="flex-1 px-6 py-4">
            <div className="space-y-6">
              {/* Question Section */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Question</h3>
                <div className="bg-gray-50 rounded-lg p-4 min-h-[100px]">
                  {renderEditorContent(questionText)}
                </div>
              </div>

              {/* Options Section */}
              {type !== 'OPEN_ENDED' && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Options</h3>
                  <div className="space-y-3">
                    {options.map((opt, idx) => (
                      <div 
                        key={idx}
                        className={`border rounded-lg p-4 ${
                          correctAnswer === opt.key 
                            ? 'border-green-500 bg-green-50' 
                            : 'border-gray-200'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`
                            w-8 h-8 flex items-center justify-center rounded-md text-sm font-bold flex-shrink-0
                            ${correctAnswer === opt.key 
                              ? 'bg-green-600 text-white' 
                              : 'bg-gray-100 text-gray-700'
                            }
                          `}>
                            {opt.key}
                          </div>
                          <div className="flex-1 min-w-0">
                            {renderEditorContent(opt.value)}
                          </div>
                          {correctAnswer === opt.key && (
                            <Badge variant="default" className="bg-green-600 gap-1">
                              <Check className="h-3 w-3" />
                              Correct Answer
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Explanation Section */}
              {explanation && explanation.blocks && explanation.blocks.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Explanation</h3>
                  <div className="bg-blue-50 rounded-lg p-4">
                    {renderEditorContent(explanation)}
                  </div>
                </div>
              )}

              {/* Tags Section */}
              {tags && tags.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag, idx) => (
                      <Badge key={idx} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="px-6 py-4 border-t bg-gray-50">
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={onClose}>
                Close Preview
              </Button>
              <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700">
                Edit Question
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}