// In check-form.tsx - Complete updated component

'use client'

import { useState, useEffect } from 'react'
import { Plus, Trash2, ChevronRight, ChevronLeft } from 'lucide-react'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import {
    useSubjects,
    useCourses,
    useSchools,
    useAdmissionYears,
    useUserProfiles,
    useUserProfile,
    useUpdateUserProfile
} from '@/hooks/use-crosscheck'
import { useAuth } from '@/contexts/AuthContext' // Adjust path as needed
import { SubjectSearchSelect } from '@/components/crosscheck/subject-search-select'

// ─── Types ────────────────────────────────────────────────────────────────────
interface OlevelEntry { subjectId: string; grade: number; sitting: number }
interface JambEntry { subjectId: string; score: string }

export interface FormState {
    // Who are we checking for?
    checkType: 'self' | 'other';
    saveProfile: boolean;
    savedProfileId?: string;

    // Personal details
    fullName: string;

    // Academic details
    jambScore: string;
    jambYear: string;
    sittings: string;
    olevelResults: OlevelEntry[];
    jambSubjects: JambEntry[];

    // Course and school
    courseId: string;
    schoolId: string;
    admissionYearId: string;
}

export interface CheckResult {
    id: string
    eligibilityStatus: 'eligible' | 'partial' | 'not_eligible'
    finalCutoff: number | null
    course?: { id: string; name: string; category: string }
    school?: { id: string; name: string } | null
    checks: {
        isEligible: boolean
        finalCutoff: number | null
        failReasons: { type: string; message: string; details: any }[]
        olevel: {
            passed: boolean
            message: string
            details: { fails: string[]; warnings: string[]; totalRequirements: number; metRequirements: number }
        }
        jamb: {
            passed: boolean
            message: string
            details: { fails: string[]; totalRequired: number; metCount: number; optionalMatches?: string[] }
        }
        cutoff: {
            passed: boolean
            cutoff: number | null
            message: string
            details: { jambScore: number; requiredCutoff: number | null; difference: number | null }
        }
    }
    createdAt: string
    formData?: FormState // Add this to pass form data to result
    courseRequirements?: {
        olevel: {
            subjectId: string;
            subjectName: string;
            isCompulsory: boolean;
            minGrade: number;
        }[];
        jamb: {
            subjectId: string;
            subjectName: string;
            isCompulsory: boolean;
        }[];
    };
    studentData?: {
        olevel: {
            subjectId: string;
            subjectName: string;
            grade: number;
        }[];
        jamb: {
            subjectId: string;
            subjectName: string;
            score: number | null;
        }[];
    };
}

interface CheckFormProps {
    onResult: (result: CheckResult) => void
    onChecking: (v: boolean) => void
}

// ─── Constants ────────────────────────────────────────────────────────────────
const GRADE_OPTIONS = [
    { value: 1, label: 'A1' }, { value: 2, label: 'B2' }, { value: 3, label: 'B3' },
    { value: 4, label: 'C4' }, { value: 5, label: 'C5' }, { value: 6, label: 'C6' },
    { value: 7, label: 'D7' }, { value: 8, label: 'E8' }, { value: 9, label: 'F9' },
]

const STEPS = [
    { id: 1, label: 'Your Details' },
    { id: 2, label: 'Course' },
    { id: 3, label: 'School' },
    { id: 4, label: 'Review' },
]

// ─── Validation ───────────────────────────────────────────────────────────────
function validateStep(step: number, form: FormState): string | null {
    if (step === 1) {
        if (!form.jambScore && !form.jambSubjects.some(j => j.score)) return 'Enter JAMB score or subject scores.'
        if (!form.jambYear) return 'Select your JAMB year.'
        if (form.jambSubjects.length !== 4) return `Add exactly 4 JAMB subjects (${form.jambSubjects.length} added).`
        if (form.jambSubjects.some(j => !j.subjectId)) return 'Select a subject for each JAMB row.'
        if (form.olevelResults.length < 5) return `Add at least 5 O'Level subjects (${form.olevelResults.length} added).`
        if (form.olevelResults.some(r => !r.subjectId)) return 'Select a subject for each O\'Level row.'
        return null
    }
    if (step === 2) return form.courseId ? null : 'Select a course.'
    if (step === 3) return form.admissionYearId ? null : 'Select an admission year.'
    return null
}

// ─── Shared primitives ────────────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="ck-field">
            <label className="ck-label">{label}</label>
            {children}
        </div>
    )
}

function CkInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
    return <input className="ck-input" {...props} />
}

