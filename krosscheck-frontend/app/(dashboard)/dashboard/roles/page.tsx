'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { roleService, Role } from '@/lib/services/roles.service'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/components/ui/use-toast'
import { Trash, Edit, Plus, RefreshCw } from 'lucide-react'
import RoleForm from './components/RoleForm'
import RoleDeleteDialog from './components/RoleDeleteDialog'

export default function RolesPage() {
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  const [openForm, setOpenForm] = useState(false)
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)
  const [openDelete, setOpenDelete] = useState(false)

  const fetchRoles = async () => {
    if (!activeOrg?.id) return
    setLoading(true)
    setError(null)
    try {
      const data = await roleService.list(activeOrg.id)
      setRoles(data)
    } catch (err: any) {
      setError(err.message || 'Failed to load roles')
      toast({
        title: "Error loading roles",
        description: err.message || 'Please try again',
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRoles()
  }, [activeOrg?.id, retryCount])

  const handleRetry = () => setRetryCount(prev => prev + 1)

  return (
    <Card>
      <CardHeader className="flex flex-row justify-between items-center">
        <CardTitle>Roles</CardTitle>
        <div className="flex gap-2">
          <Button onClick={handleRetry} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-1" /> Refresh
          </Button>
          <Button onClick={() => { setSelectedRole(null); setOpenForm(true) }}>
            <Plus className="h-4 w-4 mr-1" /> New Role
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p>Loading...</p>
        ) : error ? (
          <p className="text-red-500">{error}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.map(role => (
                <TableRow key={role.id}>
                  <TableCell>{role.name}</TableCell>
                  <TableCell>{role.description}</TableCell>
                  <TableCell className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { setSelectedRole(role); setOpenForm(true) }}
                    >
                      <Edit className="h-4 w-4 mr-1" /> Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => { setSelectedRole(role); setOpenDelete(true) }}
                    >
                      <Trash className="h-4 w-4 mr-1" /> Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      {openForm && (
        <RoleForm
          role={selectedRole}
          orgId={activeOrg?.id}
          onClose={() => setOpenForm(false)}
          onSaved={() => { setOpenForm(false); fetchRoles() }}
        />
      )}

      {openDelete && selectedRole && (
        <RoleDeleteDialog
          role={selectedRole}
          orgId={activeOrg?.id}
          onClose={() => setOpenDelete(false)}
          onDeleted={() => { setOpenDelete(false); fetchRoles() }}
        />
      )}
    </Card>
  )
}
