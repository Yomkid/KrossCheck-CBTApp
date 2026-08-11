'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import {
Search,
Menu,
ShoppingCart,
User,
UserRound,
FolderKanban,
ClipboardList,
ShoppingBag,
Bookmark,
Settings,
CreditCard,
CircleHelp,
LogOut,
ChevronDown,
} from 'lucide-react'

import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { useAuth } from '@/contexts/AuthContext'
import { Icons } from '../icons'

interface HeaderProps {
onMenuClick: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
const { user } = useAuth()

const [profileOpen, setProfileOpen] = useState(false)
const profileRef = useRef<HTMLDivElement>(null)

const firstName = user?.firstName?.trim() || ''
const lastName = user?.lastName?.trim() || ''

const fullName = [lastName, firstName]
.filter(Boolean)
.join(', ')

/*

* Close dropdown when clicking outside.
  */
  useEffect(() => {
  const handleClickOutside = (event: MouseEvent) => {
  if (
  profileRef.current &&
  !profileRef.current.contains(event.target as Node)
  ) {
  setProfileOpen(false)
  }
  }


document.addEventListener('mousedown', handleClickOutside)



return () => {
  document.removeEventListener('mousedown', handleClickOutside)
}


}, [])

/*

* Close dropdown when pressing Escape.
  */
  useEffect(() => {
  const handleEscape = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
  setProfileOpen(false)
  }
  }


document.addEventListener('keydown', handleEscape)



return () => {
  document.removeEventListener('keydown', handleEscape)
}


}, [])

const closeProfileMenu = () => {
setProfileOpen(false)
}

