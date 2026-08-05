import { cn, getInitials } from '@/lib/utils/projecthub'
import { BadgeCheck } from 'lucide-react'
import type { UserMini } from '@/types/projecthub'

const COLORS = [
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-blue-100 text-blue-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-indigo-100 text-indigo-700',
]

function avatarColor(id: string) {
  const code = id.charCodeAt(0) + (id.charCodeAt(1) || 0)
  return COLORS[code % COLORS.length]
}

interface CreatorAvatarProps {
  user?: UserMini | null
  creatorId?: string
  isVerified?: boolean
  size?: 'sm' | 'md' | 'lg'
  showBadge?: boolean
  className?: string
}

const SIZES = { sm: 'h-6 w-6 text-[10px]', md: 'h-8 w-8 text-xs', lg: 'h-10 w-10 text-sm' }
const BADGE_SIZES = { sm: 'h-3 w-3 -right-0.5 -bottom-0.5', md: 'h-4 w-4 -right-0.5 -bottom-0.5', lg: 'h-5 w-5 -right-1 -bottom-1' }

export function CreatorAvatar({ user, creatorId = '', isVerified, size = 'md', showBadge = true, className }: CreatorAvatarProps) {
  const initials = getInitials(user?.firstName, user?.lastName)
  const colorClass = avatarColor(creatorId)

  return (
    <span className={cn('relative inline-flex flex-shrink-0', className)}>
      {user?.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.avatar} alt={initials} className={cn('rounded-full object-cover', SIZES[size])} />
      ) : (
        <span className={cn('inline-flex items-center justify-center rounded-full font-semibold', SIZES[size], colorClass)}>
          {initials}
        </span>
      )}
      {isVerified && showBadge && (
        <BadgeCheck className={cn('absolute text-emerald-500 bg-background rounded-full', BADGE_SIZES[size])} />
      )}
    </span>
  )
}