function CkSelect({
    value, onChange, placeholder, children,
}: {
    value: string; onChange: (v: string) => void; placeholder?: string; children: React.ReactNode
}) {
    return (
        <select className="ck-select" value={value} onChange={e => onChange(e.target.value)}>
            {placeholder && <option value="">{placeholder}</option>}
            {children}
        </select>
    )
}

// ─── Step Components (same as before, but update JAMB subjects to use auto-calc) ───
function Step1({ form, onChange, onUpdateJambSubjects, calculatedScore }: {
    form: FormState;
    onChange: (k: keyof FormState, v: any) => void;
    onUpdateJambSubjects: (subjects: JambEntry[]) => void;
    calculatedScore: number;
}) {
    const { data: subjectsData } = useSubjects({ status: 'active', limit: 100 })
    const { data: userProfiles } = useUserProfiles()
    const subjects = subjectsData?.items ?? []
    // At the top of your component or in a utils file
    const generateYearOptions = (yearsBack = 5, yearsForward = 0) => {
        const currentYear = new Date().getFullYear();
        const startYear = currentYear - yearsBack;
        const endYear = currentYear + yearsForward;
        const years = [];

        for (let year = startYear; year <= endYear; year++) {
            years.push(year);
        }

        return years.reverse(); // Show latest first
    };

    return (
        <div className="ck-step-content">
            {/* Who are you checking for? */}
            <div className="ck-section">
                <div className="ck-section-title">Who are you checking for?</div>
                <div className="ck-grid-2">
                    <label className="ck-radio-label">
                        <input
                            type="radio"
                            checked={form.checkType === 'self'}
                            onChange={() => onChange('checkType', 'self')}
                        />
                        <span>Myself</span>
                    </label>
                    <label className="ck-radio-label">
                        <input
                            type="radio"
                            checked={form.checkType === 'other'}
                            onChange={() => onChange('checkType', 'other')}
                        />
                        <span>Someone else</span>
                    </label>
                </div>
            </div>

            {/* For self-check: show saved profiles */}
            {form.checkType === 'self' && userProfiles && userProfiles.length > 0 && (
                <div className="ck-section">
                    <div className="ck-section-title">Saved Profiles</div>
                    <CkSelect
                        value={form.savedProfileId || ''}
                        onChange={v => onChange('savedProfileId', v)}
                        placeholder="Select a saved profile or create new"
                    >
                        <option value="">+ Create new profile</option>
                        {userProfiles.map(profile => (
                            <option key={profile.id} value={profile.id}>
                                {profile.fullName || 'Unnamed'} - JAMB {profile.jambYear}
                            </option>
                        ))}
                    </CkSelect>
                </div>
            )}

            {/* Basic info */}
            <div className="ck-section">
                <div className="ck-section-title">Personal Information</div>
                <div className="ck-grid-2">
                    <Field label="Full name">
                        <CkInput
                            placeholder={form.checkType === 'self' ? "Your full name" : "Candidate's full name"}
                            value={form.fullName}
                            onChange={e => onChange('fullName', e.target.value)}
                        />
                    </Field>
                    <Field label="JAMB score">
                        <CkInput
                            type="number"
                            min={0}
                            max={400}
                            placeholder="Auto-calculated from subjects"
                            value={form.jambScore}
                            onChange={e => onChange('jambScore', e.target.value)}
                        />
                        {calculatedScore > 0 && !form.jambScore && (
                            <div className="ck-tally ok" style={{ marginTop: '4px', fontSize: '11px' }}>
                                Auto-calculated: {calculatedScore}
                            </div>
                        )}
                    </Field>


                    <Field label="JAMB year">
                        <CkSelect
                            value={form.jambYear}
                            onChange={v => onChange('jambYear', v)}
                            placeholder="Select year"
                        >
                            {generateYearOptions(5, 0).map(year => (
                                <option key={year} value={String(year)}>
                                    {year} {year === new Date().getFullYear() ? '(Current)' : ''}
                                </option>
                            ))}
                        </CkSelect>
                    </Field>
                    <Field label="Sittings">
                        <CkSelect
                            value={form.sittings}
                            onChange={v => onChange('sittings', v)}
                        >
                            <option value="1">1 Sitting</option>
                            <option value="2">2 Sittings</option>
                        </CkSelect>
                    </Field>
                </div>
            </div>

            {/* Save profile option */}
            {form.checkType === 'other' && (
                <div className="ck-section">
                    <label className="ck-checkbox-label">
                        <input
                            type="checkbox"
                            checked={form.saveProfile}
                            onChange={e => onChange('saveProfile', e.target.checked)}
                        />
                        <span>Save this profile for future checks</span>
                    </label>
                </div>
            )}

            {/* JAMB Subjects */}
            <div className="ck-section">
                <div className="ck-section-header">
                    <div>
                        <div className="ck-section-title">JAMB Subjects</div>
                        <div className="ck-section-sub">Select exactly 4. English is compulsory.</div>
                    </div>
                    <button
                        className="ck-add-btn"
                        onClick={() => {
                            if (form.jambSubjects.length < 4) {
                                onUpdateJambSubjects([...form.jambSubjects, { subjectId: '', score: '' }])
                            }
                        }}
                        disabled={form.jambSubjects.length >= 4}
                    >
                        <Plus size={13} /> Add
                    </button>
                </div>
                {form.jambSubjects.length === 0
                    ? <div className="ck-empty">No subjects added yet</div>
                    : form.jambSubjects.map((j, i) => (
                        <div key={i} className="ck-row">
                            <span className="ck-row-num">{i + 1}</span>
                            {/* <CkSelect
                                value={j.subjectId}
                                onChange={v => {
                                    const updated = [...form.jambSubjects];
                                    updated[i] = { ...updated[i], subjectId: v };
                                    onUpdateJambSubjects(updated);
                                }}
                                placeholder="Subject"
                            >
                                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}{s.isGlobalCompulsory ? ' ★' : ''}</option>)}
                            </CkSelect> */}
                            <SubjectSearchSelect
                                value={j.subjectId}
                                onChange={(id) => {
                                    const updated = [...form.jambSubjects];
                                    updated[i] = { ...updated[i], subjectId: id };
                                    onUpdateJambSubjects(updated);
                                }}
                                placeholder="Subject"
                                showRequiredStar
                            />
                            <CkInput
                                type="number"
                                min={0}
                                max={100}
                                placeholder="Score"
                                style={{ width: 72 }}
                                value={j.score}
                                onChange={e => {
                                    const updated = [...form.jambSubjects];
                                    updated[i] = { ...updated[i], score: e.target.value };
                                    onUpdateJambSubjects(updated);
                                }}
                            />
                            <button
                                className="ck-remove-btn"
                                onClick={() => {
                                    const updated = form.jambSubjects.filter((_, idx) => idx !== i);
                                    onUpdateJambSubjects(updated);
                                }}
                            >
                                <Trash2 size={13} />
                            </button>
                        </div>
                    ))
                }
            </div>

            {/* O'Level Section */}
            <div className="ck-section">
                <div className="ck-section-header">
                    <div>
                        <div className="ck-section-title">O'Level Results</div>
                        <div className="ck-section-sub">Minimum 5 subjects required.</div>
                    </div>
                    <button
                        className="ck-add-btn"
                        onClick={() => {
                            onChange('olevelResults', [...form.olevelResults, { subjectId: '', grade: 6, sitting: 1 }])
                        }}
                    >
                        <Plus size={13} /> Add
                    </button>
                </div>
                {form.olevelResults.length === 0
                    ? <div className="ck-empty">No results added yet</div>
                    : form.olevelResults.map((r, i) => (
                        <div key={i} className="ck-row ck-olevel-row">
                            {/* <CkSelect
                                value={r.subjectId}
                                onChange={v => {
                                    const updated = [...form.olevelResults];
                                    updated[i] = { ...updated[i], subjectId: v };
                                    onChange('olevelResults', updated);
                                }}
                                placeholder="Subject"
                            >
                                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </CkSelect> */}
                            <SubjectSearchSelect
  value={r.subjectId}
  onChange={(id) => {
    const updated = [...form.olevelResults];
    updated[i] = { ...updated[i], subjectId: id };
    onChange('olevelResults', updated);
  }}
  placeholder="Subject"
/>
                            <CkSelect
                                value={String(r.grade)}
                                onChange={v => {
                                    const updated = [...form.olevelResults];
                                    updated[i] = { ...updated[i], grade: Number(v) };
                                    onChange('olevelResults', updated);
                                }}
                            >
                                {GRADE_OPTIONS.map(g => <option key={g.value} value={String(g.value)}>{g.label}</option>)}
                            </CkSelect>
                            <CkSelect
                                value={String(r.sitting)}
                                onChange={v => {
                                    const updated = [...form.olevelResults];
                                    updated[i] = { ...updated[i], sitting: Number(v) };
                                    onChange('olevelResults', updated);
                                }}
                            >
                                <option value="1">1st</option>
                                <option value="2">2nd</option>
                            </CkSelect>
                            <button
                                className="ck-remove-btn"
                                onClick={() => {
                                    const updated = form.olevelResults.filter((_, idx) => idx !== i);
                                    onChange('olevelResults', updated);
                                }}
                            >
                                <Trash2 size={13} />
                            </button>
                        </div>
                    ))
                }
            </div>
        </div>
    )
}