return ( <header className="w-full border-b border-slate-200 bg-white"> <div className="mx-auto flex h-16 w-full items-center px-4 sm:px-6 lg:px-0">


    {/* Logo */}
    <Link
      href="/projecthub"
      className="flex shrink-0 items-center gap-2.5"
    >
      <span className="flex items-center justify-center">
        <Icons.projectHubLogo />
      </span>

      <span className="border-l border-slate-200 pl-2.5 text-[18px] font-bold tracking-[-0.03em] text-slate-900 sm:text-[20px]">
        ProjectHub
      </span>
    </Link>

    {/* Desktop Search */}
    <div className="ml-8 hidden md:block lg:ml-12">
      <div className="relative w-[260px] lg:w-[300px]">
        <Search className="absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

        <Input
          placeholder="Search projects, topics, creators..."
          className="
            h-9
            w-full
            rounded-none
            border-0
            border-b
            border-slate-300
            bg-transparent
            pl-7
            pr-2
            text-sm
            shadow-none
            outline-none
            ring-0
            placeholder:text-slate-400
            focus:border-slate-500
            focus:bg-transparent
            focus:outline-none
            focus:ring-0
          "
        />
      </div>
    </div>

    {/* Right Actions */}
    <div className="ml-auto flex items-center gap-1 sm:gap-2">

      {/* Mobile Search */}
      <Button
        variant="ghost"
        size="sm"
        className="h-10 w-10 p-0 md:hidden"
        aria-label="Search"
      >
        <Search className="h-5 w-5 text-slate-600" />
      </Button>

      {/* Desktop Post Request */}
      <Button
        asChild
        size="sm"
        className="hidden h-9 rounded-lg px-4 lg:inline-flex"
      >
        <Link href="/projecthub/requests/new">
          Post request
        </Link>
      </Button>

      {/* Cart */}
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="h-10 w-10 rounded-lg p-0 hover:bg-slate-100"
        aria-label="Shopping cart"
      >
        <Link href="/projecthub/cart">
          <ShoppingCart className="h-5 w-5 text-slate-600" />
        </Link>
      </Button>

      {/* =========================================
          PROFILE DROPDOWN
      ========================================== */}
      {user ? (
        <div
          ref={profileRef}
          className="relative"
        >
          {/* Profile Trigger */}
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="
              flex
              items-center
              gap-2
              rounded-lg
              px-2
              py-1.5
              transition-colors
              hover:bg-slate-50
              focus:outline-none
            "
            aria-expanded={profileOpen}
            aria-haspopup="menu"
          >
            {/* User Icon */}
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <User className="h-[17px] w-[17px]" />
            </span>

            {/* Desktop Name */}
            <span className="hidden max-w-[180px] truncate text-[13px] font-semibold tracking-[-0.01em] text-slate-700 lg:block">
              {fullName || 'My Profile'}
            </span>

            {/* Chevron */}
            <ChevronDown
              className={`
                hidden
                h-4
                w-4
                text-slate-400
                transition-transform
                lg:block
                ${profileOpen ? 'rotate-180' : ''}
              `}
            />
          </button>

          {/* Dropdown */}
          {profileOpen && (
            <div
              className="
                absolute
                right-0
                top-[calc(100%+8px)]
                z-[100]
                w-[290px]
                overflow-hidden
                rounded-xl
                border
                border-slate-200
                bg-white
                shadow-xl
              "
              role="menu"
            >

              {/* User Info */}
              <div className="border-b border-slate-100 px-4 py-4">
                <div className="flex items-center gap-3">

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                    <User className="h-5 w-5" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {fullName || 'ProjectHub User'}
                    </p>

                    <p className="truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                  </div>

                </div>
              </div>

              {/* Main Menu */}
              <div className="p-2">

                <DropdownItem
                  href="/profile"
                  icon={UserRound}
                  label="Profile"
                  description="View your public profile"
                  onClick={closeProfileMenu}
                />

                <DropdownItem
                  href="/projecthub/projects"
                  icon={FolderKanban}
                  label="My Projects"
                  description="Manage your projects"
                  onClick={closeProfileMenu}
                />

                <DropdownItem
                  href="/projecthub/requests"
                  icon={ClipboardList}
                  label="My Requests"
                  description="View your project requests"
                  onClick={closeProfileMenu}
                />

                <DropdownItem
                  href="/projecthub/purchases"
                  icon={ShoppingBag}
                  label="My Purchases"
                  description="Projects and resources you bought"
                  onClick={closeProfileMenu}
                />

                <DropdownItem
                  href="/projecthub/saved"
                  icon={Bookmark}
                  label="Saved"
                  description="Your saved projects"
                  onClick={closeProfileMenu}
                />

              </div>

              {/* Account */}
              <div className="border-t border-slate-100 p-2">

                <DropdownItem
                  href="/account"
                  icon={CreditCard}
                  label="Account"
                  description="Account and payment information"
                  onClick={closeProfileMenu}
                />

                <DropdownItem
                  href="/settings"
                  icon={Settings}
                  label="Settings"
                  description="Manage your preferences"
                  onClick={closeProfileMenu}
                />

                <DropdownItem
                  href="/help"
                  icon={CircleHelp}
                  label="Help & Support"
                  description="Get help with ProjectHub"
                  onClick={closeProfileMenu}
                />

              </div>

              {/* Logout */}
              <div className="border-t border-slate-100 p-2">

                <button
                  type="button"
                  onClick={() => {
                    closeProfileMenu()

                    // Replace this with your actual logout function.
                    // Example:
                    // await logout()
                  }}
                  className="
                    flex
                    w-full
                    items-center
                    gap-3
                    rounded-lg
                    px-3
                    py-2.5
                    text-left
                    transition-colors
                    hover:bg-red-50
                  "
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-500">
                    <LogOut className="h-4 w-4" />
                  </span>

                  <span>
                    <span className="block text-sm font-semibold text-red-600">
                      Log out
                    </span>

                    <span className="block text-[11px] text-slate-400">
                      Sign out of ProjectHub
                    </span>
                  </span>
                </button>

              </div>

            </div>
          )}
        </div>
      ) : (
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-10 w-10 rounded-full p-0"
          aria-label="Sign in"
        >
          <Link href="/login">
            <User className="h-5 w-5 text-slate-600" />
          </Link>
        </Button>
      )}

      {/* Mobile Menu */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onMenuClick}
        className="h-10 w-10 rounded-lg p-0 lg:hidden"
        aria-label="Open navigation menu"
      >
        <Menu className="h-5 w-5 text-slate-600" />
      </Button>

    </div>
  </div>
</header>


)
}

/* =========================================
DROPDOWN ITEM
========================================= */

interface DropdownItemProps {
href: string
icon: React.ElementType
label: string
description: string
onClick: () => void
}

function DropdownItem({
href,
icon: Icon,
label,
description,
onClick,
}: DropdownItemProps) {
return ( <Link
   href={href}
   onClick={onClick}
   className="
     flex
     items-center
     gap-3
     rounded-lg
     px-3
     py-2.5
     transition-colors
     hover:bg-slate-50
   "
   role="menuitem"
 > <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"> <Icon className="h-4 w-4" /> </span>


  <span className="min-w-0">
    <span className="block text-sm font-semibold text-slate-800">
      {label}
    </span>

    <span className="block truncate text-[11px] text-slate-400">
      {description}
    </span>
  </span>
</Link>


)
}
