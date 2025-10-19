// Create this component and add it to your app to see the auth state
'use client'

import { useAuth } from '@/contexts/AuthContext'

export function AuthDebug() {
  const { user, org, role, memberships, isLoading } = useAuth()
  
  return (
    <div style={{ position: 'fixed', top: 0, right: 0, background: 'white', padding: '10px', border: '1px solid #ccc', zIndex: 9999 }}>
      <h4>Auth Debug</h4>
      <div><strong>Loading:</strong> {isLoading ? 'Yes' : 'No'}</div>
      <div><strong>User:</strong> {user ? user.email : 'None'}</div>
      <div><strong>Org:</strong> {org ? `${org.name} (${org.id})` : 'None'}</div>
      <div><strong>Role:</strong> {role ? String(role) : 'None'}</div>
      <div><strong>Memberships:</strong> {memberships.length}</div>
    </div>
  )
}