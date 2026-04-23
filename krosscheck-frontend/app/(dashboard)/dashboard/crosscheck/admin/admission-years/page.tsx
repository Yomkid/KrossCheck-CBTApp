'use client'

import { useState } from 'react'
import {
    useAdmissionYears,
    useGeneralCutoffs,
    useSchoolCategories,
    useCreateAdmissionYear,
    useActivateAdmissionYear,
    useUpsertGeneralCutoff,
} from '@/hooks/use-crosscheck'
import { AdmissionYear } from '@/lib/services/crosscheck.service'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/system/separator'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/system/dialog'
import { Plus, CheckCircle2, Calendar, Target, Pencil } from 'lucide-react'
import { toast } from 'sonner'

export default function AdmissionYearsPage() {
    // FIXED: Changed 'isLoading' to 'loading'
    const { data: years, loading: yearsLoading } = useAdmissionYears()
    const { data: categories } = useSchoolCategories()

    const [selectedYear, setSelectedYear] = useState<AdmissionYear | null>(null)
    // FIXED: Changed 'isLoading' to 'loading'
    const { data: cutoffs, loading: cutoffsLoading } = useGeneralCutoffs(selectedYear?.id ?? '')

    const createYear = useCreateAdmissionYear()
    const activateYear = useActivateAdmissionYear()
    const upsertCutoff = useUpsertGeneralCutoff()

    const [createDialogOpen, setCreateDialogOpen] = useState(false)
    const [newYear, setNewYear] = useState('')

    const [cutoffDialogOpen, setCutoffDialogOpen] = useState(false)
    const [cutoffForm, setCutoffForm] = useState({ schoolCategoryId: '', minScore: '' })

    async function handleCreateYear() {
        const year = parseInt(newYear)
        if (isNaN(year) || year < 2000 || year > 2100) {
            toast.error('Enter a valid year (e.g. 2025)')
            return
        }
        try {
            await createYear.mutateAsync({ year })
            toast.success(`Admission year ${year}/${year + 1} created`)
            setCreateDialogOpen(false)
            setNewYear('')
        } catch (e: any) {
            toast.error(e?.response?.data?.message ?? 'Failed to create year')
        }
    }

    async function handleActivateYear(id: string) {
        try {
            await activateYear.mutateAsync(id)
            toast.success('Admission year activated')
        } catch (e: any) {
            toast.error(e?.response?.data?.message ?? 'Failed to activate')
        }
    }

    async function handleSaveCutoff() {
        const score = parseInt(cutoffForm.minScore)
        if (!cutoffForm.schoolCategoryId || isNaN(score) || score < 0 || score > 400) {
            toast.error('Select a category and enter a valid score (0–400)')
            return
        }
        if (!selectedYear) return
        try {
            await upsertCutoff.mutateAsync({
                admissionYearId: selectedYear.id,
                dto: { schoolCategoryId: cutoffForm.schoolCategoryId, minScore: score },
            })
            toast.success('General cutoff saved')
            setCutoffDialogOpen(false)
            setCutoffForm({ schoolCategoryId: '', minScore: '' })
        } catch (e: any) {
            toast.error(e?.response?.data?.message ?? 'Failed to save')
        }
    }

    return (
        <div className="space-y-6 p-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Admission Years</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Manage academic years and JAMB general cutoff scores per school category
                    </p>
                </div>
                <Button onClick={() => setCreateDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Year
                </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Years list */}
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            Admission Years
                        </CardTitle>
                        <CardDescription>Click a year to manage its general cutoffs</CardDescription>
                    </CardHeader>
                    <Separator />
                    <CardContent className="p-0">
                        {yearsLoading ? (
                            <div className="divide-y">
                                {Array.from({ length: 4 }).map((_, i) => (
                                    <div key={i} className="flex items-center justify-between px-6 py-4">
                                        <Skeleton className="h-5 w-28" />
                                        <Skeleton className="h-8 w-20" />
                                    </div>
                                ))}
                            </div>
                        ) : !years?.length ? (
                            <div className="text-center py-10 text-sm text-muted-foreground">
                                No admission years yet.
                                <Button variant="link" className="block mx-auto mt-1" onClick={() => setCreateDialogOpen(true)}>
                                    Create the first year
                                </Button>
                            </div>
                        ) : (
                            <div className="divide-y">
                                {years.map((year) => (
                                    <div
                                        key={year.id}
                                        className={`flex items-center justify-between px-6 py-4 cursor-pointer transition-colors hover:bg-muted/30 ${selectedYear?.id === year.id ? 'bg-muted/50' : ''}`}
                                        onClick={() => setSelectedYear(year)}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div>
                                                <p className="text-sm font-medium">{year.year}/{year.year + 1}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {year.isActive ? 'Currently active' : 'Inactive'}
                                                </p>
                                            </div>
                                            {year.isActive && (
                                                <Badge className="text-xs gap-1">
                                                    <CheckCircle2 className="h-3 w-3" />
                                                    Active
                                                </Badge>
                                            )}
                                        </div>
                                        {!year.isActive && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={(e) => { e.stopPropagation(); handleActivateYear(year.id) }}
                                                disabled={activateYear.isPending}
                                            >
                                                Set Active
                                            </Button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Cutoffs Panel */}
                <Card>
                    <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-base flex items-center gap-2">
                                    <Target className="h-4 w-4" />
                                    JAMB General Cutoffs
                                    {selectedYear && (
                                        <span className="text-muted-foreground font-normal">
                                            — {selectedYear.year}/{selectedYear.year + 1}
                                        </span>
                                    )}
                                </CardTitle>
                                <CardDescription className="mt-1">
                                    Minimum JAMB scores per institution category for the selected year
                                </CardDescription>
                            </div>
                            {selectedYear && (
                                <Button
                                    size="sm"
                                    onClick={() => {
                                        setCutoffForm({ schoolCategoryId: '', minScore: '' })
                                        setCutoffDialogOpen(true)
                                    }}
                                >
                                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                                    Set Cutoff
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <Separator />
                    <CardContent className="p-0">
                        {!selectedYear ? (
                            <div className="text-center py-12 text-sm text-muted-foreground">
                                Select an admission year to view its cutoffs
                            </div>
                        ) : cutoffsLoading ? (
                            <div className="divide-y">
                                {Array.from({ length: 4 }).map((_, i) => (
                                    <div key={i} className="flex items-center justify-between px-6 py-4">
                                        <Skeleton className="h-4 w-40" />
                                        <Skeleton className="h-4 w-16" />
                                    </div>
                                ))}
                            </div>
                        ) : !cutoffs?.length ? (
                            <div className="text-center py-10 text-sm text-muted-foreground">
                                No general cutoffs set for {selectedYear.year}/{selectedYear.year + 1}.
                                <Button
                                    variant="link"
                                    className="block mx-auto mt-1"
                                    onClick={() => setCutoffDialogOpen(true)}
                                >
                                    Set the first cutoff
                                </Button>
                            </div>
                        ) : (
                            <div className="divide-y">
                                {cutoffs.map((cutoff) => (
                                    <div key={cutoff.id} className="flex items-center justify-between px-6 py-4">
                                        <div>
                                            <p className="text-sm font-medium">{cutoff.category?.name ?? 'Unknown Category'}</p>
                                            <p className="text-xs text-muted-foreground font-mono">{cutoff.category?.code}</p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="text-right">
                                                <p className="text-sm font-bold tabular-nums">{cutoff.minScore}</p>
                                                <p className="text-xs text-muted-foreground">min score</p>
                                            </div>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                className="h-8 w-8"
                                                onClick={() => {
                                                    setCutoffForm({ schoolCategoryId: cutoff.schoolCategoryId, minScore: cutoff.minScore.toString() })
                                                    setCutoffDialogOpen(true)
                                                }}
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Create Year Dialog */}
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Add Admission Year</DialogTitle>
                        <DialogDescription>Enter the starting year of the admission cycle (e.g. 2025 for 2025/2026).</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 mt-2">
                        <Label>Year <span className="text-destructive">*</span></Label>
                        <Input
                            type="number"
                            placeholder="e.g. 2025"
                            value={newYear}
                            onChange={(e) => setNewYear(e.target.value)}
                            min={2000}
                            max={2100}
                        />
                        {newYear && !isNaN(parseInt(newYear)) && (
                            <p className="text-xs text-muted-foreground">This will create year <strong>{newYear}/{parseInt(newYear) + 1}</strong></p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleCreateYear} disabled={createYear.isPending}>
                            {createYear.isPending ? 'Creating...' : 'Create Year'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Cutoff Dialog */}
            <Dialog open={cutoffDialogOpen} onOpenChange={setCutoffDialogOpen}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Set General Cutoff</DialogTitle>
                        <DialogDescription>
                            Set the minimum JAMB score for a school category in {selectedYear?.year}/{(selectedYear?.year ?? 0) + 1}.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 mt-2">
                        <div className="space-y-2">
                            <Label>School Category <span className="text-destructive">*</span></Label>
                            <div className="grid grid-cols-1 gap-2">
                                {categories?.map((cat) => (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setCutoffForm(f => ({ ...f, schoolCategoryId: cat.id }))}
                                        className={`flex items-center justify-between px-4 py-2.5 rounded-lg border text-sm text-left transition-colors ${cutoffForm.schoolCategoryId === cat.id
                                            ? 'border-primary bg-primary/5 text-primary'
                                            : 'border-border hover:bg-muted/40'
                                            }`}
                                    >
                                        <span>{cat.name}</span>
                                        <span className="text-xs text-muted-foreground font-mono">{cat.code}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Minimum Score (0–400) <span className="text-destructive">*</span></Label>
                            <Input
                                type="number"
                                min={0}
                                max={400}
                                placeholder="e.g. 200"
                                value={cutoffForm.minScore}
                                onChange={(e) => setCutoffForm(f => ({ ...f, minScore: e.target.value }))}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCutoffDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleSaveCutoff} disabled={upsertCutoff.isPending}>
                            {upsertCutoff.isPending ? 'Saving...' : 'Save Cutoff'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}