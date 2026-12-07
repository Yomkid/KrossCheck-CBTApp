// app/dashboard/notifications/compose/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { OutputData } from '@editorjs/editorjs'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { userService, User } from '@/lib/services/users'
import { unifiedNotificationsService } from '@/lib/services/notifications.service'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Users,
  Globe,
  Send,
  Loader2,
  ArrowLeft,
  Check,
  UserPlus,
  Building2,
  Megaphone,
  MessageSquare,
  Star,
  BookOpen,
  Award,
  AlertCircle,
  ChevronDown,
  X,
  CheckCircle2,
} from 'lucide-react'
import Link from 'next/link'
import { useToast } from '@/components/ui/use-toast'
import { cn } from '@/lib/utils'
import { EditorJSEditor } from '@/components/ui/editorjs/editorjs-editor'
import { EditorContentDisplay } from '@/components/ui/editor-content-display'
import { convertEditorJsToHtml } from '@/lib/utils/editorjs-to-html'

const NOTIFICATION_TYPES = [
  { value: 'ANNOUNCEMENT', label: 'Announcement', icon: Megaphone },
  { value: 'COURSE_UPDATE', label: 'Course Update', icon: BookOpen },
  { value: 'PROMOTION', label: 'Promotion', icon: Star },
  { value: 'MENTION', label: 'Mention', icon: MessageSquare },
  { value: 'COMPLETION', label: 'Completion', icon: Award },
  { value: 'SYSTEM', label: 'System', icon: AlertCircle },
]

const CHANNELS = [
  { value: 'BOTH', label: 'In-app + Email' },
  { value: 'IN_APP_ONLY', label: 'In-app only' },
  { value: 'EMAIL_ONLY', label: 'Email only' },
]

const RECIPIENT_TYPES = [
  { value: 'organization', label: 'Organization members', icon: Building2 },
  { value: 'all_users', label: 'All users', icon: Globe },
  { value: 'specific_users', label: 'Specific users', icon: UserPlus },
]

