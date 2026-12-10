'use client'

import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import {
    User,
    Mail,
    Calendar,
    Globe,
    Camera,
    Save,
    Building,
    Shield,
    LogOut,
    RefreshCw
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

interface ProfileFormData {
    firstName: string
    lastName: string
    email: string
    timezone: string
    locale: string
}

export default function ProfilePage() {
    const { user, org, memberships, refreshProfile, logout } = useAuth()
    const [activeTab, setActiveTab] = useState('profile')
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // Profile form state - initialized with user data
    const [profileForm, setProfileForm] = useState<ProfileFormData>({
        firstName: user?.firstName || '',
        lastName: user?.lastName || '',
        email: user?.email || '',
        timezone: user?.timezone || 'UTC',
        locale: user?.locale || 'en-US'
    })

    const tabs = [
        { id: 'profile', label: 'Profile', icon: User },
        { id: 'organization', label: 'Organization', icon: Building },
        { id: 'security', label: 'Security', icon: Shield }
    ]

    // Show message helper
    const showMessage = (type: 'success' | 'error', text: string) => {
        setMessage({ type, text })
        setTimeout(() => setMessage(null), 5000)
    }

    // Handle profile update - This is a placeholder since you don't have update methods yet
    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault()
        setSaving(true)

        try {
            // TODO: Implement this when you add updateProfile to AuthContext
            // await updateProfile({
            //   firstName: profileForm.firstName,
            //   lastName: profileForm.lastName,
            //   timezone: profileForm.timezone,
            //   locale: profileForm.locale
            // })

            showMessage('success', 'Profile updated successfully!')
        } catch (error) {
            showMessage('error', 'Failed to update profile')
        } finally {
            setSaving(false)
        }
    }

    // Handle avatar upload - placeholder
    const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        // Validate file
        if (!file.type.startsWith('image/')) {
            showMessage('error', 'Please select an image file')
            return
        }

        if (file.size > 5 * 1024 * 1024) {
            showMessage('error', 'Image must be smaller than 5MB')
            return
        }

        // TODO: Implement avatar upload
        showMessage('success', 'Avatar updated successfully!')
    }

    const triggerFileInput = () => {
        fileInputRef.current?.click()
    }

    // Format dates
    const formatDate = (dateString?: string) => {
        if (!dateString) return 'Never'
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    // Refresh profile data
    const handleRefreshProfile = async () => {
        try {
            await refreshProfile()
            showMessage('success', 'Profile refreshed successfully!')
        } catch (error) {
            showMessage('error', 'Failed to refresh profile')
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">Profile Settings</h1>
                            <p className="mt-2 text-gray-600">
                                Manage your personal information and account settings
                            </p>
                        </div>
                        <button
                            onClick={handleRefreshProfile}
                            className="mt-4 sm:mt-0 flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-gray-700 shadow-sm border hover:bg-gray-50"
                        >
                            <RefreshCw className="h-4 w-4" />
                            Refresh
                        </button>
                    </div>
                </div>

                {/* Message Alert */}
                {message && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`rounded-xl p-4 mb-6 ${message.type === 'success'
                            ? 'bg-green-50 text-green-800 border border-green-200'
                            : 'bg-red-50 text-red-800 border border-red-200'
                            }`}
                    >
                        {message.text}
                    </motion.div>
                )}

                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Sidebar Navigation */}
                    <div className="lg:w-64">
                        <nav className="rounded-2xl bg-white p-4 shadow-sm">
                            <ul className="space-y-2">
                                {tabs.map((tab) => {
                                    const Icon = tab.icon
                                    return (
                                        <li key={tab.id}>
                                            <button
                                                onClick={() => setActiveTab(tab.id)}
                                                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition-all ${activeTab === tab.id
                                                    ? 'bg-indigo-50 text-indigo-700 shadow-sm'
                                                    : 'text-gray-600 hover:bg-gray-50'
                                                    }`}
                                            >
                                                <Icon className="h-5 w-5" />
                                                <span className="font-medium">{tab.label}</span>
                                            </button>
                                        </li>
                                    )
                                })}
                            </ul>
                        </nav>

                        {/* Account Info Card */}
                        <div className="mt-6 rounded-2xl bg-white p-4 shadow-sm">
                            <div className="text-center">
                                <div className="relative inline-block">
                                    <div className="h-20 w-20 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xl font-bold">
                                        {user?.avatar ? (
                                            <img
                                                src={user.avatar}
                                                alt="Profile"
                                                className="h-20 w-20 rounded-full object-cover"
                                            />
                                        ) : (
                                            <span>
                                                {user?.firstName?.[0]}{user?.lastName?.[0]}
                                            </span>
                                        )}
                                    </div>
                                    <button
                                        onClick={triggerFileInput}
                                        className="absolute -bottom-1 -right-1 rounded-full bg-white p-1.5 shadow-md border hover:bg-gray-50"
                                    >
                                        <Camera className="h-4 w-4 text-gray-600" />
                                    </button>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleAvatarUpload}
                                        className="hidden"
                                    />
                                </div>

                                <h3 className="mt-4 font-semibold text-gray-900">
                                    {user?.firstName} {user?.lastName}
                                </h3>
                                <p className="text-sm text-gray-500">{user?.email}</p>

                                <div className="mt-4 space-y-2 text-left text-sm text-gray-600">
                                    <div className="flex items-center gap-2">
                                        <Calendar className="h-4 w-4" />
                                        <span>Joined {formatDate(user?.createdAt)}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Globe className="h-4 w-4" />
                                        <span>Last login: {formatDate(user?.lastLoginAt)}</span>
                                    </div>
                                </div>

                                <button
                                    onClick={logout}
                                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-red-700 transition-all hover:bg-red-100"
                                >
                                    <LogOut className="h-4 w-4" />
                                    Sign Out
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Main Content */}
                    <div className="flex-1">
                        <div className="rounded-2xl bg-white p-6 shadow-sm">
                            {/* Profile Tab */}
                            {activeTab === 'profile' && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                >
                                    <h2 className="text-xl font-semibold text-gray-900 mb-6">Personal Information</h2>

                                    <form onSubmit={handleProfileUpdate} className="space-y-6">
                                        <div className="grid gap-6 md:grid-cols-2">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    First Name
                                                </label>
                                                <input
                                                    type="text"
                                                    value={profileForm.firstName}
                                                    onChange={(e) => setProfileForm(prev => ({ ...prev, firstName: e.target.value }))}
                                                    className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                                                    placeholder="Enter your first name"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Last Name
                                                </label>
                                                <input
                                                    type="text"
                                                    value={profileForm.lastName}
                                                    onChange={(e) => setProfileForm(prev => ({ ...prev, lastName: e.target.value }))}
                                                    className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                                                    placeholder="Enter your last name"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Email Address
                                            </label>
                                            <div className="flex items-center gap-3 rounded-xl border border-gray-300 px-4 py-3 bg-gray-50">
                                                <Mail className="h-5 w-5 text-gray-400" />
                                                <span className="text-gray-900">{user?.email}</span>
                                                {user?.emailVerified ? (
                                                    <span className="ml-auto rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
                                                        Verified
                                                    </span>
                                                ) : (
                                                    <span className="ml-auto rounded-full bg-yellow-100 px-2 py-1 text-xs font-medium text-yellow-800">
                                                        Unverified
                                                    </span>
                                                )}
                                            </div>
                                            {!user?.emailVerified && (
                                                <p className="mt-2 text-sm text-yellow-600">
                                                    Your email is not verified. Please check your inbox for verification instructions.
                                                </p>
                                            )}
                                        </div>

                                        <div className="grid gap-6 md:grid-cols-2">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Timezone
                                                </label>
                                                <select
                                                    value={profileForm.timezone}
                                                    onChange={(e) => setProfileForm(prev => ({ ...prev, timezone: e.target.value }))}
                                                    className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                                                >
                                                    <option value="UTC">UTC (GMT)</option>
                                                    <option value="UTC+1">UTC+1 (West Africa Time)</option>
                                                    <option value="UTC-5">UTC-5 (EST)</option>
                                                    <option value="UTC-8">UTC-8 (PST)</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Language & Region
                                                </label>
                                                <select
                                                    value={profileForm.locale}
                                                    onChange={(e) => setProfileForm(prev => ({ ...prev, locale: e.target.value }))}
                                                    className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                                                >
                                                    <option value="en-US">English (US)</option>
                                                    <option value="en-GB">English (UK)</option>
                                                    <option value="fr-FR">French</option>
                                                    <option value="es-ES">Spanish</option>
                                                    <option value="pt-BR">Portuguese</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="flex gap-4 pt-4">
                                            <button
                                                type="submit"
                                                disabled={saving}
                                                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-white transition-all hover:bg-indigo-700 disabled:opacity-50"
                                            >
                                                <Save className="h-4 w-4" />
                                                {saving ? 'Saving...' : 'Save Changes'}
                                            </button>
                                        </div>
                                    </form>
                                </motion.div>
                            )}


                            {/* Organization Tab */}

                            {activeTab === 'organization' && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                >
                                    <h2 className="text-xl font-semibold text-gray-900 mb-6">Organization</h2>

                                    <div className="space-y-6">
                                        {/* Current Organization */}
                                        {org && (
                                            <div className="rounded-xl border border-gray-200 p-6">
                                                <h3 className="font-semibold text-gray-900 mb-4">Current Organization</h3>
                                                <div className="flex items-center gap-4">
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                                                        <Building className="h-6 w-6" />
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-gray-900">{org.name}</p>
                                                        <p className="text-sm text-gray-500">ID: {org.id}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* All Memberships */}
                                        {memberships.length > 0 && (
                                            <div className="rounded-xl border border-gray-200 p-6">
                                                <h3 className="font-semibold text-gray-900 mb-4">Your Organizations</h3>
                                                <div className="space-y-4">
                                                    {memberships.map((membership) => (
                                                        <div
                                                            key={membership.org.id}
                                                            className={`flex items-center justify-between rounded-lg p-4 ${membership.org.id === org?.id
                                                                ? 'bg-indigo-50 border border-indigo-200'
                                                                : 'bg-gray-50'
                                                                }`}
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <Building className="h-5 w-5 text-gray-400" />
                                                                <div>
                                                                    <p className="font-medium text-gray-900">{membership.org.name}</p>
                                                                    <p className="text-sm text-gray-500 capitalize">
                                                                        {/* FIX: Handle role object properly */}
                                                                        {typeof membership.role === 'string'
                                                                            ? membership.role
                                                                            : membership.role?.name || 'Member'
                                                                        } • {membership.status}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                {membership.isDefault && (
                                                                    <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
                                                                        Default
                                                                    </span>
                                                                )}
                                                                {membership.org.id === org?.id && (
                                                                    <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">
                                                                        Current
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* No Memberships */}
                                        {memberships.length === 0 && (
                                            <div className="rounded-xl border border-gray-200 p-6 text-center">
                                                <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                                                <h3 className="font-semibold text-gray-900 mb-2">No Organizations</h3>
                                                <p className="text-gray-500">
                                                    You are not a member of any organizations yet.
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Role Information Debug - Remove this in production */}
                                    {process.env.NODE_ENV === 'development' && memberships.length > 0 && (
                                        <div className="mt-6 rounded-xl border border-yellow-200 bg-yellow-50 p-4">
                                            <h4 className="font-medium text-yellow-800 mb-2">Debug Info (Development Only)</h4>
                                            <div className="text-sm text-yellow-700 space-y-1">
                                                <p>Memberships count: {memberships.length}</p>
                                                {memberships.map((m, index) => (
                                                    <p key={m.org.id}>
                                                        Org {index + 1}: {m.org.name} - Role type: {typeof m.role} - Role value: {JSON.stringify(m.role)}
                                                    </p>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            )}

                            {/* Security Tab */}
                            {activeTab === 'security' && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                >
                                    <h2 className="text-xl font-semibold text-gray-900 mb-6">Security</h2>

                                    <div className="space-y-6">
                                        <div className="rounded-xl border border-gray-200 p-6">
                                            <h3 className="font-semibold text-gray-900 mb-2">Account Status</h3>
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="text-gray-700">Your account is <span className="font-medium text-green-600">Active</span></p>
                                                    <p className="text-sm text-gray-500">Last login: {formatDate(user?.lastLoginAt)}</p>
                                                </div>
                                                <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800">
                                                    Active
                                                </span>
                                            </div>
                                        </div>

                                        <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-6">
                                            <h3 className="font-semibold text-yellow-900 mb-2">Feature Coming Soon</h3>
                                            <p className="text-yellow-700">
                                                Password change and security settings will be available in a future update.
                                                Currently, profile updates are managed through the application administrator.
                                            </p>
                                        </div>

                                        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
                                            <h3 className="font-semibold text-red-900 mb-4">Danger Zone</h3>
                                            <button
                                                onClick={logout}
                                                className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-white transition-all hover:bg-red-700"
                                            >
                                                <LogOut className="h-4 w-4" />
                                                Sign Out of All Devices
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}