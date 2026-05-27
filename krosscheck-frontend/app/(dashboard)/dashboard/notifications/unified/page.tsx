// app/dashboard/notifications/unified/page.tsx
'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { unifiedNotificationsService as notificationsService, Notification, NotificationPreferences } from '@/lib/services/notifications.service'
import { userService, User } from '@/lib/services/users.service'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/system/switch'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
  Bell,
  CheckCheck,
  Archive,
  Settings,
  Mail,
  MessageSquare,
  Users,
  BookOpen,
  Award,
  Star,
  MoreVertical,
  RefreshCw,
  Loader2,
  Filter,
  ChevronDown,
  X,
  Megaphone,
  Send,
  Globe,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { formatDistanceToNow } from 'date-fns'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { EditorContentDisplay } from '@/components/ui/editor-content-display copy'

// ── Helper Functions ────────────────────────────────────────────────────────

function getNotificationIcon(type: string) {
  switch (type) {
    case 'COURSE_UPDATE':
      return <BookOpen className="h-4 w-4 text-blue-500" />
    case 'MENTION':
      return <MessageSquare className="h-4 w-4 text-purple-500" />
    case 'REPLY':
      return <MessageSquare className="h-4 w-4 text-green-500" />
    case 'ANNOUNCEMENT':
      return <Megaphone className="h-4 w-4 text-orange-500" />
    case 'PROMOTION':
      return <Star className="h-4 w-4 text-yellow-500" />
    case 'ENROLLMENT':
      return <Users className="h-4 w-4 text-indigo-500" />
    case 'COMPLETION':
      return <Award className="h-4 w-4 text-emerald-500" />
    case 'CERTIFICATE':
      return <Award className="h-4 w-4 text-amber-500" />
    default:
      return <Bell className="h-4 w-4 text-gray-500" />
  }
}

function formatTimeAgo(date: string) {
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true })
  } catch {
    return 'recently'
  }
}

// ── Notification Card Component ────────────────────────────────────────────

