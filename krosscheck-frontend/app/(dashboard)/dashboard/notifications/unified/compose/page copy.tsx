// app/dashboard/notifications/compose/page.tsx
'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { userService, User } from '@/lib/services/users.service'
import { unifiedNotificationsService } from '@/lib/services/notifications.service'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Separator } from '@/components/system/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/system/alert-dialog'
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
} from '@/components/system/popover'
import {
  Users,
  Globe,
  Mail,
  Bell,
  Send,
  Loader2,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  UserPlus,
  Building2,
  Megaphone,
  MessageSquare,
  Star,
  BookOpen,
  Award,
  ChevronDown,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { useToast } from '@/components/ui/use-toast'
import { cn } from '@/lib/utils'

// Notification types with icons and colors
const NOTIFICATION_TYPES = [
  { value: 'ANNOUNCEMENT', label: 'Announcement', icon: Megaphone, color: 'bg-orange-100 text-orange-700', borderColor: 'border-orange-200' },
  { value: 'COURSE_UPDATE', label: 'Course Update', icon: BookOpen, color: 'bg-blue-100 text-blue-700', borderColor: 'border-blue-200' },
  { value: 'PROMOTION', label: 'Promotion', icon: Star, color: 'bg-yellow-100 text-yellow-700', borderColor: 'border-yellow-200' },
  { value: 'MENTION', label: 'Mention', icon: MessageSquare, color: 'bg-purple-100 text-purple-700', borderColor: 'border-purple-200' },
  { value: 'COMPLETION', label: 'Completion', icon: Award, color: 'bg-green-100 text-green-700', borderColor: 'border-green-200' },
  { value: 'SYSTEM', label: 'System', icon: AlertCircle, color: 'bg-gray-100 text-gray-700', borderColor: 'border-gray-200' },
]

// Channel options
const CHANNELS = [
  { value: 'BOTH', label: 'In-app + Email', description: 'Send both in-app notification and email' },
  { value: 'IN_APP_ONLY', label: 'In-app Only', description: 'Only show in notification center' },
  { value: 'EMAIL_ONLY', label: 'Email Only', description: 'Only send via email' },
]

// Recipient types
const RECIPIENT_TYPES = [
  { value: 'organization', label: 'Organization Members', icon: Building2, description: 'Send to all members of an organization' },
  { value: 'all_users', label: 'All Users', icon: Globe, description: 'Send to every user on the platform (Admin only)' },
  { value: 'specific_users', label: 'Specific Users', icon: UserPlus, description: 'Send to selected users' },
]

export default function ComposeNotificationPage() {
  const { org: activeOrg, permissions } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  // Form state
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
  
  // UI state
  const [sending, setSending] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  
  // Check permissions
  const canSendToOrg = permissions?.includes('notification:send_to_org')
  const canSendGlobal = permissions?.includes('notification:send_global')
  
  // Filter available recipient types based on permissions
  const availableRecipientTypes = RECIPIENT_TYPES.filter(type => {
    if (type.value === 'all_users') return canSendGlobal
    if (type.value === 'organization') return canSendToOrg
    return true
  })

  // Search users with debounce
  useEffect(() => {
    const searchUsers = async () => {
      if (!searchQuery || searchQuery.length < 2) {
        setSearchResults([])
        return
      }
      
      setSearching(true)
      try {
        const results = await userService.searchUsers(searchQuery, 20, activeOrg?.id)
        // Filter out already selected users
        const filtered = results.filter(user => !selectedUsers.some(u => u.id === user.id))
        setSearchResults(filtered)
      } catch (error) {
        console.error('Failed to search users:', error)
      } finally {
        setSearching(false)
      }
    }

    const debounce = setTimeout(searchUsers, 300)
    return () => clearTimeout(debounce)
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
    if (user.firstName) {
      return `${user.firstName} ${user.lastName || ''}`.trim()
    }
    return user.email
  }

  // Send notification using the service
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

      if (recipientType === 'organization') {
        await unifiedNotificationsService.sendToOrganization(selectedOrgId, {
          type: notificationType,
          title: title.trim(),
          message: message.trim(),
          channel,
          meta,
        })
        toast({ title: 'Notification sent to organization members' })
      } 
      else if (recipientType === 'all_users') {
        await unifiedNotificationsService.sendToAllUsers({
          type: notificationType,
          title: title.trim(),
          message: message.trim(),
          channel,
          meta,
        })
        toast({ title: 'Global notification sent to all users' })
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
        toast({ title: `Notification sent to ${selectedUsers.length} user(s)` })
      }

      setShowConfirm(false)
      router.push('/dashboard/notifications')
    } catch (err: any) {
      toast({
        title: 'Failed to send',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSending(false)
    }
  }

  const selectedType = NOTIFICATION_TYPES.find(t => t.value === notificationType)
  const SelectedIcon = selectedType?.icon || Megaphone

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard/notifications">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Compose Notification</h1>
            <p className="text-sm text-gray-500 mt-0.5">Send announcements to users</p>
          </div>
        </div>

        <div className="grid gap-6">
          {/* Recipient Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5" />
                Who will receive this?
              </CardTitle>
              <CardDescription>Select the audience for your notification</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={recipientType} onValueChange={setRecipientType} className="space-y-3">
                {availableRecipientTypes.map((type) => {
                  const Icon = type.icon
                  return (
                    <div
                      key={type.value}
                      className={`flex items-start gap-3 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                        recipientType === type.value
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setRecipientType(type.value)}
                    >
                      <RadioGroupItem value={type.value} id={type.value} className="mt-0.5" />
                      <div className="flex-1">
                        <label htmlFor={type.value} className="flex items-center gap-2 font-medium cursor-pointer">
                          <Icon className="h-4 w-4 text-gray-500" />
                          {type.label}
                        </label>
                        <p className="text-sm text-gray-500 mt-0.5">{type.description}</p>
                      </div>
                    </div>
                  )
                })}
              </RadioGroup>

              {/* Organization Selector */}
              {recipientType === 'organization' && (
                <div className="mt-4 pt-4 border-t">
                  <Label>Select Organization</Label>
                  <Select value={selectedOrgId} onValueChange={setSelectedOrgId}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Choose organization" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={activeOrg?.id || ''}>{activeOrg?.name || 'Current Organization'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Specific Users Selector - Multi-select with search */}
              {recipientType === 'specific_users' && (
                <div className="mt-4 pt-4 border-t space-y-4">
                  <Label>Select Users</Label>
                  <Popover open={userSearchOpen} onOpenChange={setUserSearchOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={userSearchOpen}
                        className="w-full justify-between"
                      >
                        {selectedUsers.length > 0
                          ? `${selectedUsers.length} user(s) selected`
                          : "Search and select users..."}
                        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput
                          placeholder="Search by name or email..."
                          value={searchQuery}
                          onValueChange={setSearchQuery}
                        />
                        <CommandList>
                          {searching && (
                            <div className="flex justify-center py-4">
                              <Loader2 className="h-4 w-4 animate-spin" />
                            </div>
                          )}
                          <CommandEmpty>No users found.</CommandEmpty>
                          <CommandGroup>
                            {searchResults.map((user) => (
                              <CommandItem
                                key={user.id}
                                value={user.id}
                                onSelect={() => addUser(user)}
                              >
                                <CheckCircle
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedUsers.some(u => u.id === user.id)
                                      ? "opacity-100"
                                      : "opacity-0"
                                  )}
                                />
                                <div className="flex-1">
                                  <p className="font-medium">{getUserDisplayName(user)}</p>
                                  <p className="text-xs text-gray-500">{user.email}</p>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  {/* Selected Users Tags */}
                  {selectedUsers.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedUsers.map((user) => (
                        <Badge key={user.id} variant="secondary" className="gap-1 pl-2">
                          {getUserDisplayName(user)}
                          <button
                            onClick={() => removeUser(user.id)}
                            className="ml-1 hover:text-red-500"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Rest of the form remains the same... */}
          {/* Notification Type */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Megaphone className="h-5 w-5" />
                Notification Type
              </CardTitle>
              <CardDescription>Choose the category of this notification</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {NOTIFICATION_TYPES.map((type) => {
                  const Icon = type.icon
                  const isSelected = notificationType === type.value
                  return (
                    <button
                      key={type.value}
                      onClick={() => setNotificationType(type.value)}
                      className={`flex items-center gap-2 p-3 rounded-lg border-2 transition-all ${
                        isSelected
                          ? `${type.color} border-current`
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="text-sm font-medium">{type.label}</span>
                      {isSelected && <CheckCircle className="h-4 w-4 ml-auto" />}
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* Message Content */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Message Content
              </CardTitle>
              <CardDescription>Write what you want to communicate</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Title</Label>
                <Input
                  placeholder="e.g., Important Course Update"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Message</Label>
                <Textarea
                  placeholder="Write your message here..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={6}
                  className="mt-1 resize-none"
                />
              </div>
              <Separator />
              <div>
                <Label>Action Button (Optional)</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  <Input
                    placeholder="Button text (e.g., View Details)"
                    value={actionText}
                    onChange={(e) => setActionText(e.target.value)}
                  />
                  <Input
                    placeholder="Button URL (e.g., /dashboard/courses)"
                    value={actionUrl}
                    onChange={(e) => setActionUrl(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Delivery Channel */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Send className="h-5 w-5" />
                Delivery Method
              </CardTitle>
              <CardDescription>How should this notification be delivered?</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={channel} onValueChange={setChannel} className="space-y-3">
                {CHANNELS.map((ch) => (
                  <div
                    key={ch.value}
                    className={`flex items-start gap-3 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                      channel === ch.value
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setChannel(ch.value)}
                  >
                    <RadioGroupItem value={ch.value} id={ch.value} className="mt-0.5" />
                    <div className="flex-1">
                      <label htmlFor={ch.value} className="font-medium cursor-pointer">
                        {ch.label}
                      </label>
                      <p className="text-sm text-gray-500">{ch.description}</p>
                    </div>
                  </div>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Preview</CardTitle>
              <CardDescription>How your notification will appear</CardDescription>
            </CardHeader>
            <CardContent>
              <div className={`rounded-lg border ${selectedType?.borderColor} p-4`}>
                <div className="flex items-start gap-3">
                  <div className={`rounded-full p-2 ${selectedType?.color}`}>
                    <SelectedIcon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-gray-900">
                        {title || 'Your Title Here'}
                      </span>
                      <Badge variant="outline" className={selectedType?.color}>
                        {selectedType?.label}
                      </Badge>
                    </div>
                    <p className="text-gray-600 mt-1">
                      {message || 'Your message will appear here...'}
                    </p>
                    {(actionUrl || actionText) && (
                      <div className="mt-3">
                        <span className="text-sm text-blue-600">
                          🔗 {actionText || 'View Details'}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        {channel === 'BOTH' ? <><Mail className="h-3 w-3" /> + <Bell className="h-3 w-3" /></> : channel === 'EMAIL_ONLY' ? <Mail className="h-3 w-3" /> : <Bell className="h-3 w-3" />}
                        {channel === 'BOTH' ? 'In-app + Email' : channel === 'EMAIL_ONLY' ? 'Email only' : 'In-app only'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Link href="/dashboard/notifications">
              <Button variant="outline">Cancel</Button>
            </Link>
            <Button
              onClick={() => setShowConfirm(true)}
              disabled={!title.trim() || !message.trim() || (recipientType === 'specific_users' && selectedUsers.length === 0)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Send className="h-4 w-4 mr-2" />
              Send Notification
            </Button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send Notification</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to send this notification?
              {recipientType === 'organization' && (
                <p className="mt-2 text-sm font-medium text-orange-600">
                  This will be sent to all members of the selected organization.
                </p>
              )}
              {recipientType === 'all_users' && (
                <p className="mt-2 text-sm font-medium text-orange-600">
                  This will be sent to EVERY user on the platform.
                </p>
              )}
              {recipientType === 'specific_users' && (
                <p className="mt-2 text-sm font-medium text-blue-600">
                  This will be sent to {selectedUsers.length} selected user(s).
                </p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="rounded-lg bg-gray-50 p-3 text-sm">
            <p className="font-medium">Preview:</p>
            <p className="text-gray-600 mt-1">{title}</p>
            <p className="text-gray-500 text-xs mt-1 line-clamp-2">{message}</p>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={sending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSend} disabled={sending}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
              Send Now
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}