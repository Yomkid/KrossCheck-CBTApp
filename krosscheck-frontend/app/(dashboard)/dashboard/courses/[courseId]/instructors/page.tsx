'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, CourseInstructor, AvailableRole, OrgMember } from '@/lib/services/courses.service'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
    DialogTrigger,
} from '@/components/ui/dialog'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/use-toast'
import {
    ArrowLeft,
    UserPlus,
    MoreVertical,
    Trash2,
    RefreshCw,
    Search,
    Users,
    Shield,
    UserCog,
    GraduationCap,
    MessageSquare,
    Eye,
    Loader2,
} from 'lucide-react'
import Link from 'next/link'

// Role icon mapping
const getRoleIcon = (roleName: string) => {
    switch (roleName) {
        case 'CREATOR':
            return <Shield className="h-4 w-4 text-purple-600" />
        case 'INSTRUCTOR':
            return <GraduationCap className="h-4 w-4 text-blue-600" />
        case 'TEACHING_ASSISTANT':
            return <MessageSquare className="h-4 w-4 text-green-600" />
        case 'REVIEWER':
            return <Eye className="h-4 w-4 text-orange-600" />
        default:
            return <UserCog className="h-4 w-4 text-gray-600" />
    }
}

const getRoleBadgeVariant = (roleName: string) => {
    switch (roleName) {
        case 'CREATOR':
            return 'default'
        case 'INSTRUCTOR':
            return 'secondary'
        case 'TEACHING_ASSISTANT':
            return 'outline'
        case 'REVIEWER':
            return 'destructive'
        default:
            return 'default'
    }
}