function NotificationCard({
  notification,
  onMarkAsRead,
  onArchive,
}: {
  notification: Notification
  onMarkAsRead: (id: string) => void
  onArchive: (id: string) => void
}) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <div
      className={`relative group transition-all duration-200 ${notification.status === 'UNREAD'
        ? 'bg-blue-50/50 border-l-4 border-l-blue-500'
        : 'hover:bg-gray-50'
        }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Card className="border-0 shadow-none rounded-none">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="shrink-0 mt-0.5">
              {getNotificationIcon(notification.type)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h4 className="text-sm font-semibold text-gray-900">
                      {notification.title}
                    </h4>
                    {notification.status === 'UNREAD' && (
                      <Badge variant="default" className="text-xs bg-blue-500">
                        New
                      </Badge>
                    )}
                  </div>
                  {/* <p className="text-sm text-gray-600 whitespace-pre-wrap">
                    {notification.message}
                  </p> */}
                  <div className="text-sm text-gray-600">
                    {notification.meta?.editorData ? (
                      <EditorContentDisplay
                        content={notification.meta.editorData}
                        format="editorjs"
                        allowBasicFormatting={true}
                      />
                    ) : (
                      <div className="whitespace-pre-line">
                        {notification.message}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                    <span>{formatTimeAgo(notification.createdAt)}</span>
                    {notification.channel === 'EMAIL' && (
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" /> Sent via email
                      </span>
                    )}
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`h-8 w-8 p-0 transition-opacity ${isHovered ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {notification.status === 'UNREAD' && (
                      <DropdownMenuItem onClick={() => onMarkAsRead(notification.id)}>
                        <CheckCheck className="h-4 w-4 mr-2" />
                        Mark as read
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => onArchive(notification.id)}>
                      <Archive className="h-4 w-4 mr-2" />
                      Archive
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ── Send Notification Dialog (Enhanced with User Search) ───────────────────

function SendNotificationDialog({
  open,
  onOpenChange,
  type,
  orgId,
  onSuccess,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  type: 'org' | 'global' | 'specific'
  orgId?: string
  onSuccess: () => void
}) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [notificationType, setNotificationType] = useState('ANNOUNCEMENT')
  const [channel, setChannel] = useState('BOTH')
  const [selectedUsers, setSelectedUsers] = useState<User[]>([])
  const [userSearchOpen, setUserSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<User[]>([])
  const [searching, setSearching] = useState(false)

  // Search users with debounce
  useEffect(() => {
    const searchUsers = async () => {
      if (type !== 'specific') return
      if (!searchQuery || searchQuery.length < 2) {
        setSearchResults([])
        return
      }

      setSearching(true)
      try {
        const results = await userService.searchUsers(searchQuery, 20, orgId)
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
  }, [searchQuery, orgId, selectedUsers, type])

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

  const handleSubmit = async () => {
    if (!title.trim() || !message.trim()) {
      toast({ title: 'Please fill in all fields', variant: 'destructive' })
      return
    }
    if (type === 'specific' && selectedUsers.length === 0) {
      toast({ title: 'Please select at least one user', variant: 'destructive' })
      return
    }

    setLoading(true)
    try {
      const meta: any = {}

      if (type === 'org' && orgId) {
        await notificationsService.sendToOrganization(orgId, {
          type: notificationType,
          title: title.trim(),
          message: message.trim(),
          channel,
          meta,
        })
        toast({ title: 'Notification sent to organization members' })
      }
      else if (type === 'global') {
        await notificationsService.sendToAllUsers({
          type: notificationType,
          title: title.trim(),
          message: message.trim(),
          channel,
          meta,
        })
        toast({ title: 'Global notification sent to all users' })
      }
      else if (type === 'specific') {
        await notificationsService.sendBulk({
          userIds: selectedUsers.map(u => u.id),
          type: notificationType,
          title: title.trim(),
          message: message.trim(),
          channel,
          meta,
        })
        toast({ title: `Notification sent to ${selectedUsers.length} user(s)` })
      }

      onSuccess()
      onOpenChange(false)
      setTitle('')
      setMessage('')
      setSelectedUsers([])
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {type === 'org' ? 'Send to Organization' : type === 'global' ? 'Send to All Users' : 'Send to Specific Users'}
          </DialogTitle>
          <DialogDescription>
            {type === 'org'
              ? 'Send an announcement to all members of this organization'
              : type === 'global'
                ? 'Send a global announcement to all platform users'
                : 'Send to selected users'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Notification Type</Label>
            <Select value={notificationType} onValueChange={setNotificationType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ANNOUNCEMENT">📢 Announcement</SelectItem>
                <SelectItem value="COURSE_UPDATE">📚 Course Update</SelectItem>
                <SelectItem value="PROMOTION">🎉 Promotion</SelectItem>
                <SelectItem value="SYSTEM">⚙️ System</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {type === 'specific' && (
            <div className="space-y-2">
              <Label>Select Users</Label>
              <Popover open={userSearchOpen} onOpenChange={setUserSearchOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" role="combobox" className="w-full justify-between">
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
                            <CheckCheck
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

              {selectedUsers.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {selectedUsers.map((user) => (
                    <Badge key={user.id} variant="secondary" className="gap-1 pl-2">
                      {getUserDisplayName(user)}
                      <button onClick={() => removeUser(user.id)} className="ml-1 hover:text-red-500">
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label>Channel</Label>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="BOTH">In-app + Email</SelectItem>
                <SelectItem value="IN_APP_ONLY">In-app only</SelectItem>
                <SelectItem value="EMAIL_ONLY">Email only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              placeholder="Notification title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Message</Label>
            <Textarea
              placeholder="Notification message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
            Send Notification
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Preferences Tab ────────────────────────────────────────────────────────

function PreferencesTab({ orgId }: { orgId?: string }) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    emailNotifications: true,
    emailDigest: 'INSTANT',
    emailOnCourseUpdate: true,
    emailOnMention: true,
    emailOnReply: true,
    emailOnAnnouncement: true,
    inAppNotifications: true,
  })

  useEffect(() => {
    const load = async () => {
      try {
        const data = await notificationsService.getPreferences(orgId)
        setPreferences(data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [orgId])

  const handleToggle = async (key: keyof NotificationPreferences, value: boolean | string) => {
    setSaving(true)
    try {
      await notificationsService.updatePreferences(orgId || '', { [key]: value })
      setPreferences((prev) => ({ ...prev, [key]: value as any }))
      toast({ title: 'Preferences updated' })
    } catch (err) {
      toast({ title: 'Failed to update', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-16 rounded-lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Email Settings</CardTitle>
          <CardDescription>Configure how you receive email notifications</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Email Notifications</p>
              <p className="text-sm text-gray-500">Receive notifications via email</p>
            </div>
            <Switch
              checked={preferences.emailNotifications}
              onCheckedChange={(v) => handleToggle('emailNotifications', v)}
              disabled={saving}
            />
          </div>

          {preferences.emailNotifications && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Email Digest</p>
                  <p className="text-sm text-gray-500">How often to send email summaries</p>
                </div>
                <Select
                  value={preferences.emailDigest}
                  onValueChange={(v) => handleToggle('emailDigest', v)}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INSTANT">Instant</SelectItem>
                    <SelectItem value="DAILY">Daily</SelectItem>
                    <SelectItem value="WEEKLY">Weekly</SelectItem>
                    <SelectItem value="NEVER">Never</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="border-t pt-4 space-y-3">
                <p className="text-sm font-medium text-gray-700">Notify me about:</p>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Course Updates</span>
                  <Switch
                    checked={preferences.emailOnCourseUpdate}
                    onCheckedChange={(v) => handleToggle('emailOnCourseUpdate', v)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Mentions</span>
                  <Switch
                    checked={preferences.emailOnMention}
                    onCheckedChange={(v) => handleToggle('emailOnMention', v)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Replies to my posts</span>
                  <Switch
                    checked={preferences.emailOnReply}
                    onCheckedChange={(v) => handleToggle('emailOnReply', v)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Announcements</span>
                  <Switch
                    checked={preferences.emailOnAnnouncement}
                    onCheckedChange={(v) => handleToggle('emailOnAnnouncement', v)}
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">In-App Settings</CardTitle>
          <CardDescription>Configure in-app notification preferences</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">In-App Notifications</p>
              <p className="text-sm text-gray-500">Show notifications within the app</p>
            </div>
            <Switch
              checked={preferences.inAppNotifications}
              onCheckedChange={(v) => handleToggle('inAppNotifications', v)}
              disabled={saving}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Notifications Tab ─────────────────────────────────────────────────────

function NotificationsTab({ orgId }: { orgId?: string }) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [unreadCount, setUnreadCount] = useState(0)
  const [total, setTotal] = useState(0)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [page, setPage] = useState(0)
  const limit = 20

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const result = await notificationsService.getNotifications({
        orgId,
        status: filter === 'unread' ? 'UNREAD' : undefined,
        limit,
        offset: page * limit,
      })
      setNotifications(result.data)
      setTotal(result.total)
      setUnreadCount(result.unreadCount)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [orgId, filter, page])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationsService.markAsRead(id)
      fetchNotifications()
    } catch (err) {
      console.error(err)
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsService.markAllAsRead(orgId)
      fetchNotifications()
    } catch (err) {
      console.error(err)
    }
  }

  const handleArchive = async (id: string) => {
    try {
      await notificationsService.archive(id)
      fetchNotifications()
    } catch (err) {
      console.error(err)
    }
  }

  const hasMore = (page + 1) * limit < total

  return (
    <div className="space-y-4">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-sm">
            {unreadCount} unread
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFilter(filter === 'all' ? 'unread' : 'all')}
          >
            <Filter className="h-4 w-4 mr-2" />
            {filter === 'all' ? 'Show unread only' : 'Show all'}
          </Button>
        </div>
        {unreadCount > 0 && (
          <Button variant="ghost" size="sm" onClick={handleMarkAllAsRead}>
            <CheckCheck className="h-4 w-4 mr-2" />
            Mark all as read
          </Button>
        )}
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-12">
          <Bell className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No notifications</p>
          <p className="text-sm text-gray-400 mt-1">
            {filter === 'unread' ? "You've read all your notifications" : "You don't have any notifications yet"}
          </p>
        </div>
      ) : (
        <>
          <div className="divide-y divide-gray-100 border rounded-lg overflow-hidden">
            {notifications.map((notification) => (
              <NotificationCard
                key={notification.id}
                notification={notification}
                onMarkAsRead={handleMarkAsRead}
                onArchive={handleArchive}
              />
            ))}
          </div>

          {/* Pagination */}
          {hasMore && (
            <div className="flex justify-center pt-4">
              <Button
                variant="outline"
                onClick={() => setPage((p) => p + 1)}
                disabled={loading}
              >
                Load more
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function NotificationsPage() {
  const { org: activeOrg, permissions } = useAuth()
  const [activeTab, setActiveTab] = useState('notifications')
  const [sendDialogOpen, setSendDialogOpen] = useState(false)
  const [sendType, setSendType] = useState<'org' | 'global' | 'specific'>('org')
  const [refreshKey, setRefreshKey] = useState(0)

  const canSendToOrg = permissions?.includes('notification:send_to_org')
  const canSendGlobal = permissions?.includes('notification:send_global')
  const canSendToUsers = permissions?.includes('notification:send_to_users')

  const handleSendSuccess = () => {
    setRefreshKey((prev) => prev + 1)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
            <p className="text-sm text-gray-500 mt-1">
              Stay updated with your activity and announcements
            </p>
          </div>
          <div className="flex gap-2">
            {(canSendToOrg || canSendGlobal || canSendToUsers) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Send className="h-4 w-4 mr-2" />
                    Send Notification
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {canSendToOrg && activeOrg && (
                    <DropdownMenuItem onClick={() => { setSendType('org'); setSendDialogOpen(true) }}>
                      <Users className="h-4 w-4 mr-2" />
                      Send to {activeOrg.name}
                    </DropdownMenuItem>
                  )}
                  {canSendToUsers && (
                    <DropdownMenuItem onClick={() => { setSendType('specific'); setSendDialogOpen(true) }}>
                      <Users className="h-4 w-4 mr-2" />
                      Send to Specific Users
                    </DropdownMenuItem>
                  )}
                  {canSendGlobal && (
                    <DropdownMenuItem onClick={() => { setSendType('global'); setSendDialogOpen(true) }}>
                      <Globe className="h-4 w-4 mr-2" />
                      Send to All Users
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button variant="outline" size="icon" onClick={() => setRefreshKey((prev) => prev + 1)}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="notifications" className="gap-2">
              <Bell className="h-4 w-4" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="preferences" className="gap-2">
              <Settings className="h-4 w-4" />
              Preferences
            </TabsTrigger>
          </TabsList>

          <TabsContent value="notifications">
            <NotificationsTab key={refreshKey} orgId={activeOrg?.id} />
          </TabsContent>

          <TabsContent value="preferences">
            <PreferencesTab orgId={activeOrg?.id} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Send Notification Dialog */}
      <SendNotificationDialog
        open={sendDialogOpen}
        onOpenChange={setSendDialogOpen}
        type={sendType}
        orgId={activeOrg?.id}
        onSuccess={handleSendSuccess}
      />
    </div>
  )
}