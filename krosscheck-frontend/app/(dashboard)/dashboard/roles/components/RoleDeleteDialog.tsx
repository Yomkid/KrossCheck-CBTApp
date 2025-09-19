'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/use-toast'
import { roleService, Role } from '@/lib/services/roles.service'
import { useState } from 'react'

interface RoleDeleteDialogProps {
  role: Role
  orgId?: string
  onClose: () => void
  onDeleted: () => void
}

export default function RoleDeleteDialog({ role, orgId, onClose, onDeleted }: RoleDeleteDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    if (!orgId) return
    setLoading(true)
    try {
      await roleService.remove(orgId, role.id)
      toast({ title: 'Role deleted', description: `${role.name} has been removed.` })
      onDeleted()
    } catch (err: any) {
      toast({
        title: 'Delete failed',
        description: err.response?.data?.message || 'Could not delete role',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Role</DialogTitle>
        </DialogHeader>
        <p>Are you sure you want to delete the role <strong>{role.name}</strong>? This action cannot be undone.</p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={loading}>
            {loading ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