export default function ComposeNotificationPage() {
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  const [recipientType, setRecipientType] = useState('organization')
  const [selectedOrgId, setSelectedOrgId] = useState(activeOrg?.id || '')
  const [selectedUsers, setSelectedUsers] = useState<User[]>([])
  const [userSearchOpen, setUserSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<User[]>([])
  const [searching, setSearching] = useState(false)
  const [notificationType, setNotificationType] = useState('ANNOUNCEMENT')
  const [channel, setChannel] = useState('BOTH')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [actionUrl, setActionUrl] = useState('')
  const [actionText, setActionText] = useState('')
  const [sending, setSending] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [messageEditorData, setMessageEditorData] = useState<OutputData | undefined>(undefined)

  useEffect(() => {
    const searchUsers = async () => {
      if (!searchQuery || searchQuery.length < 2) {
        setSearchResults([])
        return
      }
      setSearching(true)
      try {
        if (!activeOrg?.id) {
          setSearchResults([])
          return
        }

        const results = await userService.searchUsers(searchQuery, 20, activeOrg.id)
        const filtered = results.filter(user => !selectedUsers.some(u => u.id === user.id))
        setSearchResults(filtered)
      } catch (error) {
        console.error('Failed to search users:', error)
      } finally {
        setSearching(false)
      }
    }
    const timer = setTimeout(searchUsers, 300)
    return () => clearTimeout(timer)
  }, [searchQuery, activeOrg?.id, selectedUsers])

  const addUser = (user: User) => {
    if (!selectedUsers.some(u => u.id === user.id)) {
      setSelectedUsers([...selectedUsers, user])
    }
    setSearchQuery('')
    setSearchResults([])
    setUserSearchOpen(false)
  }

  const removeUser = (userId: string) => {
    setSelectedUsers(selectedUsers.filter(u => u.id !== userId))
  }

  const getUserDisplayName = (user: User) => {
    if (user.firstName) return `${user.firstName} ${user.lastName || ''}`.trim()
    return user.email
  }

  const handleSend = async () => {
    if (!title.trim()) {
      toast({ title: 'Title is required', variant: 'destructive' })
      return
    }
    if (!message.trim()) {
      toast({ title: 'Message is required', variant: 'destructive' })
      return
    }

    setSending(true)
    try {
      const meta: any = {}
      if (actionUrl) meta.actionUrl = actionUrl
      if (actionText) meta.actionText = actionText
      if (messageEditorData) meta.editorData = messageEditorData  // ✅ Store for in-app
      if (messageEditorData) meta.messageHtml = convertEditorJsToHtml(messageEditorData, true)  // ✅ Store HTML for email

      if (recipientType === 'organization') {
        await unifiedNotificationsService.sendToOrganization(selectedOrgId, {
          type: notificationType,
          title: title.trim(),
          message: message.trim(),
          channel,
          meta,
        })
        toast({ title: 'Notification sent' })
      }
      else if (recipientType === 'all_users') {
        await unifiedNotificationsService.sendToAllUsers({
          type: notificationType,
          title: title.trim(),
          message: message.trim(),
          channel,
          meta,
        })
        toast({ title: 'Notification sent to all users' })
      }
      else if (recipientType === 'specific_users' && selectedUsers.length > 0) {
        await unifiedNotificationsService.sendBulk({
          userIds: selectedUsers.map(u => u.id),
          type: notificationType,
          title: title.trim(),
          message: message.trim(),
          channel,
          meta,
        })
        toast({ title: `Sent to ${selectedUsers.length} user(s)` })
      }

      setShowConfirm(false)
      router.push('/dashboard/notifications')
    } catch (err: any) {
      toast({
        title: 'Failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive'
      })
    } finally {
      setSending(false)
    }
  }

  const selectedType = NOTIFICATION_TYPES.find(t => t.value === notificationType)
  const SelectedIcon = selectedType?.icon || Megaphone

  // Replace your current extractPlainText with this:
  function extractPlainText(data: OutputData): string {
    if (!data?.blocks) return ''
    return data.blocks
      .map(block => {
        switch (block.type) {
          case 'paragraph':
            return block.data.text || ''
          case 'header':
            return block.data.text || ''
          case 'list': {
            // ✅ FIX: EditorJS list items are objects like { content: "text", items: [] }
            const items = block.data.items || []
            const isOrdered = block.data.style === 'ordered'
            return items
              .map((item: any, idx: number) => {
                // Extract string from object
                const itemText = typeof item === 'string'
                  ? item
                  : (item.content || item.text || '')
                const prefix = isOrdered ? `${idx + 1}.` : '•'
                return `${prefix} ${itemText}`
              })
              .join('\n')
          }
          case 'code':
            return block.data.code || ''
          case 'quote':
            return block.data.text || ''
          default:
            return block.data.text || ''
        }
      })
      .filter(Boolean)
      .join('\n')
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-2xl mx-auto px-4 py-8 bg-white">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <Link href="/dashboard/notifications">
            <Button variant="ghost" size="sm" className="p-0 h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-medium text-gray-900">New notification</h1>
            <p className="text-sm text-gray-500 mt-0.5">Send announcements to users</p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Recipient Type - All options shown, API handles permission errors */}
          <div>
            <Label className="text-sm font-medium text-gray-700 mb-2 block">Send to</Label>
            <div className="flex flex-wrap gap-2">
              {RECIPIENT_TYPES.map((type) => {
                const Icon = type.icon
                const isSelected = recipientType === type.value
                return (
                  <button
                    key={type.value}
                    onClick={() => setRecipientType(type.value)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-md text-sm transition-colors",
                      isSelected
                        ? "bg-gray-900 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {type.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Organization Selector */}
          {recipientType === 'organization' && (
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-1 block">Organization</Label>
              <Select value={selectedOrgId} onValueChange={setSelectedOrgId}>
                <SelectTrigger className="w-full bg-gray-50 border-0 h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={activeOrg?.id || ''}>{activeOrg?.name || 'Current Organization'}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* User Selector */}
          {recipientType === 'specific_users' && (
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-1 block">Select users</Label>
              <Popover open={userSearchOpen} onOpenChange={setUserSearchOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between bg-gray-50 border-0 h-10 font-normal">
                    {selectedUsers.length > 0
                      ? `${selectedUsers.length} user(s) selected`
                      : "Search users..."}
                    <ChevronDown className="ml-2 h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Type name or email..." value={searchQuery} onValueChange={setSearchQuery} />
                    <CommandList>
                      {searching && (
                        <div className="flex justify-center py-4">
                          <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                        </div>
                      )}
                      <CommandEmpty>No users found.</CommandEmpty>
                      <CommandGroup>
                        {searchResults.map((user) => (
                          <CommandItem key={user.id} value={user.id} onSelect={() => addUser(user)}>
                            <Check className={cn("mr-2 h-4 w-4", selectedUsers.some(u => u.id === user.id) ? "opacity-100" : "opacity-0")} />
                            <div className="flex-1">
                              <p className="text-sm">{getUserDisplayName(user)}</p>
                              <p className="text-xs text-gray-500">{user.email}</p>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {selectedUsers.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {selectedUsers.map((user) => (
                    <Badge key={user.id} variant="secondary" className="bg-gray-100 text-gray-700 font-normal pl-2">
                      {getUserDisplayName(user)}
                      <button onClick={() => removeUser(user.id)} className="ml-1 text-gray-400 hover:text-gray-600">
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Notification Type */}
          <div>
            <Label className="text-sm font-medium text-gray-700 mb-2 block">Type</Label>
            <div className="flex flex-wrap gap-2">
              {NOTIFICATION_TYPES.map((type) => {
                const Icon = type.icon
                const isSelected = notificationType === type.value
                return (
                  <button
                    key={type.value}
                    onClick={() => setNotificationType(type.value)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition-colors",
                      isSelected
                        ? "bg-gray-900 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {type.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Channel */}
          <div>
            <Label className="text-sm font-medium text-gray-700 mb-2 block">Delivery</Label>
            <div className="flex flex-wrap gap-2">
              {CHANNELS.map((ch) => (
                <button
                  key={ch.value}
                  onClick={() => setChannel(ch.value)}
                  className={cn(
                    "px-3 py-1.5 rounded-md text-sm transition-colors",
                    channel === ch.value
                      ? "bg-gray-900 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  )}
                >
                  {ch.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <Label className="text-sm font-medium text-gray-700 mb-1 block">Title</Label>
            <Input
              placeholder="Notification title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-gray-50 border-0 h-10"
            />
          </div>

          {/* Message */}
          <div>
            <Label className="text-sm font-medium text-gray-700 mb-1 block">Message</Label>
            <EditorJSEditor
              value={messageEditorData}
              onChange={(data) => {
                setMessageEditorData(data)
                const plainText = extractPlainText(data)
                setMessage(plainText)
              }}
              placeholder="Write your message..."
              height={250}
            />
          </div>

          {/* Optional Action Button */}
          <div className="border-t border-gray-100 pt-4">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-500">Optional action button</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="Button text"
                value={actionText}
                onChange={(e) => setActionText(e.target.value)}
                className="bg-gray-50 border-0 h-10 text-sm"
              />
              <Input
                placeholder="Button URL"
                value={actionUrl}
                onChange={(e) => setActionUrl(e.target.value)}
                className="bg-gray-50 border-0 h-10 text-sm"
              />
            </div>
          </div>

          {/* Preview */}
          <div className="border border-gray-100 rounded-md p-4 bg-gray-50/30">
            <p className="text-xs text-gray-400 mb-3">PREVIEW</p>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 rounded-md bg-gray-100 flex items-center justify-center">
                  <SelectedIcon className="h-4 w-4 text-gray-600" />
                </div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-gray-900">
                    {title || 'Title'}
                  </span>
                  <span className="text-xs text-gray-400 px-1.5 py-0.5 bg-gray-100 rounded">
                    {selectedType?.label}
                  </span>
                </div>

                {/* Preview — use EditorContentDisplay with messageEditorData */}
                {messageEditorData?.blocks?.length ? (
                  <EditorContentDisplay
                    content={messageEditorData}
                    format="editorjs"
                    allowBasicFormatting={true}
                    className="text-sm text-gray-600"
                  />
                ) : (
                  <p className="text-sm text-gray-600 whitespace-pre-line">
                    {message || 'Your message will appear here...'}
                  </p>
                )}

                {(actionUrl || actionText) && (
                  <div className="mt-2">
                    <span className="text-xs text-blue-600">
                      → {actionText || 'View details'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4">
            <Link href="/dashboard/notifications">
              <Button variant="ghost" className="text-gray-500">Cancel</Button>
            </Link>
            <Button
              onClick={() => setShowConfirm(true)}
              disabled={!title.trim() || !message.trim() || (recipientType === 'specific_users' && selectedUsers.length === 0)}
              className="bg-gray-900 hover:bg-gray-800 text-white px-6"
            >
              <Send className="h-4 w-4 mr-2" />
              Send
            </Button>
          </div>
        </div>
      </div>

      {/* Confirm Dialog */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-white rounded-md w-full max-w-md p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Send notification?</h3>
            <p className="text-sm text-gray-500 mb-4">
              This will be sent to {recipientType === 'organization' ? 'organization members' : recipientType === 'all_users' ? 'all platform users' : `${selectedUsers.length} selected user(s)`}.
            </p>
            <div className="bg-gray-50 p-3 rounded-md mb-6">
              <p className="text-sm font-medium text-gray-900">{title || 'Title'}</p>
              <p className="text-sm text-gray-600 mt-1 line-clamp-2">{message || 'Message'}</p>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setShowConfirm(false)} disabled={sending}>
                Cancel
              </Button>
              <Button onClick={handleSend} disabled={sending} className="bg-gray-900 hover:bg-gray-800">
                {sending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                Send now
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}