// ─── Step 2 (same as before) ───────────────────────────────────────────────────
function Step2({ form, onChange }: { form: FormState; onChange: (k: keyof FormState, v: any) => void }) {
    const [search, setSearch] = useState('')
    const [category, setCategory] = useState('all')
    const { data } = useCourses({ search, category: category === 'all' ? undefined : category, status: 'active', limit: 20 })
    const CATS = ['Science', 'Engineering', 'Medicine', 'Arts', 'Social Sciences', 'Law', 'Education', 'Agriculture', 'Business', 'Pharmacy', 'Technology']

    return (
        <div className="ck-step-content">
            <div className="ck-section">
                <div className="ck-section-title">Choose Your Course</div>
                <div className="ck-search-row">
                    <CkInput placeholder="Search courses..." value={search} onChange={e => setSearch(e.target.value)} style={{ flex: 1 }} />
                    <CkSelect value={category} onChange={setCategory}>
                        <option value="all">All categories</option>
                        {CATS.map(c => <option key={c} value={c}>{c}</option>)}
                    </CkSelect>
                </div>
                <div className="ck-course-list">
                    {!data?.items?.length
                        ? <div className="ck-empty">No courses found</div>
                        : data.items.map(course => (
                            <button
                                key={course.id}
                                className={`ck-course-item ${form.courseId === course.id ? 'selected' : ''}`}
                                onClick={() => onChange('courseId', course.id)}
                            >
                                <div className="ck-course-info">
                                    <span className="ck-course-name">{course.name}</span>
                                    <span className="ck-course-cat">{course.category}</span>
                                </div>
                                {form.courseId === course.id && <span className="ck-check-mark">✓</span>}
                            </button>
                        ))
                    }
                </div>
            </div>
        </div>
    )
}

