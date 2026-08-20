// /src/app/projecthub/creator/verify/page.tsx
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronRight, Upload, X, FileText, Code2, CheckCircle2, ShieldCheck, Info, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/system/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/system/select'
import { cn } from '@/lib/utils/projecthub'
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import { useAuthGuard } from '@/hooks/useAuthGuard'
import type { CreatorTrack, DeliverableType } from '@/types/projecthub'

const STEPS = [
  { id: 1, label: 'Your profile' },
  { id: 2, label: 'Work samples' },
  { id: 3, label: 'Review & submit' },
]

const SKILL_SUGGESTIONS = [
  'Python', 'PHP', 'JavaScript', 'React', 'Node.js', 'MySQL', 'MongoDB',
  'Academic writing', 'Research', 'Data analysis', 'Arduino', 'Java', 'C++',
  'Flutter', 'React Native', 'Laravel', 'Django', 'Flask', 'TensorFlow',
]

interface SampleFile {
  id: string
  fileUrl: string
  type: DeliverableType
  description: string
}

export default function CreatorVerifyPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  
  // ✅ Local state for creator status
  const [hasCreatorProfile, setHasCreatorProfile] = useState<boolean>(false)
  const [isVerifiedCreator, setIsVerifiedCreator] = useState<boolean>(false)
  const [checkingStatus, setCheckingStatus] = useState<boolean>(true)

  // ✅ Check creator status
  const checkCreatorStatus = async () => {
    try {
      const profile = await projecthubService.creator.getMe()
      setHasCreatorProfile(true)
      setIsVerifiedCreator(profile.isVerified)
      return profile
    } catch (error) {
      setHasCreatorProfile(false)
      setIsVerifiedCreator(false)
      return null
    } finally {
      setCheckingStatus(false)
    }
  }

  // Check if user already has a profile or is verified
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      checkCreatorStatus()
    } else if (!isLoading && !isAuthenticated) {
      setCheckingStatus(false)
    }
  }, [isAuthenticated, isLoading])

  // Redirect if already verified
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/projecthub/creator/verify')
      return
    }
    
    if (!isLoading && isAuthenticated && !checkingStatus && isVerifiedCreator) {
      router.push('/projecthub/dashboard')
    }
  }, [isAuthenticated, isLoading, checkingStatus, isVerifiedCreator, router])

  const [step, setStep] = useState(1)
  const [profile, setProfile] = useState({
    bio: '',
    skills: [] as string[],
    tracks: '' as CreatorTrack | '',
    portfolioLinks: [''],
  })
  const [skillInput, setSkillInput] = useState('')
  const [samples, setSamples] = useState<SampleFile[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)

  // Loading state
  if (isLoading || checkingStatus) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">{checkingStatus ? 'Checking profile...' : 'Loading...'}</p>
        </div>
      </div>
    )
  }

  // Not authenticated
  if (!isAuthenticated) {
    return null
  }

  function addSkill(s: string) {
    const v = s.trim()
    if (v && !profile.skills.includes(v) && profile.skills.length < 20) {
      setProfile(p => ({ ...p, skills: [...p.skills, v] }))
    }
    setSkillInput('')
  }

  function removeSkill(s: string) {
    setProfile(p => ({ ...p, skills: p.skills.filter(x => x !== s) }))
  }

  function addSampleFile() {
    const newSample: SampleFile = {
      id: `sample-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      fileUrl: '',
      type: 'PDF',
      description: '',
    }
    setSamples(prev => [...prev, newSample])
  }

  function removeSample(id: string) {
    setSamples(prev => prev.filter(s => s.id !== id))
  }

  function updateSample(id: string, key: keyof SampleFile, value: string) {
    setSamples(prev => prev.map(s => s.id === id ? { ...s, [key]: value } : s))
  }

  function validateStep1(): boolean {
    if (!profile.tracks) {
      setError('Please select what you offer (Academic, Practical, or Both)')
      return false
    }
    if (!profile.bio.trim() || profile.bio.length < 20) {
      setError('Bio must be at least 20 characters')
      return false
    }
    if (profile.skills.length === 0) {
      setError('Please add at least one skill')
      return false
    }
    setError(null)
    return true
  }

  function validateStep2(): boolean {
    if (samples.length === 0) {
      setError('Please add at least one work sample')
      return false
    }
    const invalidSamples = samples.filter(s => !s.fileUrl.trim() || !s.description.trim())
    if (invalidSamples.length > 0) {
      setError('All samples must have a URL and description')
      return false
    }
    setError(null)
    return true
  }

  function goToStep(stepNum: number) {
    if (stepNum === 2 && !validateStep1()) return
    if (stepNum === 3 && !validateStep2()) return
    setStep(stepNum)
    setError(null)
    setApiError(null)
  }

  async function handleSubmit() {
    if (!validateStep2()) return
    
    setSubmitting(true)
    setApiError(null)
    setError(null)

    try {
      // First, create or update creator profile
      const profileData = await projecthubService.creator.create({
        bio: profile.bio,
        skills: profile.skills,
        tracks: profile.tracks as CreatorTrack,
        portfolioLinks: profile.portfolioLinks.filter(link => link.trim()),
      })

      // Then submit verification samples
      await projecthubService.verification.submit({
        samples: samples.map(s => ({
          fileUrl: s.fileUrl,
          type: s.type,
          description: s.description,
        })),
      })

      // ✅ Refresh creator status locally
      await checkCreatorStatus()
      
      setDone(true)
    } catch (err: any) {
      console.error('Failed to submit verification:', err)
      setApiError(err.response?.data?.message || 'Failed to submit verification. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <div className="max-w-lg mx-auto text-center py-16 space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 mx-auto">
          <CheckCircle2 className="h-8 w-8 text-emerald-600" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Application submitted!</h1>
        <p className="text-sm text-muted-foreground">
          Our team will review your samples within 24–48 hours. You'll be notified by email once reviewed.
          The verification fee of ₦5,000 is only charged if you're approved.
        </p>
        <Button asChild className="mt-4">
          <Link href="/projecthub">Back to marketplace</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub" className="hover:text-foreground">ProjectHub</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground">Become a verified creator</span>
      </nav>

      <div>
        <h1 className="text-xl font-bold text-foreground">Creator verification</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Verified creators get the ✓ badge, appear in the directory, and can bid on open requests.
        </p>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-4">
          <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-destructive">Please fix the following:</p>
            <p className="text-sm text-destructive/80">{error}</p>
          </div>
        </div>
      )}

      {apiError && (
        <div className="flex items-start gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-4">
          <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-destructive">Submission failed</p>
            <p className="text-sm text-destructive/80">{apiError}</p>
          </div>
        </div>
      )}

      {/* Stepper */}
      <div className="flex items-center gap-0">
        {STEPS.map((s, i) => (
          <div key={s.id} className="flex items-center flex-1 last:flex-none">
            <button
              type="button"
              onClick={() => goToStep(s.id)}
              className="flex items-center gap-2 flex-shrink-0"
              disabled={s.id > step}
            >
              <div className={cn(
                'flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors',
                step > s.id ? 'border-emerald-500 bg-emerald-500 text-white'
                  : step === s.id ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-background text-muted-foreground',
              )}>
                {step > s.id ? <CheckCircle2 className="h-3.5 w-3.5" /> : s.id}
              </div>
              <span className={cn('text-xs font-medium', step === s.id ? 'text-foreground' : 'text-muted-foreground')}>
                {s.label}
              </span>
            </button>
            {i < STEPS.length - 1 && (
              <div className={cn('flex-1 h-px mx-3', step > s.id ? 'bg-emerald-400' : 'bg-border')} />
            )}
          </div>
        ))}
      </div>

      {/* ── Step 1: Profile ── */}
      {step === 1 && (
        <div className="space-y-5">
          {/* Creator track */}
          <div className="space-y-2">
            <Label>What will you offer? <span className="text-destructive">*</span></Label>
            <div className="grid grid-cols-3 gap-3">
              {([
                { value: 'ACADEMIC', label: 'Academic writer', desc: 'Writeups, thesis, reports' },
                { value: 'PRACTICAL', label: 'Developer', desc: 'Software, apps, systems' },
                { value: 'BOTH', label: 'Both', desc: 'Writeups + development' },
              ] as const).map(t => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setProfile(p => ({ ...p, tracks: t.value }))}
                  className={cn(
                    'rounded-xl border p-3 text-left transition-all',
                    profile.tracks === t.value
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-border hover:border-foreground/30',
                  )}
                >
                  <p className="text-xs font-medium text-foreground">{t.label}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Bio */}
          <div className="space-y-1.5">
            <Label htmlFor="bio">Short bio <span className="text-destructive">*</span></Label>
            <Textarea
              id="bio"
              placeholder="Tell buyers about your background, experience, and what you specialise in…"
              rows={4}
              value={profile.bio}
              onChange={e => setProfile(p => ({ ...p, bio: e.target.value }))}
              maxLength={1000}
            />
            <p className="text-xs text-muted-foreground">{profile.bio.length} / 1000</p>
          </div>

          {/* Skills */}
          <div className="space-y-1.5">
            <Label>Skills <span className="text-destructive">*</span></Label>
            <div className="flex gap-2">
              <Input
                placeholder="Add a skill (e.g. Python, Academic writing)…"
                value={skillInput}
                onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(skillInput) } }}
              />
              <Button type="button" variant="outline" onClick={() => addSkill(skillInput)}>Add</Button>
            </div>
            {/* Suggestions */}
            <div className="flex flex-wrap gap-1.5">
              {SKILL_SUGGESTIONS.filter(s => !profile.skills.includes(s)).slice(0, 10).map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addSkill(s)}
                  className="text-[11px] rounded-full border px-2.5 py-0.5 text-muted-foreground hover:border-primary hover:text-primary transition-colors"
                >
                  + {s}
                </button>
              ))}
            </div>
            {/* Selected */}
            {profile.skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {profile.skills.map(s => (
                  <span key={s} className="inline-flex items-center gap-1 rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-xs font-medium text-primary">
                    {s}
                    <button type="button" onClick={() => removeSkill(s)} className="hover:text-primary/70">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Portfolio links */}
          <div className="space-y-1.5">
            <Label>Portfolio / GitHub link <span className="text-muted-foreground text-xs font-normal">(optional)</span></Label>
            <Input
              placeholder="https://github.com/yourusername"
              value={profile.portfolioLinks[0]}
              onChange={e => setProfile(p => ({ ...p, portfolioLinks: [e.target.value] }))}
            />
          </div>

          <Button
            className="w-full"
            onClick={() => goToStep(2)}
          >
            Continue to work samples →
          </Button>
        </div>
      )}

      {/* ── Step 2: Work samples ── */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="rounded-xl bg-muted/50 border p-4 flex items-start gap-3">
            <Info className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
            <div className="text-xs text-muted-foreground space-y-1">
              <p><strong className="text-foreground">What to submit:</strong></p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>Academic track: 2–5 completed project writeups (PDF or DOCX)</li>
                <li>Developer track: 1–2 working projects (GitHub link, hosted demo, or ZIP)</li>
                <li>Both tracks: mix of the above</li>
              </ul>
              <p className="pt-1">Our team checks for plagiarism (must be &lt;15%) and quality before approving.</p>
            </div>
          </div>

          {/* Sample items */}
          <div className="space-y-3">
            {samples.map(sample => (
              <div key={sample.id} className="rounded-xl border bg-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-lg',
                      sample.type === 'GITHUB_LINK' || sample.type === 'EXTERNAL_LINK' 
                        ? 'bg-violet-50' 
                        : 'bg-primary/10'
                    )}>
                      {sample.type === 'GITHUB_LINK' || sample.type === 'EXTERNAL_LINK' ? (
                        <Code2 className="h-4 w-4 text-violet-600" />
                      ) : (
                        <FileText className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">Sample #{samples.indexOf(sample) + 1}</span>
                  </div>
                  <button type="button" onClick={() => removeSample(sample.id)} className="text-muted-foreground hover:text-foreground">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">File type</Label>
                    <Select value={sample.type} onValueChange={v => updateSample(sample.id, 'type', v as DeliverableType)}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PDF">PDF document</SelectItem>
                        <SelectItem value="DOCX">Word document (DOCX)</SelectItem>
                        <SelectItem value="ZIP">ZIP (source code)</SelectItem>
                        <SelectItem value="GITHUB_LINK">GitHub repository</SelectItem>
                        <SelectItem value="EXTERNAL_LINK">External link</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">File URL or link <span className="text-destructive">*</span></Label>
                    <Input
                      className="h-8 text-xs"
                      placeholder="https://drive.google.com/…"
                      value={sample.fileUrl}
                      onChange={e => updateSample(sample.id, 'fileUrl', e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Brief description <span className="text-destructive">*</span></Label>
                  <Input
                    className="h-8 text-xs"
                    placeholder="e.g. BSc FYP writeup on hospital management system, 5 chapters, UNILAG"
                    value={sample.description}
                    onChange={e => updateSample(sample.id, 'description', e.target.value)}
                  />
                </div>
              </div>
            ))}

            {/* Add sample button */}
            <button
              type="button"
              onClick={addSampleFile}
              className="w-full rounded-xl border-2 border-dashed border-border hover:border-primary/40 p-5 flex flex-col items-center gap-2 text-muted-foreground hover:text-primary transition-colors"
            >
              <Upload className="h-6 w-6" />
              <span className="text-sm font-medium">Add a work sample</span>
              <span className="text-xs">PDF, DOCX, ZIP file link, or GitHub URL</span>
            </button>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={() => goToStep(1)}>← Back</Button>
            <Button
              className="flex-1"
              onClick={() => goToStep(3)}
            >
              Continue to review →
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 3: Review & submit ── */}
      {step === 3 && (
        <div className="space-y-5">
          {/* Profile summary */}
          <div className="rounded-xl border bg-card p-4 space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Your profile</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <p className="text-muted-foreground">Track</p>
                <p className="font-medium text-foreground capitalize">
                  {profile.tracks?.toLowerCase().replace('_', ' + ')}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Skills</p>
                <p className="font-medium text-foreground text-xs">{profile.skills.join(', ')}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Bio</p>
              <p className="text-xs text-foreground mt-0.5 leading-relaxed line-clamp-3">{profile.bio}</p>
            </div>
          </div>

          {/* Samples summary */}
          <div className="rounded-xl border bg-card p-4 space-y-2">
            <h3 className="text-sm font-semibold text-foreground">Work samples ({samples.length})</h3>
            {samples.map(s => (
              <div key={s.id} className="flex items-center gap-2 text-xs text-muted-foreground">
                <FileText className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="flex-1 truncate">{s.description || 'Untitled sample'}</span>
                <span className="bg-muted rounded px-1.5 py-0.5 text-[10px]">{s.type}</span>
              </div>
            ))}
          </div>

          {/* Fee note */}
          {/* <div className="rounded-xl border bg-amber-50 border-amber-200 p-4 flex items-start gap-3">
            <ShieldCheck className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-700 space-y-1">
              <p className="font-medium text-amber-800">Verification fee — ₦5,000</p>
              <p>This fee is only charged <strong>after your samples are approved</strong>. If rejected, you pay nothing. The fee is a one-time payment to join as a verified creator.</p>
            </div>
          </div> */}

          <div className="flex gap-3">
            <Button variant="outline" onClick={() => goToStep(2)}>← Back</Button>
            <Button className="flex-1" onClick={handleSubmit} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting…
                </>
              ) : (
                'Submit application'
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}