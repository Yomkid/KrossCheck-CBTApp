'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import {
  Search,
  Menu,
  ShoppingCart,
  User,
  UserRound,
  Package,
  Briefcase,
  Wallet,
  Bookmark,
  Settings,
  CreditCard,
  CircleHelp,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  ShieldCheck,
  FileCheck2,
  AlertTriangle,
  X,
} from 'lucide-react'

import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { useAuth } from '@/contexts/AuthContext'
import { useProjectHubAccess } from '@/hooks/useProjectHubAccess'
import { Icons } from '../icons'

interface HeaderProps {
  onMenuClick: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  const { user } = useAuth()

  const {
    loading,
    isCreator,
    isVerifiedCreator,
    isAdmin,
  } = useProjectHubAccess()

  const [profileOpen, setProfileOpen] = useState(false)

  const profileRef = useRef<HTMLDivElement>(null)

  /*
   * Close profile dropdown when clicking outside.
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
   * Close dropdown with Escape.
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

  const firstName = user?.firstName?.trim() || ''
  const lastName = user?.lastName?.trim() || ''

  /*
   * Requested format:
   *
   * ODEWAYE, Mayomi Peter
   *
   * Last name first, followed by first name.
   */
  const displayName = [lastName, firstName]
    .filter(Boolean)
    .join(', ')

  const closeProfile = () => {
    setProfileOpen(false)
  }

