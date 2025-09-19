'use client'

import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/use-toast'
import { roleService, Role } from '@/lib/services/roles.service'

interface RoleFormProps {
  role: Role | null
  orgId?: string
  onClose: () => void
  onSaved: () => void
}

export default function RoleForm({ role, orgId, onClose, onSaved }: RoleFormProps) {
  const { toast } = useToast()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (role) {
      setName(role.name)
      setDescription(role.description || '')
    } else {
      setName('')
      setDescription('')
    }
  }, [role])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!orgId) return
    setLoading(true)
    try {
      if (role) {
        await roleService.update(orgId, role.id, { name, description })
        toast({ title: 'Role updated', description: `${name} has been updated.` })
      } else {
        await roleService.create(orgId, { name, description })
        toast({ title: 'Role created', description: `${name} has been added.` })
      }
      onSaved()
    } catch (err: any) {
      toast({
        title: 'Error saving role',
        description: err.response?.data?.message || 'Please try again',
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
          <DialogTitle>{role ? 'Edit Role' : 'New Role'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium">Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter role name"
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium">Description</label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter role description"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : role ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