export default function CourseInstructorsPage() {
    const { courseId } = useParams<{ courseId: string }>()
    const { org: activeOrg } = useAuth()
    const { toast } = useToast()
    const router = useRouter()

    const [instructors, setInstructors] = useState<CourseInstructor[]>([])
    const [availableRoles, setAvailableRoles] = useState<AvailableRole[]>([])
    const [loading, setLoading] = useState(true)
    const [searchDialogOpen, setSearchDialogOpen] = useState(false)
    const [searchTerm, setSearchTerm] = useState('')
    const [searchResults, setSearchResults] = useState<OrgMember[]>([])
    const [searching, setSearching] = useState(false)
    const [selectedMember, setSelectedMember] = useState<OrgMember | null>(null)
    const [selectedRoleId, setSelectedRoleId] = useState('')
    const [addingInstructor, setAddingInstructor] = useState(false)
    const [updatingRole, setUpdatingRole] = useState<string | null>(null)

    const loadInstructors = useCallback(async () => {
        if (!activeOrg?.id || !courseId) return
        setLoading(true)
        try {
            // In page.tsx, when loading instructors
            const [instructorsData, rolesData] = await Promise.all([
                coursesService.getCourseInstructors(courseId, activeOrg.id),
                coursesService.getAvailableRoles(courseId, activeOrg.id), // Pass courseId here
            ])
            setInstructors(instructorsData)
            setAvailableRoles(rolesData)
        } catch (error: any) {
            toast({
                title: 'Error loading instructors',
                description: error.response?.data?.message || error.message,
                variant: 'destructive',
            })
        } finally {
            setLoading(false)
        }
    }, [activeOrg?.id, courseId, toast])

    useEffect(() => {
        loadInstructors()
    }, [loadInstructors])

    const searchMembers = async () => {
        if (!activeOrg?.id || !searchTerm.trim()) return
        setSearching(true)
        try {
            const result = await coursesService.searchMembers(activeOrg.id, searchTerm)
            setSearchResults(result.data)
        } catch (error: any) {
            toast({
                title: 'Search failed',
                description: error.response?.data?.message || error.message,
                variant: 'destructive',
            })
        } finally {
            setSearching(false)
        }
    }

    const handleAddInstructor = async () => {
        if (!activeOrg?.id || !courseId || !selectedMember || !selectedRoleId) return
        setAddingInstructor(true)
        try {
            await coursesService.addCourseInstructor(courseId, activeOrg.id, selectedMember.userId, selectedRoleId)
            toast({
                title: 'Instructor added',
                description: `${selectedMember.firstName} ${selectedMember.lastName} has been added as an instructor.`,
            })
            setSearchDialogOpen(false)
            setSelectedMember(null)
            setSelectedRoleId('')
            setSearchTerm('')
            setSearchResults([])
            loadInstructors()
        } catch (error: any) {
            toast({
                title: 'Failed to add instructor',
                description: error.response?.data?.message || error.message,
                variant: 'destructive',
            })
        } finally {
            setAddingInstructor(false)
        }
    }

    const handleUpdateRole = async (userId: string, roleId: string) => {
        if (!activeOrg?.id || !courseId) return
        setUpdatingRole(userId)
        try {
            await coursesService.updateCourseInstructorRole(courseId, activeOrg.id, userId, roleId)
            toast({ title: 'Role updated successfully' })
            loadInstructors()
        } catch (error: any) {
            toast({
                title: 'Failed to update role',
                description: error.response?.data?.message || error.message,
                variant: 'destructive',
            })
        } finally {
            setUpdatingRole(null)
        }
    }

    const handleRemoveInstructor = async (userId: string, name: string) => {
        if (!activeOrg?.id || !courseId) return
        if (!confirm(`Are you sure you want to remove ${name} from this course?`)) return
        try {
            await coursesService.removeCourseInstructor(courseId, activeOrg.id, userId)
            toast({ title: 'Instructor removed successfully' })
            loadInstructors()
        } catch (error: any) {
            toast({
                title: 'Failed to remove instructor',
                description: error.response?.data?.message || error.message,
                variant: 'destructive',
            })
        }
    }

    const getInitials = (firstName: string, lastName: string) => {
        return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase()
    }

    if (loading) {
        return (
            <div className="p-6 max-w-7xl mx-auto space-y-6">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-9 w-20" />
                    <Skeleton className="h-8 w-48" />
                </div>
                <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                        <Skeleton key={i} className="h-24 rounded-lg" />
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                    <Link href={`/dashboard/courses/${courseId}`}>
                        <Button variant="ghost" size="sm" className="gap-2">
                            <ArrowLeft className="h-4 w-4" /> Back to Course
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Course Instructors</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Manage who can teach, assist, and review this course
                        </p>
                    </div>
                </div>
                <Dialog open={searchDialogOpen} onOpenChange={setSearchDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="bg-blue-600 hover:bg-blue-700">
                            <UserPlus className="h-4 w-4 mr-2" />
                            Add Instructor
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Add Instructor</DialogTitle>
                            <DialogDescription>
                                Search for organization members to add as instructors.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="flex gap-2">
                                <Input
                                    placeholder="Search by name or email..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && searchMembers()}
                                    className="flex-1"
                                />
                                <Button onClick={searchMembers} disabled={searching}>
                                    {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                                </Button>
                            </div>

                            {searchResults.length > 0 && (
                                <div className="space-y-2 max-h-64 overflow-y-auto">
                                    {searchResults.map((member) => (
                                        <div
                                            key={member.userId}
                                            className={`p-3 rounded-lg border cursor-pointer transition-colors ${selectedMember?.userId === member.userId
                                                    ? 'border-blue-500 bg-blue-50'
                                                    : 'hover:border-gray-300 hover:bg-gray-50'
                                                }`}
                                            onClick={() => setSelectedMember(member)}
                                        >
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-10 w-10">
                                                    <AvatarImage src={member.avatar} />
                                                    <AvatarFallback>{getInitials(member.firstName, member.lastName)}</AvatarFallback>
                                                </Avatar>
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium text-gray-900">
                                                        {member.firstName} {member.lastName}
                                                    </p>
                                                    <p className="text-sm text-gray-500 truncate">{member.email}</p>
                                                </div>
                                                <Badge variant="outline">{member.orgRole}</Badge>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {selectedMember && (
                                <div className="space-y-2">
                                    <Label>Role</Label>
                                    <Select value={selectedRoleId} onValueChange={setSelectedRoleId}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a role" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {availableRoles.map((role) => (
                                                <SelectItem key={role.id} value={role.id}>
                                                    <div className="flex items-center gap-2">
                                                        {getRoleIcon(role.name)}
                                                        <span>{role.name}</span>
                                                        <span className="text-xs text-gray-500">- {role.description}</span>
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setSearchDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button
                                onClick={handleAddInstructor}
                                disabled={!selectedMember || !selectedRoleId || addingInstructor}
                                className="bg-blue-600 hover:bg-blue-700"
                            >
                                {addingInstructor ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <UserPlus className="h-4 w-4 mr-2" />}
                                Add Instructor
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Instructors List */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Course Team ({instructors.length})
                    </CardTitle>
                    <CardDescription>
                        Instructors and staff who have access to manage this course
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {instructors.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                            <Users className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                            <p className="font-medium">No instructors assigned yet</p>
                            <p className="text-sm mt-1">Add instructors to help manage this course</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {instructors.map((instructor) => (
                                <div
                                    key={instructor.userId}
                                    className="flex items-center justify-between p-4 rounded-lg border hover:bg-gray-50 transition-colors"
                                >
                                    <div className="flex items-center gap-4">
                                        <Avatar className="h-12 w-12">
                                            <AvatarImage src={instructor.user.avatar} />
                                            <AvatarFallback>
                                                {getInitials(instructor.user.firstName, instructor.user.lastName)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-medium text-gray-900">
                                                {instructor.user.firstName} {instructor.user.lastName}
                                            </p>
                                            <p className="text-sm text-gray-500">{instructor.user.email}</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <Badge variant={getRoleBadgeVariant(instructor.roleName) as any}>
                                            <span className="flex items-center gap-1">
                                                {getRoleIcon(instructor.roleName)}
                                                {instructor.roleName}
                                            </span>
                                        </Badge>

                                        {instructor.roleName !== 'CREATOR' && (
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                        <MoreVertical className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem
                                                        className="cursor-pointer"
                                                        onClick={() => {
                                                            const role = availableRoles.find(r => r.id !== instructor.roleId)
                                                            if (role) handleUpdateRole(instructor.userId, role.id)
                                                        }}
                                                    >
                                                        <UserCog className="h-4 w-4 mr-2" />
                                                        Change Role
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        className="text-red-600 cursor-pointer"
                                                        onClick={() => handleRemoveInstructor(instructor.userId, instructor.user.firstName)}
                                                    >
                                                        <Trash2 className="h-4 w-4 mr-2" />
                                                        Remove
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        )}

                                        {updatingRole === instructor.userId && (
                                            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Info Card */}
            <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                        <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
                        <div>
                            <p className="text-sm font-medium text-blue-900">Role Permissions</p>
                            <p className="text-sm text-blue-700 mt-1">
                                <strong>CREATOR:</strong> Full control over the course • Can add/remove instructors<br />
                                <strong>INSTRUCTOR:</strong> Can manage content, grade assignments, and answer questions<br />
                                <strong>TEACHING ASSISTANT:</strong> Can answer questions and grade, but not edit core content<br />
                                <strong>REVIEWER:</strong> Can review course content and provide feedback only
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}