  return (
    <header className="hidden md:block w-full border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 w-full items-center px-4 sm:px-6 lg:px-0">

        {/* =========================================
            LOGO
        ========================================== */}
        <Link
          href="/projecthub"
          className="flex shrink-0 items-center gap-2.5"
        >
          <span className="flex items-center justify-center">
            <Icons.projectHubLogo />
          </span>

          <span className="border-l border-slate-200 pl-2.5 text-[18px] font-bold tracking-[-0.03em] text-slate-900 sm:text-[20px]">
            [G<span className="text-blue-600">i</span>GHub]
          </span>
          {/* <span className="border-l border-slate-200 pl-2.5 text-[18px] font-bold tracking-[-0.03em] text-slate-900 sm:text-[20px]">
            ProjectHub
          </span> */}
        </Link>

        {/* =========================================
            DESKTOP SEARCH
        ========================================== */}
        <div className="ml-8 hidden md:block lg:ml-12">
          <div className="relative w-[250px] lg:w-[290px]">

            <Search
              className="
                absolute
                left-0
                top-1/2
                h-4
                w-4
                -translate-y-1/2
                text-slate-400
              "
            />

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

        {/* =========================================
            RIGHT ACTIONS
        ========================================== */}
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

          {/* Post Request */}
          <Button
            asChild
            size="sm"
            className="hidden h-9 rounded-lg px-4 lg:inline-flex"
          >
            <Link href="/projecthub/requests/new">
              Post request
            </Link>
          </Button>

          {/* Shopping Cart */}
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="
              h-10
              w-10
              rounded-lg
              p-0
              hover:bg-slate-100
            "
            aria-label="Shopping cart"
          >
            <Link href="/projecthub/cart">
              <ShoppingCart className="h-5 w-5 text-slate-600" />
            </Link>
          </Button>

          {/* =========================================
              USER PROFILE
          ========================================== */}
          {user ? (
            <div
              ref={profileRef}
              className="relative"
            >
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                className="
                  flex
                  items-center
                  gap-2
                  rounded-lg
                  px-2
                  py-1.5
                  transition-colors
                  hover:bg-slate-50
                "
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >

                {/* User icon */}
                <span
                  className="
                    flex
                    h-8
                    w-8
                    shrink-0
                    items-center
                    justify-center
                    rounded-full
                    bg-slate-100
                    text-slate-600
                  "
                >
                  <User className="h-[17px] w-[17px]" />
                </span>

                {/* Name */}
                <span
                  className="
                    hidden
                    max-w-[180px]
                    truncate
                    text-[13px]
                    font-semibold
                    tracking-[-0.01em]
                    text-slate-700
                    lg:block
                  "
                >
                  {displayName || 'My Profile'}
                </span>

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

              {/* =====================================
                  PROFILE DROPDOWN
              ====================================== */}
              {profileOpen && (
                <div
                  className="
                    absolute
                    right-0
                    top-[calc(100%+8px)]
                    z-[100]
                    w-[320px]
                    overflow-hidden
                    rounded-xl
                    border
                    border-slate-200
                    bg-white
                    shadow-xl
                  "
                  role="menu"
                >

                  {/* USER HEADER */}
                  <div className="border-b border-slate-100 px-4 py-4">

                    <div className="flex items-center gap-3">

                      <div
                        className="
                          flex
                          h-11
                          w-11
                          shrink-0
                          items-center
                          justify-center
                          rounded-full
                          bg-slate-100
                          text-slate-600
                        "
                      >
                        <User className="h-5 w-5" />
                      </div>

                      <div className="min-w-0">

                        <p className="truncate text-sm font-bold text-slate-900">
                          {displayName || 'ProjectHub User'}
                        </p>

                        <p className="truncate text-xs text-slate-500">
                          {user.email}
                        </p>

                      </div>

                    </div>

                  </div>

                  {/* =================================
                      PERSONAL
                  ================================== */}
                  <div className="p-2">

                    <DropdownItem
                      href="/profile"
                      icon={UserRound}
                      label="Profile"
                      description="View your public profile"
                      onClick={closeProfile}
                    />

                    <DropdownItem
                      href="/projecthub/orders?role=buyer"
                      icon={Package}
                      label="My Orders"
                      description="View projects you've purchased"
                      onClick={closeProfile}
                    />

                    <DropdownItem
                      href="/projecthub/requests/mine"
                      icon={Briefcase}
                      label="My Requests"
                      description="Manage your project requests"
                      onClick={closeProfile}
                    />

                    <DropdownItem
                      href="/projecthub/escrow"
                      icon={Wallet}
                      label="My Payments"
                      description="View your project payments"
                      onClick={closeProfile}
                    />

                    <DropdownItem
                      href="/projecthub/saved"
                      icon={Bookmark}
                      label="Saved"
                      description="Projects you've saved"
                      onClick={closeProfile}
                    />

                  </div>

                  {/* =================================
                      CREATOR
                  ================================== */}
                  {!loading && (
                    <div className="border-t border-slate-100 p-2">

                      <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                        Your Workspace
                      </p>

                      {isCreator ? (
                        <DropdownItem
                          href="/projecthub/creator"
                          icon={LayoutDashboard}
                          label="Creator Studio"
                          description="Manage your listings, orders and earnings"
                          onClick={closeProfile}
                        />
                      ) : (
                        <Link
                          href="/projecthub/creator/verify"
                          onClick={closeProfile}
                          className="
                            flex
                            items-center
                            gap-3
                            rounded-lg
                            border
                            border-emerald-200/70
                            bg-emerald-50/70
                            px-3
                            py-3
                            transition-colors
                            hover:bg-emerald-50
                          "
                        >
                          <span
                            className="
                              flex
                              h-9
                              w-9
                              shrink-0
                              items-center
                              justify-center
                              rounded-full
                              bg-emerald-100
                              text-emerald-700
                            "
                          >
                            <ShieldCheck className="h-4 w-4" />
                          </span>

                          <span className="min-w-0 flex-1">

                            <span className="block text-sm font-semibold text-emerald-800">
                              Become a creator
                            </span>

                            <span className="block text-[11px] leading-4 text-emerald-600/80">
                              Sell projects & bid on jobs
                            </span>

                          </span>

                        </Link>
                      )}

                      {/* ADMIN */}
                      {isAdmin && (
                        <div className="mt-1">

                          <DropdownItem
                            href="/projecthub/admin"
                            icon={ShieldCheck}
                            label="Admin"
                            description="Manage ProjectHub"
                            onClick={closeProfile}
                          />

                        </div>
                      )}

                    </div>
                  )}

                  {/* =================================
                      VERIFICATION STATUS
                  ================================== */}
                  {!loading &&
                    isCreator &&
                    !isVerifiedCreator && (
                      <div className="border-t border-slate-100 px-4 py-3">

                        <Link
                          href="/projecthub/creator/verify"
                          onClick={closeProfile}
                          className="
                            flex
                            items-center
                            gap-2
                            text-xs
                            font-medium
                            text-amber-700
                            hover:text-amber-800
                          "
                        >
                          <ShieldCheck className="h-4 w-4" />

                          Verification pending

                        </Link>

                      </div>
                    )}

                  {/* =================================
                      ADMIN QUICK LINKS
                  ================================== */}
                  {!loading && isAdmin && (
                    <div className="border-t border-slate-100 p-2">

                      <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                        Administration
                      </p>

                      <DropdownItem
                        href="/projecthub/admin/verifications"
                        icon={FileCheck2}
                        label="Verifications"
                        description="Review creator applications"
                        onClick={closeProfile}
                      />

                      <DropdownItem
                        href="/projecthub/admin/disputes"
                        icon={AlertTriangle}
                        label="Disputes"
                        description="Review reported issues"
                        onClick={closeProfile}
                      />

                      <DropdownItem
                        href="/projecthub/admin/payments"
                        icon={Wallet}
                        label="Payments Dashboard"
                        description="Monitor ProjectHub payments"
                        onClick={closeProfile}
                      />

                    </div>
                  )}

                  {/* =================================
                      ACCOUNT
                  ================================== */}
                  <div className="border-t border-slate-100 p-2">

                    <DropdownItem
                      href="/account"
                      icon={CreditCard}
                      label="Account"
                      description="Account and payment information"
                      onClick={closeProfile}
                    />

                    <DropdownItem
                      href="/settings"
                      icon={Settings}
                      label="Settings"
                      description="Manage your preferences"
                      onClick={closeProfile}
                    />

                    <DropdownItem
                      href="/help"
                      icon={CircleHelp}
                      label="Help & Support"
                      description="Get help with ProjectHub"
                      onClick={closeProfile}
                    />

                  </div>

                  {/* =================================
                      LOGOUT
                  ================================== */}
                  <div className="border-t border-slate-100 p-2">

                    <button
                      type="button"
                      onClick={() => {
                        closeProfile()

                        /*
                         * Connect this to your AuthContext logout
                         * function when available.
                         */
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

                      <span
                        className="
                          flex
                          h-8
                          w-8
                          items-center
                          justify-center
                          rounded-lg
                          bg-red-50
                          text-red-500
                        "
                      >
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

          {/* =========================================
              MOBILE MENU
          ========================================== */}
          <Button
            variant="ghost"
            size="sm"
            onClick={onMenuClick}
            className="
              h-10
              w-10
              rounded-lg
              p-0
              lg:hidden
            "
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5 text-slate-600" />
          </Button>

        </div>
      </div>
    </header>
  )
}


/* =====================================================
   DROPDOWN ITEM
===================================================== */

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
  return (
    <Link
      href={href}
      onClick={onClick}
      role="menuitem"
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
    >

      <span
        className="
          flex
          h-8
          w-8
          shrink-0
          items-center
          justify-center
          rounded-lg
          bg-slate-100
          text-slate-500
        "
      >
        <Icon className="h-4 w-4" />
      </span>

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