// ─── Step 3 (same as before) ───────────────────────────────────────────────────
function Step3({ form, onChange }: { form: FormState; onChange: (k: keyof FormState, v: any) => void }) {
    const [search, setSearch] = useState('')
    const { data: schoolsData } = useSchools({ search, limit: 15 })
    const { data: years } = useAdmissionYears()

    return (
        <div className="ck-step-content">
            <div className="ck-section">
                <div className="ck-section-title">School & Admission Year</div>
                <Field label="Admission year *">
                    <CkSelect value={form.admissionYearId} onChange={v => onChange('admissionYearId', v)} placeholder="Select year">
                        {(years ?? []).map(y => <option key={y.id} value={y.id}>{y.year}{y.isActive ? ' (Current)' : ''}</option>)}
                    </CkSelect>
                </Field>
            </div>
            <div className="ck-section">
                <div className="ck-section-header">
                    <div className="ck-section-title">School <span style={{ fontWeight: 400, opacity: 0.5 }}>(optional)</span></div>
                    {form.schoolId && <button className="ck-ghost-btn" onClick={() => onChange('schoolId', '')}>Clear</button>}
                </div>
                <CkInput placeholder="Search schools..." value={search} onChange={e => setSearch(e.target.value)} style={{ marginBottom: 8 }} />
                <div className="ck-course-list">
                    <button
                        className={`ck-course-item ${!form.schoolId ? 'selected' : ''}`}
                        onClick={() => onChange('schoolId', '')}
                    >
                        <div className="ck-course-info">
                            <span className="ck-course-name">General cutoffs only</span>
                            <span className="ck-course-cat">Check against JAMB nationwide benchmark</span>
                        </div>
                        {!form.schoolId && <span className="ck-check-mark">✓</span>}
                    </button>
                    {(schoolsData?.items ?? []).map(school => (
                        <button
                            key={school.id}
                            className={`ck-course-item ${form.schoolId === school.id ? 'selected' : ''}`}
                            onClick={() => onChange('schoolId', school.id)}
                        >
                            <div className="ck-course-info">
                                <span className="ck-course-name">{school.name}</span>
                                <span className="ck-course-cat">{school.category?.name} · {school.ownership}</span>
                            </div>
                            {form.schoolId === school.id && <span className="ck-check-mark">✓</span>}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    )
}

// ─── Step 4 (same as before) ───────────────────────────────────────────────────
function Step4({ form, subjects, courses, schools }: { form: FormState; subjects: any[]; courses: any[]; schools: any[] }) {
    const course = courses.find(c => c.id === form.courseId)
    const school = schools.find(s => s.id === form.schoolId)
    const getSubjectName = (id: string) => subjects.find(s => s.id === id)?.name ?? id
    const GRADE_MAP: Record<number, string> = { 1: 'A1', 2: 'B2', 3: 'B3', 4: 'C4', 5: 'C5', 6: 'C6', 7: 'D7', 8: 'E8', 9: 'F9' }

    return (
        <div className="ck-step-content">
            <div className="ck-section">
                <div className="ck-section-title">Review & Confirm</div>
                <div className="ck-section-sub">Verify your details before running the check.</div>
            </div>
            <div className="ck-review-block">
                <div className="ck-review-label">JAMB Details</div>
                <div className="ck-review-grid">
                    <div><span>Name</span><strong>{form.fullName || '—'}</strong></div>
                    <div><span>Score</span><strong>{form.jambScore || '—'}</strong></div>
                    <div><span>Year</span><strong>{form.jambYear || '—'}</strong></div>
                    <div><span>Sittings</span><strong>{form.sittings}</strong></div>
                </div>
            </div>
            <div className="ck-review-block">
                <div className="ck-review-label">JAMB Subjects</div>
                <div className="ck-tag-list">
                    {form.jambSubjects.map((j, i) => (
                        <span key={i} className="ck-tag">{getSubjectName(j.subjectId)}{j.score ? ` · ${j.score}` : ''}</span>
                    ))}
                </div>
            </div>
            <div className="ck-review-block">
                <div className="ck-review-label">O'Level Results</div>
                <div className="ck-tag-list">
                    {form.olevelResults.map((r, i) => (
                        <span key={i} className="ck-tag">{getSubjectName(r.subjectId)} — {GRADE_MAP[r.grade]}{r.sitting === 2 ? ' (2nd)' : ''}</span>
                    ))}
                </div>
            </div>
            <div className="ck-review-block">
                <div className="ck-review-label">Course & School</div>
                <div className="ck-review-grid">
                    <div><span>Course</span><strong>{course?.name ?? '—'}</strong></div>
                    <div><span>School</span><strong>{school?.name ?? 'General cutoffs'}</strong></div>
                </div>
            </div>
        </div>
    )
}

// ─── Main CheckForm Component ───────────────────────────────────────────────────
export function CheckForm({ onResult, onChecking }: CheckFormProps) {
    const { user } = useAuth() // Now used!
    const { data: userProfile, isLoading: profileLoading } = useUserProfile() // Now used!
    const updateProfile = useUpdateUserProfile() // Now used!

    const [step, setStep] = useState(1)
    const [error, setError] = useState<string | null>(null)
    const [submitting, setSubmitting] = useState(false)

    const [form, setForm] = useState<FormState>({
        checkType: 'self',
        saveProfile: false,
        savedProfileId: '',
        fullName: '',
        jambScore: '',
        jambYear: '',
        sittings: '1',
        olevelResults: [],
        jambSubjects: [],
        courseId: '',
        schoolId: '',
        admissionYearId: '',
    });

    const { data: subjectsData } = useSubjects({ status: 'active', limit: 100 })
    const { data: coursesData } = useCourses({ limit: 100 })
    const { data: schoolsData } = useSchools({ limit: 100 })
    const { data: years } = useAdmissionYears()


    // Set default admission year to current active year
    useEffect(() => {
        if (years && !form.admissionYearId) {
            const activeYear = years.find(y => y.isActive)
            if (activeYear) {
                setForm(prev => ({ ...prev, admissionYearId: activeYear.id }))
            }
        }
    }, [years])

    // Load user profile on mount
    useEffect(() => {
        if (user && userProfile) {
            // Auto-calculate JAMB score from subjects
            const calculatedScore = userProfile.jambSubjects?.reduce(
                (sum: number, s: any) => sum + (s.score || 0), 0
            ) || userProfile.jambScore;

            setForm(prev => ({
                ...prev,
                fullName: userProfile.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
                jambScore: calculatedScore?.toString() || '',
                jambYear: userProfile.jambYear?.toString() || '',
                sittings: userProfile.sittings?.toString() || '1',
                olevelResults: userProfile.olevelResults?.map((r: any) => ({
                    subjectId: r.subjectId,
                    grade: r.grade,
                    sitting: r.sitting || 1,
                })) || [],
                jambSubjects: userProfile.jambSubjects?.map((s: any) => ({
                    subjectId: s.subjectId,
                    score: s.score?.toString() || '',
                })) || [],
            }));
        } else if (user) {
            setForm(prev => ({
                ...prev,
                fullName: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
            }));
        }
    }, [user, userProfile]);

    function onChange(key: keyof FormState, value: any) {
        setForm(f => ({ ...f, [key]: value }))
    }

    // Auto-calculate total JAMB score when subject scores change
    const calculateTotalJambScore = (subjects: JambEntry[]) => {
        return subjects.reduce((sum, s) => sum + (Number(s.score) || 0), 0);
    };

    const calculatedScore = calculateTotalJambScore(form.jambSubjects);

    // Update jamb subjects and auto-set total score if not manually entered
    const handleUpdateJambSubjects = (subjects: JambEntry[]) => {
        setForm(prev => ({ ...prev, jambSubjects: subjects }));
        const total = calculateTotalJambScore(subjects);
        if (total > 0 && !form.jambScore) {
            setForm(prev => ({ ...prev, jambScore: total.toString() }));
        }
    };



    function handleNext() {
        const err = validateStep(step, form)
        if (err) { setError(err); return }
        setError(null)
        setStep(s => s + 1)
    }

    function handleBack() {
        setError(null)
        setStep(s => s - 1)
    }

    async function handleSubmit() {
        setSubmitting(true)
        setError(null)
        onChecking(true)

        try {
            const totalFromSubjects = calculateTotalJambScore(form.jambSubjects);
            const finalJambScore = form.jambScore
                ? Number(form.jambScore)
                : totalFromSubjects > 0 ? totalFromSubjects : 0;

            const requestData = {
                checkForSelf: form.checkType === 'self',
                fullName: form.fullName,
                isTemporary: form.checkType === 'other' && !form.saveProfile,
                jambScore: finalJambScore,
                jambYear: Number(form.jambYear),
                sittings: Number(form.sittings),
                olevelResults: form.olevelResults.map(r => ({
                    subjectId: r.subjectId,
                    grade: r.grade,
                    sitting: r.sitting,
                })),
                jambSubjects: form.jambSubjects.map(j => ({
                    subjectId: j.subjectId,
                    score: j.score ? Number(j.score) : undefined,
                })),
                courseId: form.courseId,
                admissionYearId: form.admissionYearId,
                schoolId: form.schoolId || undefined,
            };

            let result;

            if (form.checkType === 'self' && form.savedProfileId) {
                result = await crosscheckService.check.run({
                    profileId: form.savedProfileId,
                    courseId: form.courseId,
                    admissionYearId: form.admissionYearId,
                    schoolId: form.schoolId || undefined,
                });
            } else {
                result = await crosscheckService.check.runWithDetails(requestData);

                // Save/update user profile if checking self
                if (form.checkType === 'self' && user) {
                    await updateProfile.mutateAsync({
                        fullName: form.fullName,
                        jambScore: finalJambScore,
                        jambYear: Number(form.jambYear),
                        sittings: Number(form.sittings),
                        olevelResults: form.olevelResults.map(r => ({
                            subjectId: r.subjectId,
                            grade: r.grade,
                            sitting: r.sitting,
                        })),
                        jambSubjects: form.jambSubjects.map(j => ({
                            subjectId: j.subjectId,
                            score: j.score ? Number(j.score) : undefined,
                        })),
                    });
                }
            }

            onResult({ ...result, formData: form } as CheckResult);
        } catch (e: any) {
            setError(e?.response?.data?.message || 'Something went wrong. Please try again.')
            onChecking(false)
        } finally {
            setSubmitting(false)
        }
    }

    if (profileLoading && user) {
        return (
            <div className="ck-loading">
                <div className="ck-loading-spinner"></div>
                <div>Loading your profile...</div>
            </div>
        )
    }

    return (
        <>
            <style>{`
                    .ck-root { --ck-border: #e2e2dd; --ck-text: #1a1917; --ck-muted: #7a7772; --ck-accent: #2563eb; --ck-ok: #15803d; --ck-warn: #b45309; --ck-danger: #b91c1c; --ck-bg: #fafaf9; --ck-surface: #fff; font-family: 'DM Sans', sans-serif; }

                .ck-loading {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 16px;
                    height: 100%;
                    padding: 40px;
                }
                .ck-loading-spinner {
                    width: 32px;
                    height: 32px;
                    border: 2px solid #e2e2dd;
                    border-top-color: #2563eb;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }
                @keyframes spin { to { transform: rotate(360deg); } }
                /* ── Shared tokens ── */

        /* Step tabs */
        .ck-stepper { display: flex; border-bottom: 1px solid var(--ck-border); background: var(--ck-surface); overflow-x: auto; }
        .ck-step-tab { flex: 1; min-width: 80px; padding: 12px 8px; font-size: 12px; font-weight: 500; color: var(--ck-muted); border: none; background: none; cursor: default; text-align: center; border-bottom: 2px solid transparent; transition: all 0.15s; white-space: nowrap; }
        .ck-step-tab.active { color: var(--ck-accent); border-bottom-color: var(--ck-accent); }
        .ck-step-tab.done   { color: var(--ck-ok); }
        .ck-step-num { font-size: 10px; font-weight: 700; display: block; margin-bottom: 2px; letter-spacing: 0.06em; opacity: 0.5; }

        /* Content area */
        .ck-step-content { padding: 20px; display: flex; flex-direction: column; gap: 24px; }
        .ck-section { display: flex; flex-direction: column; gap: 10px; }
        .ck-section-title { font-size: 13px; font-weight: 600; color: var(--ck-text); }
        .ck-section-sub   { font-size: 12px; color: var(--ck-muted); line-height: 1.4; margin-top: -6px; }
        .ck-section-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
        .ck-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        @media (max-width: 400px) { .ck-grid-2 { grid-template-columns: 1fr; } }

        /* Fields */
        .ck-field { display: flex; flex-direction: column; gap: 5px; }
        .ck-label { font-size: 11px; font-weight: 500; color: var(--ck-muted); letter-spacing: 0.04em; text-transform: uppercase; }
        .ck-input, .ck-select {
          width: 100%; height: 36px; padding: 0 10px;
          border: 1px solid var(--ck-border); border-radius: 3px;
          font-size: 13px; color: var(--ck-text); background: var(--ck-surface);
          font-family: inherit; outline: none; transition: border-color 0.12s;
          appearance: none; -webkit-appearance: none;
        }
        .ck-input:focus, .ck-select:focus { border-color: var(--ck-accent); }
        .ck-select { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%237a7772' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 10px center; padding-right: 30px; cursor: pointer; }

        /* Rows */
        .ck-row { display: flex; align-items: center; gap: 6px; }
        .ck-olevel-row .ck-select:first-child { flex: 1; }
        .ck-olevel-row .ck-select:nth-child(2),
        .ck-olevel-row .ck-select:nth-child(3) { width: 72px; flex-shrink: 0; }
        .ck-row-num { font-size: 11px; font-weight: 700; color: var(--ck-muted); min-width: 16px; text-align: right; }

        /* Buttons */
        .ck-add-btn { display: inline-flex; align-items: center; gap: 4px; padding: 5px 10px; border: 1px solid var(--ck-border); border-radius: 3px; font-size: 12px; font-weight: 500; color: var(--ck-text); background: none; cursor: pointer; white-space: nowrap; transition: border-color 0.12s, color 0.12s; }
        .ck-add-btn:hover:not(:disabled) { border-color: var(--ck-accent); color: var(--ck-accent); }
        .ck-add-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .ck-remove-btn { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border: 1px solid var(--ck-border); border-radius: 3px; background: none; cursor: pointer; color: var(--ck-muted); flex-shrink: 0; transition: border-color 0.12s, color 0.12s; }
        .ck-remove-btn:hover { border-color: var(--ck-danger); color: var(--ck-danger); }
        .ck-ghost-btn { font-size: 11px; color: var(--ck-muted); background: none; border: none; cursor: pointer; padding: 2px 0; text-decoration: underline; }

        /* Helpers */
        .ck-empty { font-size: 12px; color: var(--ck-muted); padding: 12px; border: 1px dashed var(--ck-border); border-radius: 3px; text-align: center; }
        .ck-tally { font-size: 11px; font-weight: 500; }
        .ck-tally.ok   { color: var(--ck-ok); }
        .ck-tally.warn { color: var(--ck-warn); }

        /* Course list */
        .ck-search-row { display: flex; gap: 8px; margin-bottom: 8px; }
        .ck-search-row .ck-select { width: 150px; flex-shrink: 0; }
        .ck-course-list { display: flex; flex-direction: column; gap: 1px; max-height: 320px; overflow-y: auto; border: 1px solid var(--ck-border); border-radius: 3px; }
        .ck-course-item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: none; background: var(--ck-surface); text-align: left; cursor: pointer; transition: background 0.1s; border-bottom: 1px solid var(--ck-border); }
        .ck-course-item:last-child { border-bottom: none; }
        .ck-course-item:hover { background: #f5f4f0; }
        .ck-course-item.selected { background: #eff6ff; }
        .ck-course-info { flex: 1; min-width: 0; }
        .ck-course-name { display: block; font-size: 13px; font-weight: 500; color: var(--ck-text); }
        .ck-course-cat  { display: block; font-size: 11px; color: var(--ck-muted); margin-top: 1px; }
        .ck-check-mark  { font-size: 13px; color: var(--ck-accent); font-weight: 700; flex-shrink: 0; }

        /* Review blocks */
        .ck-review-block { border: 1px solid var(--ck-border); border-radius: 3px; overflow: hidden; }
        .ck-review-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; color: var(--ck-muted); padding: 8px 12px; border-bottom: 1px solid var(--ck-border); background: #f9f8f6; }
        .ck-review-grid { display: grid; grid-template-columns: 1fr 1fr; padding: 10px 12px; gap: 10px; }
        .ck-review-grid > div { display: flex; flex-direction: column; gap: 2px; }
        .ck-review-grid span { font-size: 11px; color: var(--ck-muted); }
        .ck-review-grid strong { font-size: 13px; font-weight: 500; color: var(--ck-text); }
        .ck-tag-list { display: flex; flex-wrap: wrap; gap: 5px; padding: 10px 12px; }
        .ck-tag { font-size: 12px; padding: 3px 8px; border: 1px solid var(--ck-border); border-radius: 2px; color: var(--ck-text); background: #f9f8f6; }

        /* Error */
        .ck-error { font-size: 12px; color: var(--ck-danger); padding: 10px 12px; border: 1px solid #fca5a5; border-radius: 3px; background: #fef2f2; margin: 0 20px; }

        /* Footer nav */
        .ck-footer { display: flex; align-items: center; justify-content: space-between; padding: 14px 20px; border-top: 1px solid var(--ck-border); background: var(--ck-surface); }
        .ck-nav-btn { display: inline-flex; align-items: center; gap: 5px; padding: 8px 14px; border: 1px solid var(--ck-border); border-radius: 3px; font-size: 13px; font-weight: 500; color: var(--ck-text); background: none; cursor: pointer; font-family: inherit; transition: border-color 0.12s; }
        .ck-nav-btn:hover:not(:disabled) { border-color: #999; }
        .ck-nav-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .ck-submit-btn { display: inline-flex; align-items: center; gap: 5px; padding: 8px 16px; border: 1px solid var(--ck-accent); border-radius: 3px; font-size: 13px; font-weight: 600; color: #fff; background: var(--ck-accent); cursor: pointer; font-family: inherit; transition: background 0.12s; }
        .ck-submit-btn:hover:not(:disabled) { background: #1d4ed8; }
        .ck-submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .ck-primary-btn { display: inline-flex; align-items: center; gap: 5px; padding: 8px 16px; border: 1px solid var(--ck-accent); border-radius: 3px; font-size: 13px; font-weight: 600; color: #fff; background: var(--ck-accent); cursor: pointer; font-family: inherit; transition: background 0.12s; }
        .ck-primary-btn:hover { background: #1d4ed8; }

        /* Add to your existing styles */
        .ck-radio-label, .ck-checkbox-label {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 13px;
            color: var(--ck-text);
            cursor: pointer;
            padding: 8px 12px;
            border: 1px solid var(--ck-border);
            border-radius: 3px;
            background: var(--ck-surface);
        }

        .ck-radio-label:has(input:checked), 
        .ck-checkbox-label:has(input:checked) {
            border-color: var(--ck-accent);
            background: #eff6ff;
        }

        .ck-radio-label input, 
        .ck-checkbox-label input {
            margin: 0;
            width: 16px;
            height: 16px;
            cursor: pointer;
        }
            `}</style>

            <div className="ck-root" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div className="ck-stepper">
                    {STEPS.map(s => (
                        <div key={s.id} className={`ck-step-tab ${s.id === step ? 'active' : s.id < step ? 'done' : ''}`}>
                            <span className="ck-step-num">0{s.id}</span>
                            {s.label}
                        </div>
                    ))}
                </div>

                <div style={{ flex: 1, overflowY: 'auto' }}>
                    {error && <div className="ck-error" style={{ margin: '16px 20px 0' }}>{error}</div>}
                    {step === 1 && (
                        <Step1
                            form={form}
                            onChange={onChange}
                            onUpdateJambSubjects={handleUpdateJambSubjects}
                            calculatedScore={calculatedScore}
                        />
                    )}
                    {step === 2 && <Step2 form={form} onChange={onChange} />}
                    {step === 3 && <Step3 form={form} onChange={onChange} />}
                    {step === 4 && <Step4 form={form} subjects={subjectsData?.items ?? []} courses={coursesData?.items ?? []} schools={schoolsData?.items ?? []} />}
                </div>

                <div className="ck-footer">
                    <button className="ck-nav-btn" onClick={handleBack} disabled={step === 1 || submitting}>
                        <ChevronLeft size={14} /> Back
                    </button>
                    {step < 4
                        ? <button className="ck-primary-btn" onClick={handleNext}>Continue <ChevronRight size={14} /></button>
                        : <button className="ck-submit-btn" onClick={handleSubmit} disabled={submitting}>
                            {submitting ? 'Running check...' : <>Run Check <ChevronRight size={14} /></>}
                        </button>
                    }
                </div>
            </div>
        </>
    )
}